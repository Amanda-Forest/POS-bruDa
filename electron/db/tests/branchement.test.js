"use strict";
// Tests des fonctions utilisées par l'interface (caisse et inventaire).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ouvrirBase } = require("../database");
const S = require("../venteService");
const { creerApi, METHODES } = require("../../ipc");
const { ADMIN, CAISSIER, basePrete, fichierTemp, nouvelId } = require("./helpers");

function apiAdmin() {
  const db = ouvrirBase(fichierTemp());
  const { api } = creerApi(db);
  api.preparer({});
  api.connexion("admin", "admin123");
  api.changerMotDePasse("admin123", "N0uveau!");
  api.modifierConfiguration({ taxe_bp: 1000 });
  return { db, api };
}

const stock = (db, id) => db.prepare("SELECT quantite_milli FROM stock WHERE produit_id = ?").get(id).quantite_milli;

test("le preload expose exactement les méthodes du processus principal", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "..", "preload.js"), "utf8");
  const liste = src.match(/const METHODES = \[([\s\S]*?)\];/)[1].match(/"([^"]+)"/g).map((x) => x.slice(1, -1));
  assert.deepEqual(liste, METHODES);
});

test("taxe calculée après la remise : 1000 - 100 de remise, 10 % -> 990", () => {
  const { db } = basePrete();
  const pid = S.creerProduit(db, ADMIN, { reference: "X", nom: "X", prixVenteCentimes: 100000 });
  const r = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), remiseCentimes: 10000,
    lignes: [{ produitId: pid, quantiteMilli: 1000 }], paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 99000 }] });
  assert.equal(r.vente.taxe_centimes, 9000);
  assert.equal(r.vente.total_centimes, 99000);
});

test("le caissier peut retirer la taxe sur une vente", () => {
  const { db, produitId } = basePrete();
  const r = S.enregistrerVente(db, CAISSIER, { id: nouvelId(), taxeAppliquee: false,
    lignes: [{ produitId, quantiteMilli: 1000 }], paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 3333 }] });
  assert.equal(r.vente.taxe_taux_bp, 0);
  assert.equal(r.vente.total_centimes, 3333);
});

test("écart entre le total affiché et le total calculé : rien n'est enregistré", () => {
  const { db, produitId } = basePrete();
  assert.throws(() => S.enregistrerVente(db, CAISSIER, { id: nouvelId(), totalAttenduCentimes: 3333,
    lignes: [{ produitId, quantiteMilli: 1000 }], paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 5000 }] }),
    (e) => e.code === "ECART_TOTAL");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM ventes").get().n, 0);
  assert.equal(stock(db, produitId), 10000);
});

test("inventaire : création avec stock initial, puis modification sans toucher au stock", () => {
  const { db, api } = apiAdmin();
  const p = { id: "np1", kod: "BOI", deskripsyon: "Boisson", prixVente: 75, prixAchat: 50, kantiteStok: 24, stockMinimum: 6 };
  assert.equal(api.enregistrerProduitInventaire(p).ok, true);
  assert.equal(stock(db, "np1"), 24000);
  // Une vente fait baisser le stock à 20, l'écran affiche 20 ; on change seulement le prix.
  api.enregistrerVente({ id: nouvelId(), lignes: [{ produitId: "np1", quantiteMilli: 4000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 33000 }] });
  const r = api.enregistrerProduitInventaire({ ...p, prixVente: 80, kantiteStok: 20 }, { ancienStockAffiche: 20 });
  assert.equal(r.ok, true);
  assert.equal(r.data.prix_vente_centimes, 8000);
  assert.equal(stock(db, "np1"), 20000);
  assert.equal(S.stockDepuisMouvements(db, lireMagasin(db), "np1"), 20000);
});

test("inventaire : une correction de quantité crée un mouvement d'ajustement", () => {
  const { db, api } = apiAdmin();
  const p = { id: "np2", kod: "SUC", deskripsyon: "Sucre", prixVente: 10, prixAchat: 8, kantiteStok: 10 };
  api.enregistrerProduitInventaire(p);
  api.enregistrerProduitInventaire({ ...p, kantiteStok: 7, motif: "Casse" }, { ancienStockAffiche: 10 });
  assert.equal(stock(db, "np2"), 7000);
  const m = db.prepare("SELECT * FROM mouvements_stock WHERE produit_id='np2' AND type='AJUSTEMENT'").get();
  assert.equal(m.quantite_milli, -3000);
  assert.equal(m.motif, "Casse");
  assert.equal(S.stockDepuisMouvements(db, lireMagasin(db), "np2"), 7000);
});

test("inventaire : code déjà utilisé refusé, produit désactivé et plus vendable", () => {
  const { api } = apiAdmin();
  api.enregistrerProduitInventaire({ id: "a", kod: "K1", deskripsyon: "A", prixVente: 1, prixAchat: 1, kantiteStok: 1 });
  assert.equal(api.enregistrerProduitInventaire({ id: "b", kod: "K1", deskripsyon: "B", prixVente: 1, prixAchat: 1 }).code, "REFERENCE_PRISE");
  assert.equal(api.desactiverProduit("a").ok, true);
  assert.equal(api.enregistrerVente({ id: nouvelId(), lignes: [{ produitId: "a", quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 500 }] }).code, "PRODUIT_INCONNU");
});

test("inventaire : un caissier ne peut pas modifier les produits", () => {
  const { api } = apiAdmin();
  api.creerCompte({ nom: "Jean", username: "jean", motDePasse: "jean2026", role: "caissier" });
  api.deconnexion();
  api.connexion("jean", "jean2026");
  assert.equal(api.enregistrerProduitInventaire({ id: "z", kod: "Z", deskripsyon: "Z", prixVente: 1 }).code, "PERMISSION_REFUSEE");
  assert.equal(api.desactiverProduit("z").code, "PERMISSION_REFUSEE");
});

function lireMagasin(db) {
  return db.prepare("SELECT valeur FROM config WHERE cle='magasin_id'").get().valeur;
}

test("gestion des comptes par l'admin : rôle, réinitialisation, retrait ; dernier admin protégé", () => {
  const { db, api } = apiAdmin();
  const moi = api.utilisateurConnecte().data;
  const jean = api.creerCompte({ nom: "Jean", username: "jean", motDePasse: "jean2026", role: "caissier" }).data;
  assert.equal(api.changerRole(moi.id, "caissier").code, "DERNIER_ADMIN");
  assert.equal(api.desactiverCompte(moi.id).code, "SOI_MEME");
  assert.equal(api.changerRole(jean, "gestionnaire").ok, true);
  assert.equal(api.reinitialiserMotDePasse(jean, "provisoire1").ok, true);
  api.deconnexion();
  const j = api.connexion("jean", "provisoire1").data;
  assert.equal(j.role, "gestionnaire");
  assert.equal(j.doitChangerMotDePasse, true);
  api.deconnexion();
  api.connexion("admin", "N0uveau!");
  assert.equal(api.desactiverCompte(jean).ok, true);
  api.deconnexion();
  assert.equal(api.connexion("jean", "provisoire1").code, "IDENTIFIANTS_INVALIDES");
  assert.ok(db.prepare("SELECT COUNT(*) n FROM journal_audit WHERE action IN ('ROLE_CHANGE','MDP_REINITIALISE','COMPTE_DESACTIVE')").get().n >= 3);
});
