"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../venteService");
const { tableauDeBord, ventesParTranche } = require("../rapportsService");
const { ADMIN, CAISSIER, basePrete, nouvelId } = require("./helpers");

const P = { jourDebut: "2000-01-01T00:00:00Z", jourFin: "2100-01-01T00:00:00Z", moisDebut: "2000-01-01T00:00:00Z", moisFin: "2100-01-01T00:00:00Z" };

test("tableau de bord : chiffre d'affaires, bénéfice hors taxe, crédit, stock, meilleurs produits", () => {
  const { db, produitId } = basePrete(); // Savon 33,33 ; coût 20,00 ; stock 10 ; seuil 2 ; taxe 10 %
  const riz = S.creerProduit(db, ADMIN, { reference: "RIZ", nom: "Riz", prixVenteCentimes: 25000, coutAchatCentimes: 20000 });
  S.entreeStock(db, ADMIN, { produitId: riz, quantiteMilli: 1000, coutUnitaireCentimes: 20000 });
  // Vente 1 : 3 savons comptant -> total 109,99 (taxe 10,00), coût 60,00
  S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 11000 }] });
  // Vente 2 : 1 riz à crédit sans taxe, acompte 100 -> total 250, reste 150, coût 200
  S.enregistrerVente(db, CAISSIER, { id: nouvelId(), clientId: "cli-1", taxeAppliquee: false,
    lignes: [{ produitId: riz, quantiteMilli: 1000 }], paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 10000 }] });

  const t = tableauDeBord(db, ADMIN, P);
  assert.equal(t.chiffreAffairesCentimes, 10999 + 25000);
  assert.equal(t.beneficeCentimes, (10999 - 1000 - 6000) + (25000 - 20000));
  assert.equal(t.jour.nombreVentes, 2);
  assert.equal(t.jour.quantiteVendueMilli, 4000);
  assert.deepEqual(t.credit, { totalCentimes: 25000, resteCentimes: 15000, recupereCentimes: 10000, clientsAvecSolde: 1 });
  // Savon : 7 restants (> seuil 2) ; Riz : 0 -> rupture
  assert.deepEqual(t.stock, { produits: 2, rupture: 1, faible: 0, normal: 1 });
  assert.deepEqual(t.meilleursProduits.map((p) => [p.nom, p.quantiteMilli, p.montantCentimes, p.margeCentimes]),
    [["Savon", 3000, 9999, 3999], ["Riz", 1000, 25000, 5000]]);

  // Période vide : rien ce jour-là.
  const vide = tableauDeBord(db, ADMIN, { ...P, jourDebut: "2001-01-01T00:00:00Z", jourFin: "2001-01-02T00:00:00Z" });
  assert.equal(vide.jour.nombreVentes, 0);
  assert.equal(vide.jour.panierMoyenCentimes, 0);
});

test("tableau de bord : refusé au caissier, dates obligatoires", () => {
  const { db } = basePrete();
  assert.throws(() => tableauDeBord(db, CAISSIER, P), { code: "PERMISSION_REFUSEE" });
  assert.throws(() => tableauDeBord(db, ADMIN, { ...P, jourDebut: "hier" }), { code: "DATE_INVALIDE" });
});

test("graphique : total des ventes par tranche, ventes hors tranche ignorées", () => {
  const { db, produitId } = basePrete();
  S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 3000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 11000 }] });
  const r = ventesParTranche(db, ADMIN, [
    { debut: "2000-01-01T00:00:00Z", fin: "2000-02-01T00:00:00Z" },
    { debut: "2000-02-01T00:00:00Z", fin: "2100-01-01T00:00:00Z" },
  ]);
  assert.deepEqual(r, [
    { ventesCentimes: 0, nombreVentes: 0, beneficeCentimes: 0 },
    { ventesCentimes: 10999, nombreVentes: 1, beneficeCentimes: 10999 - 1000 - 6000 },
  ]);
  assert.throws(() => ventesParTranche(db, CAISSIER, [{ debut: "2000-01-01T00:00:00Z", fin: "2000-02-01T00:00:00Z" }]), { code: "PERMISSION_REFUSEE" });
  assert.throws(() => ventesParTranche(db, ADMIN, []), { code: "TRANCHES_INVALIDES" });
});
