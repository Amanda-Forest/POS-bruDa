"use strict";
// Produit une vraie file d'envoi avec les services de la caisse, pour les tests du serveur.
// Usage : node serveur/tests/generer_outbox.js > outbox.json
const path = require("node:path");
const racine = path.resolve(__dirname, "..", "..", "electron", "db");
const S = require(path.join(racine, "venteService"));
const { ADMIN, CAISSIER, basePrete, nouvelId } = require(path.join(racine, "tests", "helpers"));

const { db, produitId } = basePrete();
// 1) vente comptant : 2 savons
const comptant = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 2000 }],
  paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 10000 }] }).vente;
// 2) vente à crédit : 3 savons, acompte 40 HTG, puis versement de 20 HTG
const credit = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), client: { nom: "Rose", telephone: "3711 2222" },
  lignes: [{ produitId, quantiteMilli: 3000 }], paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 4000 }] }).vente;
S.enregistrerPaiementCredit(db, CAISSIER, { id: nouvelId(), venteId: credit.id, devise: "HTG", montantCentimes: 2000 });
// 3) retour d'1 savon sur la vente à crédit (baisse la dette)
S.enregistrerRetour(db, ADMIN, { id: nouvelId(), venteId: credit.id, motif: "abîmé",
  lignes: [{ ligneVenteId: credit.lignes[0].id, quantiteMilli: 1000 }], rembourseCentimes: 0 });
// 4) vente annulée
const annulee = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), lignes: [{ produitId, quantiteMilli: 1000 }],
  paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 5000 }] }).vente;
S.annulerVente(db, ADMIN, { venteId: annulee.id, motif: "erreur de saisie" });

const outbox = db.prepare("SELECT id, type, entite_id, payload, cree_le FROM sync_outbox ORDER BY rowid").all().map((x) => ({ ...x }));
const attendu = {
  credit: S.lireVente(db, credit.id), comptant: S.lireVente(db, comptant.id),
  stock: db.prepare("SELECT quantite_milli q FROM stock WHERE produit_id = ?").get(produitId).q,
};
process.stdout.write(JSON.stringify({ outbox, attendu, ids: { comptant: comptant.id, credit: credit.id, annulee: annulee.id } }));
