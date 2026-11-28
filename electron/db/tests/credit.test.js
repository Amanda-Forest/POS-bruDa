"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../venteService");
const { CAISSIER, basePrete, nouvelId } = require("./helpers");

const compter = (db, sql, ...a) => db.prepare(sql).get(...a).n;

// Vente de 3 savons, taxe 10 % : total 109,99 HTG.
function venteCredit(db, produitId, acompteCentimes) {
  return S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), clientId: "cli-1", lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: acompteCentimes ? [{ mode: "CASH", devise: "HTG", montantCentimes: acompteCentimes }] : [],
  }).vente;
}

test("crédit : acompte, puis paiements successifs jusqu'à solde nul", () => {
  const { db, produitId } = basePrete();
  const v = venteCredit(db, produitId, 4000);
  assert.equal(v.statut_paiement, "PARTIELLE");
  assert.equal(v.reste_du_centimes, 6999);
  assert.deepEqual(S.soldeClient(db, "cli-1"), { ventesAvecReste: 1, resteDuCentimes: 6999 });

  const p1 = S.enregistrerPaiementCredit(db, CAISSIER, { id: nouvelId(), venteId: v.id, devise: "HTG", montantCentimes: 2000 });
  assert.equal(p1.vente.reste_du_centimes, 4999);
  assert.equal(p1.vente.paye_centimes, 6000);
  assert.equal(p1.vente.statut_paiement, "PARTIELLE");

  // Trop payer est refusé, rien n'est écrit.
  assert.throws(() => S.enregistrerPaiementCredit(db, CAISSIER,
    { id: nouvelId(), venteId: v.id, devise: "HTG", montantCentimes: 5000 }), { code: "PAIEMENT_TROP_ELEVE" });

  const p2 = S.enregistrerPaiementCredit(db, CAISSIER, { id: nouvelId(), venteId: v.id, devise: "HTG", montantCentimes: 4999 });
  assert.equal(p2.vente.reste_du_centimes, 0);
  assert.equal(p2.vente.statut_paiement, "PAYEE");
  assert.equal(compter(db, "SELECT COUNT(*) AS n FROM paiements WHERE vente_id = ?", v.id), 3);
  assert.equal(compter(db, "SELECT COUNT(*) AS n FROM sync_outbox WHERE type = 'PAIEMENT_CREDIT'"), 2);
  assert.deepEqual(S.soldeClient(db, "cli-1"), { ventesAvecReste: 0, resteDuCentimes: 0 });
  assert.throws(() => S.enregistrerPaiementCredit(db, CAISSIER,
    { id: nouvelId(), venteId: v.id, devise: "HTG", montantCentimes: 1 }), { code: "DEJA_PAYEE" });
});

test("crédit sans acompte : statut CREDIT, et le même paiement renvoyé deux fois n'est compté qu'une fois", () => {
  const { db, produitId } = basePrete();
  const v = venteCredit(db, produitId, 0);
  assert.equal(v.statut_paiement, "CREDIT");
  const demande = { id: nouvelId(), venteId: v.id, devise: "HTG", montantCentimes: 1000 };
  S.enregistrerPaiementCredit(db, CAISSIER, demande);
  const bis = S.enregistrerPaiementCredit(db, CAISSIER, demande);
  assert.equal(bis.dejaEnregistre, true);
  assert.equal(bis.vente.reste_du_centimes, 9999);
});

test("crédit : paiement en USD converti au taux du jour et conservé sur le paiement", () => {
  const { db, produitId } = basePrete();
  const v = venteCredit(db, produitId, 0);
  // 0,50 USD x 132,50 = 66,25 HTG
  const r = S.enregistrerPaiementCredit(db, CAISSIER, { id: nouvelId(), venteId: v.id, devise: "USD", montantCentimes: 50 });
  assert.equal(r.vente.reste_du_centimes, 10999 - 6625);
  const p = db.prepare("SELECT * FROM paiements WHERE vente_id = ? AND devise = 'USD'").get(v.id);
  assert.equal(p.taux_htg_centimes, 13250);
  assert.equal(p.montant_htg_centimes, 6625);
});

test("crédit : sans connexion valide ou vente inconnue, refus", () => {
  const { db } = basePrete();
  assert.throws(() => S.enregistrerPaiementCredit(db, { id: "x", role: "visiteur" },
    { id: nouvelId(), venteId: "v", montantCentimes: 100 }), { code: "PERMISSION_REFUSEE" });
  assert.throws(() => S.enregistrerPaiementCredit(db, CAISSIER,
    { id: nouvelId(), venteId: "inconnue", montantCentimes: 100 }), { code: "VENTE_INCONNUE" });
});

test("clients : créés avec la vente à crédit, retrouvés par téléphone, dette listée", () => {
  const { db, produitId } = basePrete();
  const vendre = (client, acompte) => S.enregistrerVente(db, CAISSIER, {
    id: nouvelId(), client, lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: acompte ? [{ mode: "CASH", devise: "HTG", montantCentimes: acompte }] : [],
  }).vente;
  const v1 = vendre({ id: "loc-42", nom: "  Marie   Claire ", telephone: "+509 3456-7890" }, 4000);
  const v2 = vendre({ nom: "Marie Claire", telephone: "50934567890" }, 0); // même téléphone : même cliente
  assert.equal(v1.client_id, "loc-42");
  assert.equal(v2.client_id, "loc-42");
  const c = db.prepare("SELECT * FROM clients WHERE id = 'loc-42'").get();
  assert.equal(c.nom, "Marie Claire");
  assert.equal(c.telephone, "50934567890");
  assert.equal(compter(db, "SELECT COUNT(*) AS n FROM sync_outbox WHERE type = 'CLIENT'"), 1);

  const { listerClients } = require("../clientsService");
  const dettes = listerClients(db, { avecDetteSeulement: true });
  assert.deepEqual(dettes.map((x) => [x.id, x.reste_du_centimes, x.ventes_avec_reste]), [["loc-42", 6999 + 10999, 2]]);
  assert.equal(listerClients(db, { recherche: "3456" }).length, 1);

  // Un identifiant de client inconnu est refusé ; un crédit sans nom aussi.
  assert.throws(() => S.enregistrerVente(db, CAISSIER, { id: nouvelId(), clientId: "personne",
    lignes: [{ produitId, quantiteMilli: 1000 }], paiements: [] }), { code: "CLIENT_INCONNU" });
  assert.throws(() => vendre({ nom: "  ", telephone: "" }, 0), { code: "CLIENT_NOM_REQUIS" });
});

test("clients : reprise unique des clients de l'ancienne version, identifiants gardés", () => {
  const { db } = basePrete();
  const { importerClientsLocaux } = require("../importLocal");
  const r = importerClientsLocaux(db, [
    { id: "CLI-1", nom: "Paul", telephone: "3700 1111" },
    { id: "CLI-2", nom: "Paul bis", telephone: "37001111" }, // même téléphone : regroupé
    { id: "CLI-3", nom: "" },
  ]);
  assert.equal(r.clients, 2);
  assert.equal(compter(db, "SELECT COUNT(*) AS n FROM clients WHERE id = 'CLI-1'"), 1);
  assert.equal(compter(db, "SELECT COUNT(*) AS n FROM clients WHERE id = 'CLI-2'"), 0);
  assert.deepEqual(importerClientsLocaux(db, [{ id: "X", nom: "Y" }]), { dejaFait: true });
});

test("reprise de l'historique : ventes et crédits repris sans toucher au stock, versements possibles ensuite", () => {
  const { db, produitId } = basePrete();
  const { importerVentesLocales } = require("../importLocal");
  db.prepare("INSERT INTO config (cle, valeur) VALUES ('import_local_fait', '2026-11-28T12:00:00.000Z')").run();
  const stockAvant = db.prepare("SELECT quantite_milli q FROM stock WHERE produit_id = ?").get(produitId).q;
  const ancien = (id, extra) => ({ id, numero: `SOF-${id}`, date: "2026-11-20T10:00:00.000Z", paiement: "KREDI", statut: "KREDI",
    client: { id: "CLI-9", nom: "Rose", telephone: "3711 2222" }, clientId: "CLI-9", total: 250, montantPaye: 100, resteAPayer: 150,
    items: [{ productId: produitId, quantite: 2, prixVente: 125, sousTotal: 250, prixAchat: 20, coutTotal: 40 }], ...extra });
  const r = importerVentesLocales(db, [
    ancien("t-1"),
    ancien("t-2", { date: "2026-11-28T13:00:00.000Z" }),        // après la mise en service : déjà dans la base
    ancien("t-3", { statut: "PAYE", resteAPayer: 0, montantPaye: 250 }), // soldé : rien à reprendre
    ancien("t-4", { paiement: "ESPECES", statut: "PAYEE" }),
    ancien("t-5", { venteId: "deja" }),
  ]);
  assert.equal(r.ventes, 3);   // t-1 (crédit), t-3 (crédit soldé), t-4 (comptant)
  assert.equal(r.credits, 1);
  assert.equal(r.resteDuCentimes, 15000);
  assert.equal(S.lireVente(db, "t-3").statut_paiement, "PAYEE");
  assert.equal(S.lireVente(db, "t-4").reste_du_centimes, 0);
  assert.equal(S.lireVente(db, "t-2"), null);
  const v = S.lireVente(db, "t-1");
  assert.equal(v.origine, "REPRISE");
  assert.equal(v.client_id, "CLI-9");
  assert.equal(v.paye_centimes, 10000);
  assert.equal(v.reste_du_centimes, 15000);
  assert.equal(v.statut_paiement, "PARTIELLE");
  assert.equal(db.prepare("SELECT quantite_milli q FROM stock WHERE produit_id = ?").get(produitId).q, stockAvant);
  assert.equal(compter(db, "SELECT COUNT(*) AS n FROM mouvements_stock WHERE operation_id = 't-1'"), 0);

  const p = S.enregistrerPaiementCredit(db, CAISSIER, { id: nouvelId(), venteId: "t-1", devise: "HTG", montantCentimes: 15000 });
  assert.equal(p.vente.statut_paiement, "PAYEE");
  assert.deepEqual(importerVentesLocales(db, [ancien("t-9")]), { dejaFait: true });
});
