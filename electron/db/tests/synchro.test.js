"use strict";
// Bout à bout : 2 caisses et le vrai serveur Python (ignoré si Python est absent).
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { spawn, spawnSync } = require("node:child_process");
const { ouvrirBase, ecrireConfig } = require("../database");
const S = require("../venteService");
const { importerDonneesLocales } = require("../importLocal");
const { creerSynchroniseur } = require("../synchro");
const { ADMIN, CAISSIER, basePrete, fichierTemp, nouvelId } = require("./helpers");

const SERVEUR = path.resolve(__dirname, "..", "..", "..", "serveur");
const PYTHON = ["python3", "python"].find((p) => spawnSync(p, ["--version"]).status === 0);

function commande(base, ...args) {
  const r = spawnSync(PYTHON, ["-m", "pos_serveur", "--base", base, ...args], { cwd: SERVEUR, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim().split("\n").pop();
}

async function demarrerServeur() {
  const base = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "srv-")), "s.db");
  const jetons = [commande(base, "ajouter-caisse", "Caisse 1"), commande(base, "ajouter-caisse", "Caisse 2")];
  const port = 20000 + Math.floor(Math.random() * 20000);
  const proc = spawn(PYTHON, ["-m", "pos_serveur", "--base", base, "demarrer", "--port", String(port)], { cwd: SERVEUR });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(url + "/api/sante")).ok) break; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  return { url, jetons, arreter: () => proc.kill() };
}

const stock = (db, produitId) => db.prepare("SELECT quantite_milli q FROM stock WHERE produit_id = ?").get(produitId)?.q;

test("2 caisses : ventes envoyées au serveur, stock du magasin commun, pas de doublon", { skip: !PYTHON && "Python absent" }, async () => {
  const srv = await demarrerServeur();
  try {
    // Caisse 1 : 10 savons, en vend 3 pendant une coupure d'internet.
    const c1 = basePrete();
    const s1 = creerSynchroniseur(c1.db);
    ecrireConfig(c1.db, { serveur_url: "http://127.0.0.1:1", serveur_jeton: srv.jetons[0] });
    S.enregistrerVente(c1.db, CAISSIER, { id: nouvelId(), lignes: [{ produitId: c1.produitId, quantiteMilli: 3000 }],
      paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 20000 }] });
    await assert.rejects(s1.synchroniser(), { code: "SERVEUR_INJOIGNABLE" });
    assert.ok(c1.db.prepare("SELECT COUNT(*) n FROM sync_outbox WHERE envoye_le IS NULL").get().n > 0, "rien n'est perdu");

    // Internet revient.
    s1.configurer({ url: srv.url, jeton: srv.jetons[0] });
    const r1 = await s1.synchroniser();
    assert.equal(r1.rejetees, 0);
    assert.equal(c1.db.prepare("SELECT COUNT(*) n FROM sync_outbox WHERE envoye_le IS NULL").get().n, 0);
    assert.equal(stock(c1.db, c1.produitId), 7000);

    // Caisse 2 : ancienne version avec le même savon (même code, autre identifiant) et son propre stock de 8.
    const db2 = ouvrirBase(fichierTemp());
    ecrireConfig(db2, { entreprise_id: "ent-1", magasin_id: "mag-autre", magasin_code: "M1", caisse_id: "cai-2",
      caisse_code: "C2", taxe_bp: 1000, taux_usd_htg_centimes: 13250 });
    importerDonneesLocales(db2, { produits: [
      { id: "ancien-savon", kod: "SAV-01", deskripsyon: "Savon", prixVente: 33.33, prixAchat: 20, kantiteStok: 8 },
      { id: "riz", kod: "RIZ-01", deskripsyon: "Riz", prixVente: 50, prixAchat: 30, kantiteStok: 5 },
    ], comptes: [] });
    const s2 = creerSynchroniseur(db2);
    s2.configurer({ url: srv.url, jeton: srv.jetons[1] });
    const r2 = await s2.synchroniser();
    assert.deepEqual(r2.premiereSynchro, { magasinAdopte: true, produitsRelies: 1 });
    assert.equal(db2.prepare("SELECT valeur FROM config WHERE cle = 'magasin_id'").get().valeur, "mag-1");
    assert.equal(db2.prepare("SELECT id FROM produits WHERE reference = 'SAV-01'").get().id, c1.produitId);
    assert.equal(stock(db2, c1.produitId), 7000, "le stock du serveur gagne, pas de stock doublé");
    assert.equal(stock(db2, "riz"), 5000, "produit nouveau : son stock est repris");

    // Caisse 2 vend 2 savons ; caisse 1 voit le stock commun après sa synchro.
    S.enregistrerVente(db2, CAISSIER, { id: nouvelId(), lignes: [{ produitId: c1.produitId, quantiteMilli: 2000 }],
      paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 10000 }] });
    assert.equal(stock(db2, c1.produitId), 5000);
    await s2.synchroniser();
    const r3 = await s1.synchroniser();
    assert.equal(stock(c1.db, c1.produitId), 5000);
    assert.equal(r3.produitsAjoutes, 1, "le riz créé sur la caisse 2 apparaît sur la caisse 1");
    assert.equal(stock(c1.db, "riz"), 5000);

    // Vente sur caisse 1 pas encore envoyée : le stock affiché la compte quand même.
    S.enregistrerVente(c1.db, CAISSIER, { id: nouvelId(), lignes: [{ produitId: "riz", quantiteMilli: 1000 }],
      paiements: [{ mode: "CASH", devise: "HTG", montantCentimes: 10000 }] });
    const { appliquerStockServeur } = require("../synchro");
    const r = await fetch(srv.url + "/api/sync/stock", { headers: { Authorization: `Bearer ${srv.jetons[0]}` } });
    appliquerStockServeur(c1.db, (await r.json()).data);
    assert.equal(stock(c1.db, "riz"), 4000);
  } finally {
    srv.arreter();
  }
});

test("synchro : configuration vérifiée, adresse et jeton obligatoires", () => {
  const { db } = basePrete();
  const s = creerSynchroniseur(db);
  assert.throws(() => s.configurer({ url: "ftp://x", jeton: "x".repeat(30) }), { code: "URL_INVALIDE" });
  assert.throws(() => s.configurer({ url: "https://exemple.ht", jeton: "court" }), { code: "JETON_INVALIDE" });
  assert.deepEqual(s.configurer({ url: "https://exemple.ht/", jeton: "x".repeat(30) }), { url: "https://exemple.ht" });
  assert.equal(s.etat().configure, true);
  assert.equal(JSON.stringify(s.etat()).includes("x".repeat(30)), false, "le jeton n'est jamais renvoyé à l'interface");
});
