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
