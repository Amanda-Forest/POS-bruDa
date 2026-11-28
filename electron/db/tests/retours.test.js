"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../venteService");
const { tableauDeBord } = require("../rapportsService");
const { ADMIN, CAISSIER, basePrete, nouvelId } = require("./helpers");

const GERANT = { id: "u-gerant", role: "gestionnaire" };
const P = { jourDebut: "2000-01-01T00:00:00Z", jourFin: "2100-01-01T00:00:00Z", moisDebut: "2000-01-01T00:00:00Z", moisFin: "2100-01-01T00:00:00Z" };
const stock = (db, id) => db.prepare("SELECT quantite_milli q FROM stock WHERE produit_id = ?").get(id).q;

// 3 savons à 33,33, taxe 10 % : sous-total 99,99, taxe 10,00, total 109,99 ; coût 20,00 l'unité.
function vente(db, produitId, extra = {}) {
  return S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 11000 }], ...extra }).vente;
}

test("retour partiel au comptant : valeur au prorata (taxe comprise), stock rendu, chiffres nets", () => {
  const { db, produitId } = basePrete();
  const v = vente(db, produitId);
  const ligne = v.lignes[0].id;
  assert.throws(() => S.enregistrerRetour(db, CAISSIER, { id: nouvelId(), venteId: v.id, motif: "x",
    lignes: [{ ligneVenteId: ligne, quantiteMilli: 1000 }] }), { code: "PERMISSION_REFUSEE" });
  const apercu = S.apercuRetour(db, GERANT, { venteId: v.id, lignes: [{ ligneVenteId: ligne, quantiteMilli: 1000 }] });
  // 1/3 de 99,99 = 33,33 ; part du total = 109,99 x 33,33 / 99,99 = 36,66
  assert.equal(apercu.valeurCentimes, 3666);
  assert.equal(apercu.remboursableMaxCentimes, 3666);

  const r = S.enregistrerRetour(db, GERANT, { id: nouvelId(), venteId: v.id, motif: "Savon abîmé",
    lignes: [{ ligneVenteId: ligne, quantiteMilli: 1000 }] });
  assert.equal(r.rembourseCentimes, 3666);
  assert.equal(stock(db, produitId), 8000);
  assert.equal(S.stockDepuisMouvements(db, "mag-1", produitId), 8000);
  assert.equal(r.vente.lignes[0].quantite_rendue_milli, 1000);

  const t = tableauDeBord(db, ADMIN, P);
  assert.equal(t.chiffreAffairesCentimes, 10999 - 3666);
  // taxe retournée = 10,00 x 36,66 / 109,99 = 3,33 ; coût retourné 20,00
  assert.equal(t.beneficeCentimes, (10999 - 3666) - (1000 - 333) - (6000 - 2000));
  assert.equal(t.meilleursProduits[0].quantiteMilli, 2000);

  // On ne peut pas rendre plus que ce qui reste, ni annuler après un retour.
  assert.throws(() => S.enregistrerRetour(db, ADMIN, { id: nouvelId(), venteId: v.id, motif: "x",
    lignes: [{ ligneVenteId: ligne, quantiteMilli: 2001 }] }), { code: "QUANTITE_RETOUR_TROP_ELEVEE" });
  assert.throws(() => S.annulerVente(db, ADMIN, { venteId: v.id, motif: "x" }), { code: "VENTE_AVEC_RETOUR" });
});

test("retour : remboursement partiel selon la politique, plafond respecté, anti-doublon", () => {
  const { db, produitId } = basePrete();
  const v = vente(db, produitId);
  const base = { venteId: v.id, motif: "Changement d'avis", lignes: [{ ligneVenteId: v.lignes[0].id, quantiteMilli: 3000 }] };
  assert.throws(() => S.enregistrerRetour(db, ADMIN, { ...base, id: nouvelId(), rembourseCentimes: 11000 }), { code: "REMBOURSEMENT_TROP_ELEVE" });
  assert.throws(() => S.enregistrerRetour(db, ADMIN, { ...base, id: nouvelId(), motif: " " }), { code: "MOTIF_REQUIS" });
  const id = nouvelId();
  const r = S.enregistrerRetour(db, ADMIN, { ...base, id, rembourseCentimes: 8000 }); // 80 % rendu
  assert.equal(r.valeurCentimes, 10999);
  assert.equal(r.rembourseCentimes, 8000);
  assert.equal(S.enregistrerRetour(db, ADMIN, { ...base, id, rembourseCentimes: 8000 }).dejaEnregistre, true);
  assert.equal(stock(db, produitId), 10000);
  // Il reste 29,99 acquis à l'entreprise.
  assert.equal(tableauDeBord(db, ADMIN, P).chiffreAffairesCentimes, 10999 - 8000);
});

test("retour sur une vente à crédit : la dette diminue d'abord, puis seulement l'argent versé peut être rendu", () => {
  const { db, produitId } = basePrete();
  // total 109,99 ; acompte 40,00 ; reste 69,99
  const v = vente(db, produitId, { clientId: "cli-1", paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 4000 }] });
  const r1 = S.enregistrerRetour(db, ADMIN, { id: nouvelId(), venteId: v.id, motif: "Retour",
    lignes: [{ ligneVenteId: v.lignes[0].id, quantiteMilli: 1000 }] });
  assert.equal(r1.reductionCreditCentimes, 3666);
  assert.equal(r1.rembourseCentimes, 0);
  assert.equal(r1.vente.reste_du_centimes, 6999 - 3666);
  // Les 2 savons restants valent 73,33 : 33,33 effacent la dette, 40,00 (l'acompte) peuvent être rendus.
  const r2 = S.enregistrerRetour(db, ADMIN, { id: nouvelId(), venteId: v.id, motif: "Retour",
    lignes: [{ ligneVenteId: v.lignes[0].id, quantiteMilli: 2000 }] });
  assert.equal(r2.reductionCreditCentimes, 3333);
  assert.equal(r2.rembourseCentimes, 4000);
  assert.equal(r2.vente.reste_du_centimes, 0);
  assert.equal(r2.vente.statut_paiement, "PAYEE");
  const t = tableauDeBord(db, ADMIN, P);
  assert.equal(t.chiffreAffairesCentimes, 0);
  assert.equal(t.credit.resteCentimes, 0);
});

test("retours un par un : la somme rendue égale exactement le total de la vente", () => {
  const { db, produitId } = basePrete();
  const v = vente(db, produitId);
  const valeurs = [1, 2, 3].map(() => S.enregistrerRetour(db, ADMIN, { id: nouvelId(), venteId: v.id, motif: "Retour",
    lignes: [{ ligneVenteId: v.lignes[0].id, quantiteMilli: 1000 }] }).valeurCentimes);
  assert.deepEqual(valeurs, [3666, 3666, 3667]);
  assert.equal(tableauDeBord(db, ADMIN, P).chiffreAffairesCentimes, 0);
});
