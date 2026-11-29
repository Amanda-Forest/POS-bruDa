"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { ouvrirBase } = require("../database");
const S = require("../venteService");
const { ADMIN, CAISSIER, basePrete, nouvelId } = require("./helpers");

const compter = (db, table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
const stock = (db, produitId) =>
  db.prepare("SELECT quantite_milli FROM stock WHERE produit_id = ?").get(produitId).quantite_milli;

test("vente complète hors ligne : vente, lignes, paiement, stock, mouvement et file de synchro", () => {
  const { db, produitId } = basePrete();
  const r = S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(),
    lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 11000 }],
  });
  // 3 x 33,33 = 99,99 ; taxe 10 % = 10,00 (9,999 arrondi) ; total 109,99
  assert.equal(r.vente.sous_total_centimes, 9999);
  assert.equal(r.vente.taxe_centimes, 1000);
  assert.equal(r.vente.total_centimes, 10999);
  assert.equal(r.vente.monnaie_rendue_centimes, 1);
  assert.equal(r.vente.statut_paiement, "PAYEE");
  assert.equal(r.vente.numero, "M1-C1-000001");
  assert.equal(r.vente.cout_total_centimes, 6000);
  assert.equal(stock(db, produitId), 7000);
  assert.equal(S.stockDepuisMouvements(db, "mag-1", produitId), 7000);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sync_outbox WHERE type='VENTE' AND envoye_le IS NULL").get().n, 1);
});

test("fermeture puis réouverture : la vente est toujours là", () => {
  const { db, chemin, produitId } = basePrete();
  const id = nouvelId();
  S.enregistrerVente(db, CAISSIER, {
    id, lignes: [{ produitId, quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 3666 }],
  });
  db.close();
  const db2 = ouvrirBase(chemin);
  assert.ok(S.lireVente(db2, id));
  assert.equal(stock(db2, produitId), 9000);
});

test("arrêt brutal du processus juste après la vente : rien n'est perdu", () => {
  const { db, chemin, produitId } = basePrete();
  db.close();
  const id = nouvelId();
  const script = `
    const { ouvrirBase } = require(${JSON.stringify(path.join(__dirname, "..", "database"))});
    const S = require(${JSON.stringify(path.join(__dirname, "..", "venteService"))});
    const db = ouvrirBase(${JSON.stringify(chemin)});
    S.enregistrerVente(db, { id: "u-caisse", role: "caissier" }, {
      id: ${JSON.stringify(id)}, lignes: [{ produitId: ${JSON.stringify(produitId)}, quantiteMilli: 2000 }],
      paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 7333 }] });
    process.kill(process.pid, "SIGKILL");`;
  const res = spawnSync(process.execPath, ["-e", script]);
  // Linux/macOS : signal = SIGKILL ; Windows : signal null et status 1.
  assert.ok(res.signal === "SIGKILL" || res.status !== 0, `le processus aurait dû être tué (status ${res.status})`);
  assert.equal(res.stderr.toString().includes("Error"), false, res.stderr.toString());
  const db2 = ouvrirBase(chemin);
  assert.ok(S.lireVente(db2, id), "la vente doit avoir survécu");
  assert.equal(stock(db2, produitId), 8000);
});

test("atomicité : une panne avant validation n'enregistre rien", () => {
  const { db, produitId } = basePrete();
  const avant = { ventes: compter(db, "ventes"), mvt: compter(db, "mouvements_stock"),
    pai: compter(db, "paiements"), out: compter(db, "sync_outbox"), stock: stock(db, produitId) };
  S._hooksTest.avantCommit = () => { throw new Error("panne simulée"); };
  try {
    assert.throws(() => S.enregistrerVente(db, CAISSIER, {
      id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }],
      paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 5000 }],
    }), /panne simulée/);
  } finally {
    S._hooksTest.avantCommit = null;
  }
  assert.deepEqual({ ventes: compter(db, "ventes"), mvt: compter(db, "mouvements_stock"),
    pai: compter(db, "paiements"), out: compter(db, "sync_outbox"), stock: stock(db, produitId) }, avant);
  // Le compteur de reçus n'a pas avancé non plus.
  const r = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 5000 }] });
  assert.equal(r.vente.numero, "M1-C1-000001");
});

test("atomicité : un produit invalide en 2e ligne annule toute la vente", () => {
  const { db, produitId } = basePrete();
  assert.throws(() => S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }, { produitId: "inconnu", quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 5000 }],
  }), (e) => e.code === "PRODUIT_INCONNU");
  assert.equal(compter(db, "ventes"), 0);
  assert.equal(stock(db, produitId), 10000);
});

test("même vente envoyée deux fois : un seul enregistrement", () => {
  const { db, produitId } = basePrete();
  const demande = { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 3666 }] };
  const r1 = S.enregistrerVente(db, CAISSIER, demande);
  const r2 = S.enregistrerVente(db, CAISSIER, demande);
  assert.equal(r2.dejaEnregistree, true);
  assert.equal(r2.vente.numero, r1.vente.numero);
  assert.equal(compter(db, "ventes"), 1);
  assert.equal(stock(db, produitId), 9000);
});

test("taxe à 0 %", () => {
  const { db, produitId } = basePrete(undefined, { taxeBp: 0 });
  const r = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 3333 }] });
  assert.equal(r.vente.taxe_centimes, 0);
  assert.equal(r.vente.total_centimes, 3333);
});

test("remises ligne et globale, prix figé malgré un changement de prix ultérieur", () => {
  const { db, produitId } = basePrete();
  const r = S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), remiseCentimes: 999,
    lignes: [{ produitId, quantiteMilli: 3000, remiseCentimes: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 8800 }],
  });
  // 99,99 - 10,00 = 89,99 ; - 9,99 = 80,00 ; taxe 8,00 ; total 88,00
  assert.equal(r.vente.total_centimes, 8800);
  db.prepare("UPDATE produits SET prix_vente_centimes = 99999 WHERE id = ?").run(produitId);
  const relue = S.lireVente(db, r.vente.id);
  assert.equal(relue.lignes[0].prix_unitaire_centimes, 3333);
  assert.equal(relue.total_centimes, 8800);
});

test("paiement en USD au taux configuré, puis crédit avec reste dû", () => {
  const { db, produitId } = basePrete();
  // 3 unités = 109,99 HTG. Client paie 0,50 USD = 66,25 HTG -> reste 43,74.
  const r = S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), clientId: "cli-1", lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: [{ mode: "CASH", devise: "USD", montantCentimes: 50 }],
  });
  assert.equal(r.vente.paiements[0].montant_htg_centimes, 6625);
  assert.equal(r.vente.paiements[0].taux_htg_centimes, 13250);
  assert.equal(r.vente.reste_du_centimes, 4374);
  assert.equal(r.vente.statut_paiement, "PARTIELLE");
});

test("vente à crédit sans client : refusée", () => {
  const { db, produitId } = basePrete();
  assert.throws(() => S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }], paiements: [],
  }), (e) => e.code === "CLIENT_REQUIS");
  assert.equal(compter(db, "ventes"), 0);
});

test("stock négatif autorisé avec alerte, et stock = somme des mouvements", () => {
  const { db, produitId } = basePrete();
  const r = S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), clientId: "cli-1", lignes: [{ produitId, quantiteMilli: 12000 }], paiements: [],
  });
  assert.equal(r.vente.statut_paiement, "CREDIT");
  assert.equal(stock(db, produitId), -2000);
  assert.deepEqual(r.alertes.map((a) => a.type), ["STOCK_NEGATIF"]);
  assert.equal(S.stockDepuisMouvements(db, "mag-1", produitId), -2000);
});

test("alerte de stock faible au seuil", () => {
  const { db, produitId } = basePrete();
  const r = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), clientId: "c", lignes: [{ produitId, quantiteMilli: 8000 }], paiements: [] });
  assert.deepEqual(r.alertes.map((a) => a.type), ["STOCK_FAIBLE"]);
});

test("coût moyen pondéré : marge calculée avec le coût moyen", () => {
  const { db, produitId } = basePrete(); // 10 u à 20,00
  const e = S.entreeStock(db, ADMIN, { produitId, quantiteMilli: 10000, coutUnitaireCentimes: 4000 });
  assert.equal(e.coutMoyenCentimes, 3000); // (10x20 + 10x40) / 20
  const r = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 2000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 10000 }] });
  assert.equal(r.vente.lignes[0].cout_unitaire_centimes, 3000);
  assert.equal(r.vente.cout_total_centimes, 6000);
});

test("permissions : un caissier ne peut pas faire d'entrée de stock ; rôle inconnu ne peut pas vendre", () => {
  const { db, produitId } = basePrete();
  assert.throws(() => S.entreeStock(db, CAISSIER, { produitId, quantiteMilli: 1000, coutUnitaireCentimes: 100 }),
    (e) => e.code === "PERMISSION_REFUSEE");
  assert.throws(() => S.enregistrerVente(db, { id: "x", role: "visiteur" }, { id: nouvelId(), lignes: [] }),
    (e) => e.code === "PERMISSION_REFUSEE");
});

test("numéros de reçu séquentiels par caisse", () => {
  const { db, produitId } = basePrete();
  const nums = [1, 2, 3].map(() => S.enregistrerVente(db, CAISSIER, { id: nouvelId(),
    lignes: [{ produitId, quantiteMilli: 1000 }], paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 3666 }] }).vente.numero);
  assert.deepEqual(nums, ["M1-C1-000001", "M1-C1-000002", "M1-C1-000003"]);
});

test("annulation : admin seulement, motif obligatoire, stock rendu, exclue des chiffres, une seule fois", () => {
  const { tableauDeBord } = require("../rapportsService");
  const { db, produitId } = basePrete();
  const v = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 11000 }] }).vente;
  assert.equal(stock(db, produitId), 7000);
  assert.throws(() => S.annulerVente(db, CAISSIER, { venteId: v.id, motif: "erreur" }), { code: "PERMISSION_REFUSEE" });
  assert.throws(() => S.annulerVente(db, ADMIN, { venteId: v.id, motif: "  " }), { code: "MOTIF_REQUIS" });
  const r = S.annulerVente(db, ADMIN, { venteId: v.id, motif: "Erreur de caisse" });
  assert.equal(r.vente.statut, "ANNULEE");
  assert.equal(r.vente.motif_annulation, "Erreur de caisse");
  assert.equal(r.vente.annulee_par, ADMIN.id);
  assert.equal(stock(db, produitId), 10000);
  assert.equal(S.stockDepuisMouvements(db, "mag-1", produitId), 10000);
  // Coût moyen inchangé (retour au coût figé sur la vente).
  assert.equal(db.prepare("SELECT cout_moyen_centimes c FROM stock WHERE produit_id = ?").get(produitId).c, 2000);
  const P = { jourDebut: "2000-01-01T00:00:00Z", jourFin: "2100-01-01T00:00:00Z", moisDebut: "2000-01-01T00:00:00Z", moisFin: "2100-01-01T00:00:00Z" };
  assert.equal(tableauDeBord(db, ADMIN, P).chiffreAffairesCentimes, 0);
  assert.throws(() => S.annulerVente(db, ADMIN, { venteId: v.id, motif: "x" }), { code: "DEJA_ANNULEE" });
  assert.equal(compter(db, "journal_audit") >= 1, true);
});

test("annulation : vente à crédit ayant reçu de l'argent refusée, crédit sans acompte accepté", () => {
  const { db, produitId } = basePrete();
  const avecAcompte = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), clientId: "cli-1", lignes: [{ produitId, quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 1000 }] }).vente;
  assert.throws(() => S.annulerVente(db, ADMIN, { venteId: avecAcompte.id, motif: "x" }), { code: "CREDIT_AVEC_VERSEMENTS" });
  const sansAcompte = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), clientId: "cli-1", lignes: [{ produitId, quantiteMilli: 1000 }], paiements: [] }).vente;
  assert.equal(S.annulerVente(db, ADMIN, { venteId: sansAcompte.id, motif: "Client a renoncé" }).vente.statut, "ANNULEE");
  assert.throws(() => S.enregistrerPaiementCredit(db, CAISSIER, { id: nouvelId(), venteId: sansAcompte.id, montantCentimes: 100 }), { code: "VENTE_ANNULEE" });
});
