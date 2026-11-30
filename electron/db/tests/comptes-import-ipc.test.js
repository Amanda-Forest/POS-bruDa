"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { ouvrirBase } = require("../database");
const C = require("../comptes");
const { creerApi } = require("../../ipc");
const { fichierTemp, nouvelId } = require("./helpers");

const ANCIEN_LOCALSTORAGE = {
  tauxTaxePourcent: 10,
  produits: [
    { id: "p1", kod: "SAV", deskripsyon: "Savon", prixVente: 33.33, prixAchat: 19.99, kantiteStok: 10, stockMinimum: 2 },
    { id: "p2", kod: "SAV", deskripsyon: "Savon liquide", prixVente: 50, prixAchat: 30, kantiteStok: 0 },
    { id: "p3", kod: "RIZ", deskripsyon: "Riz (kg)", prixVente: 125.5, prixAchat: 100, kantiteStok: 2.5 },
  ],
  comptes: [
    { id: "a1", nom: "Administrateur", username: "admin", password: "admin123", role: "administrateur" },
    { id: "c1", nom: "Marie", username: "marie", password: "1234", role: "caissier" },
    { id: "x1", nom: "Inconnu", username: "bob", password: "secret99", role: "superman" },
  ],
};

function nouvelleApi() {
  const db = ouvrirBase(fichierTemp());
  return { db, ...creerApi(db) };
}

test("mot de passe : jamais stocké en clair, vérification correcte", () => {
  const h = C.hacherMotDePasse("motdepasse");
  assert.ok(h.startsWith("scrypt$"));
  assert.ok(!h.includes("motdepasse"));
  assert.notEqual(h, C.hacherMotDePasse("motdepasse"), "sel aléatoire");
  assert.equal(C.verifierMotDePasse("motdepasse", h), true);
  assert.equal(C.verifierMotDePasse("mauvais", h), false);
});

test("reprise des anciennes données : produits, stock, comptes hachés, une seule fois", () => {
  const { db, api } = nouvelleApi();
  const r = api.preparer(ANCIEN_LOCALSTORAGE);
  assert.equal(r.ok, true);
  assert.equal(r.data.produits, 3);
  assert.equal(r.data.comptes, 2);
  assert.equal(r.data.anomalies.length, 2); // référence en double + rôle inconnu
  const p1 = db.prepare("SELECT * FROM produits WHERE id='p1'").get();
  assert.equal(p1.prix_vente_centimes, 3333);
  assert.equal(p1.cout_achat_centimes, 1999);
  assert.equal(db.prepare("SELECT reference FROM produits WHERE id='p2'").get().reference, "SAV-2");
  assert.equal(db.prepare("SELECT quantite_milli FROM stock WHERE produit_id='p3'").get().quantite_milli, 2500);
  assert.equal(db.prepare("SELECT valeur FROM config WHERE cle='taxe_bp'").get().valeur, "1000");
  const hashes = db.prepare("SELECT mot_de_passe_hash h FROM comptes").all().map((x) => x.h);
  assert.ok(hashes.every((h) => h.startsWith("scrypt$") && !h.includes("admin123") && !h.includes("1234")));
  // Rejouée : rien de nouveau.
  assert.deepEqual(api.preparer(ANCIEN_LOCALSTORAGE).data, { dejaFait: true, clients: { dejaFait: true }, ventes: { dejaFait: true } });
  assert.equal(db.prepare("SELECT COUNT(*) n FROM produits").get().n, 3);
});

test("premier démarrage sans données : admin créé, changement de mot de passe obligatoire", () => {
  const { api } = nouvelleApi();
  api.preparer({});
  const u = api.connexion("admin", "admin123");
  assert.equal(u.ok, true);
  assert.equal(u.data.doitChangerMotDePasse, true);
  assert.equal(api.listerProduits().code, "MDP_A_CHANGER");
  assert.equal(api.changerMotDePasse("admin123", "court").code, "MDP_TROP_COURT");
  assert.equal(api.changerMotDePasse("admin123", "N0uveau!").ok, true);
  assert.equal(api.listerProduits().ok, true);
  api.deconnexion();
  assert.equal(api.connexion("admin", "admin123").code, "IDENTIFIANTS_INVALIDES");
  assert.equal(api.connexion("admin", "N0uveau!").ok, true);
});

test("connexion : mauvais mot de passe et compte inconnu donnent la même erreur, et sont journalisés", () => {
  const { db, api } = nouvelleApi();
  api.preparer(ANCIEN_LOCALSTORAGE);
  const a = api.connexion("marie", "faux");
  const b = api.connexion("personne", "faux");
  assert.equal(a.code, "IDENTIFIANTS_INVALIDES");
  assert.equal(b.code, "IDENTIFIANTS_INVALIDES");
  assert.equal(a.message, b.message);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM journal_audit WHERE action='CONNEXION_ECHEC'").get().n, 2);
});

test("vente par l'API : vendeur = utilisateur connecté, jamais celui envoyé par l'interface", () => {
  const { db, api } = nouvelleApi();
  api.preparer(ANCIEN_LOCALSTORAGE);
  // La reprise met chaque produit et son stock initial dans la file d'envoi (le serveur tient le stock).
  const types = db.prepare("SELECT type, COUNT(*) n FROM sync_outbox GROUP BY type").all().map((x) => [x.type, x.n]);
  const nbProduits = db.prepare("SELECT COUNT(*) n FROM produits").get().n;
  assert.deepEqual(types.filter(([t]) => t !== "VENTE" && t !== "CLIENT"), [["PRODUIT", nbProduits], ["STOCK_INITIAL", nbProduits]]);
  const enAttente = db.prepare("SELECT COUNT(*) n FROM sync_outbox WHERE envoye_le IS NULL").get().n;
  assert.equal(api.enregistrerVente({ id: nouvelId(), lignes: [] }).code, "NON_CONNECTE");
  const marie = api.connexion("marie", "1234").data; // mot de passe faible importé -> changement exigé
  assert.equal(api.enregistrerVente({ id: nouvelId(), lignes: [] }).code, "MDP_A_CHANGER");
  api.changerMotDePasse("1234", "marie2026");
  const r = api.enregistrerVente({
    id: nouvelId(), vendeurId: "a1", role: "administrateur",
    lignes: [{ produitId: "p1", quantiteMilli: 1000 }],
    paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 4000 }],
  });
  assert.equal(r.ok, true, r.message);
  assert.equal(r.data.vente.vendeur_id, marie.id);
  assert.equal(r.data.vente.total_centimes, 3666);
  assert.equal(db.prepare("SELECT quantite_milli FROM stock WHERE produit_id='p1'").get().quantite_milli, 9000);
  assert.equal(api.etatSynchro().data.operationsEnAttente, enAttente + 1);
});

test("permissions par l'API : un caissier ne peut ni créer de compte, ni changer la configuration, ni faire d'entrée de stock", () => {
  const { api } = nouvelleApi();
  api.preparer(ANCIEN_LOCALSTORAGE);
  api.connexion("marie", "1234");
  api.changerMotDePasse("1234", "marie2026");
  assert.equal(api.creerCompte({ nom: "X", username: "x", motDePasse: "xxxxxx" }).code, "PERMISSION_REFUSEE");
  assert.equal(api.modifierConfiguration({ taxe_bp: 0 }).code, "PERMISSION_REFUSEE");
  assert.equal(api.entreeStock({ produitId: "p1", quantiteMilli: 1000, coutUnitaireCentimes: 100 }).code, "PERMISSION_REFUSEE");
});

test("configuration : l'admin peut fixer taxe et taux USD, pas les identifiants internes", () => {
  const { api } = nouvelleApi();
  api.preparer({});
  api.connexion("admin", "admin123");
  api.changerMotDePasse("admin123", "N0uveau!");
  const r = api.modifierConfiguration({ taxe_bp: 0, taux_usd_htg_centimes: 13250 });
  assert.equal(r.ok, true);
  assert.equal(r.data.taxeBp, 0);
  assert.equal(r.data.tauxUsdHtgCentimes, 13250);
  assert.equal(api.modifierConfiguration({ magasin_id: "autre" }).code, "CONFIG_INVALIDE");
  assert.equal(api.modifierConfiguration({ taxe_bp: 10.5 }).code, "CONFIG_INVALIDE");
});

test("listerProduits : recherche et pagination", () => {
  const { api } = nouvelleApi();
  api.preparer(ANCIEN_LOCALSTORAGE);
  api.connexion("admin", "admin123");
  api.changerMotDePasse("admin123", "N0uveau!");
  assert.equal(api.listerProduits({ recherche: "savon" }).data.length, 2);
  assert.equal(api.listerProduits({ limite: 1 }).data.length, 1);
  assert.equal(api.listerProduits({ limite: 1, decalage: 1 }).data[0].nom, "Savon");
});
