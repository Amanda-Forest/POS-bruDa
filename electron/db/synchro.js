"use strict";
// Synchronisation avec le serveur (en ligne ou ordinateur serveur du magasin).
// 1) Envoi : la file sync_outbox part par lots compressés ; une opération n'est marquée envoyée
//    que lorsque le serveur l'a acceptée. Sans internet, rien n'est perdu : la file attend.
// 2) Réception : le serveur tient le stock du magasin pour toutes les caisses. Le stock local devient
//    stock du serveur + mouvements de cette caisse pas encore envoyés. Les produits créés sur une
//    autre caisse sont ajoutés ici.

const zlib = require("node:zlib");
const { transaction, lireConfig, ecrireConfig } = require("./database");

const TAILLE_LOT = 200;
const DELAI_NORMAL_MS = 30_000;
const DELAI_MAX_MS = 10 * 60_000;
const DELAI_REQUETE_MS = 30_000;

function erreur(code, message) {
  const e = new Error(message);
  e.code = code;
  return e;
}

function normaliserUrl(url) {
  const texte = String(url ?? "").trim().replace(/\/+$/, "");
  let u;
  try {
    u = new URL(texte);
  } catch {
    throw erreur("URL_INVALIDE", "Adresse du serveur invalide (ex. https://monserveur.com ou http://192.168.1.10:8080).");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw erreur("URL_INVALIDE", "L'adresse doit commencer par http:// ou https://.");
  return texte;
}

// Les premières versions mettaient dans la file un résumé (VENTE_REPRISE) au lieu de la vente complète :
// on le remplace par la vente complète avant l'envoi, pour que le serveur la compte.
function convertirAnciennesReprises(db) {
  const anciennes = db.prepare("SELECT id, entite_id, cree_le FROM sync_outbox WHERE type = 'VENTE_REPRISE'").all();
  if (anciennes.length === 0) return 0;
  const { lireVente, ajouterOutbox } = require("./venteService");
  transaction(db, () => {
    for (const a of anciennes) {
      const vente = lireVente(db, a.entite_id);
      if (vente) ajouterOutbox(db, "VENTE", a.entite_id, vente, a.cree_le);
      // L'ancienne ligne est gardée (historique) sous un autre type, jamais renvoyée.
      db.prepare("UPDATE sync_outbox SET type = 'VENTE_REPRISE_REMPLACEE', envoye_le = COALESCE(envoye_le, ?) WHERE id = ?")
        .run(new Date().toISOString(), a.id);
    }
  });
  return anciennes.length;
}

function lotAEnvoyer(db, limite = TAILLE_LOT) {
  convertirAnciennesReprises(db);
  return db.prepare(
    `SELECT id, type, entite_id, payload, cree_le FROM sync_outbox WHERE envoye_le IS NULL ORDER BY cree_le, rowid LIMIT ?`
  ).all(limite).map((e) => ({ ...e, payload: JSON.parse(e.payload) }));
}

function marquerResultat(db, { acceptes = [], rejetes = [] } = {}) {
  const t = new Date().toISOString();
  transaction(db, () => {
    const ok = db.prepare("UPDATE sync_outbox SET envoye_le = ?, derniere_erreur = NULL WHERE id = ? AND envoye_le IS NULL");
    for (const id of acceptes) ok.run(t, id);
    const ko = db.prepare("UPDATE sync_outbox SET tentatives = tentatives + 1, derniere_erreur = ? WHERE id = ?");
    for (const r of rejetes) if (r && r.id) ko.run(`${r.code}: ${r.message}`.slice(0, 500), r.id);
  });
}

// Mouvements de stock de cette caisse que le serveur n'a pas encore reçus, par produit.
// connusDuServeur : produits pour lesquels le serveur a déjà un stock ; il ignorera leur STOCK_INITIAL.
function mouvementsEnAttente(db, magasinId, connusDuServeur = new Set()) {
  const parProduit = new Map();
  const ajouter = (m) => {
    if (!m || (m.magasin_id && m.magasin_id !== magasinId)) return;
    parProduit.set(m.produit_id, (parProduit.get(m.produit_id) || 0) + Number(m.quantite_milli || 0));
  };
  for (const e of db.prepare(
    "SELECT type, payload FROM sync_outbox WHERE envoye_le IS NULL AND type IN ('MOUVEMENT_STOCK','VENTE','STOCK_INITIAL')"
  ).all()) {
    const p = JSON.parse(e.payload);
    if (e.type === "VENTE") (p.mouvements || []).forEach(ajouter);
    else if (e.type === "STOCK_INITIAL" && connusDuServeur.has(p.produit_id)) continue;
    else ajouter(p);
  }
  return parProduit;
}

function appliquerStockServeur(db, reponse) {
  const config = lireConfig(db);
  const magasinId = config.magasin_id;
  return transaction(db, () => {
    const rapport = { produitsAjoutes: 0, stocksMisAJour: 0, produitsIgnores: [] };
    for (const p of reponse.produits || []) {
      if (db.prepare("SELECT 1 FROM produits WHERE id = ?").get(p.id)) continue;
      if (p.reference && db.prepare("SELECT 1 FROM produits WHERE reference = ?").get(p.reference)) {
        // Même code produit mais autre identifiant : ne pas créer de doublon, à régler par l'admin.
        rapport.produitsIgnores.push({ id: p.id, reference: p.reference, nom: p.nom });
        continue;
      }
      db.prepare(
        `INSERT INTO produits (id, reference, nom, unite, prix_vente_centimes, cout_achat_centimes, seuil_alerte_milli,
           actif, version, modifie_le) VALUES (?,?,?,?,?,?,?,?,?,?)`
      ).run(p.id, p.reference || `SRV-${String(p.id).slice(0, 8)}`, p.nom, p.unite || "u", p.prix_vente_centimes || 0,
        p.cout_achat_centimes || 0, p.seuil_alerte_milli || 0, p.actif ? 1 : 0, p.version || 1, p.modifie_le || new Date().toISOString());
      rapport.produitsAjoutes++;
    }
    const connus = new Set((reponse.stock || []).filter((x) => x.magasin_id === magasinId).map((x) => x.produit_id));
    const attente = mouvementsEnAttente(db, magasinId, connus);
    const lire = db.prepare("SELECT quantite_milli, cout_moyen_centimes FROM stock WHERE magasin_id = ? AND produit_id = ?");
    const ecrire = db.prepare(
      `INSERT INTO stock (magasin_id, produit_id, quantite_milli, cout_moyen_centimes) VALUES (?,?,?,?)
       ON CONFLICT(magasin_id, produit_id) DO UPDATE SET quantite_milli = excluded.quantite_milli`
    );
    for (const s of reponse.stock || []) {
      if (s.magasin_id !== magasinId) continue;
      if (!db.prepare("SELECT 1 FROM produits WHERE id = ?").get(s.produit_id)) continue;
      const voulu = Number(s.quantite_milli) + (attente.get(s.produit_id) || 0);
      const actuel = lire.get(magasinId, s.produit_id);
      if (actuel && actuel.quantite_milli === voulu) continue;
      const cout = actuel ? actuel.cout_moyen_centimes
        : db.prepare("SELECT cout_achat_centimes c FROM produits WHERE id = ?").get(s.produit_id).c;
      ecrire.run(magasinId, s.produit_id, voulu, cout);
      rapport.stocksMisAJour++;
    }
    db.prepare("INSERT INTO config (cle, valeur) VALUES ('stock_serveur_le', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur")
      .run(new Date().toISOString());
    return rapport;
  });
}

// Remplace une valeur (identifiant) partout où elle apparaît dans la file pas encore envoyée.
function remplacerDansFile(db, ancien, nouveau) {
  db.prepare("UPDATE sync_outbox SET payload = replace(payload, ?, ?) WHERE envoye_le IS NULL")
    .run(JSON.stringify(ancien), JSON.stringify(nouveau));
  db.prepare("UPDATE sync_outbox SET entite_id = ? WHERE entite_id = ? AND envoye_le IS NULL").run(nouveau, ancien);
}

// Première synchronisation d'une caisse (rien encore envoyé) : elle rejoint le magasin déjà connu du
// serveur et reprend les identifiants des produits du serveur ayant le même code. Ainsi une 2e caisse
// qui avait ses propres données de l'ancienne version ne crée ni 2e magasin ni produits en double.
function premiereSynchro(db, reponse) {
  const c = lireConfig(db);
  if (c.premiere_synchro_faite) return null;
  const rapport = { magasinAdopte: false, produitsRelies: 0 };
  if (db.prepare("SELECT 1 FROM sync_outbox WHERE envoye_le IS NOT NULL LIMIT 1").get()) {
    ecrireConfig(db, { premiere_synchro_faite: new Date().toISOString() });
    return rapport;
  }
  transaction(db, () => {
    db.exec("PRAGMA defer_foreign_keys = ON");
    if (reponse.magasinId && reponse.magasinId !== c.magasin_id) {
      for (const table of ["stock", "mouvements_stock", "ventes"]) {
        db.prepare(`UPDATE ${table} SET magasin_id = ? WHERE magasin_id = ?`).run(reponse.magasinId, c.magasin_id);
      }
      remplacerDansFile(db, c.magasin_id, reponse.magasinId);
      db.prepare("UPDATE config SET valeur = ? WHERE cle = 'magasin_id'").run(reponse.magasinId);
      rapport.magasinAdopte = true;
    }
    for (const p of reponse.produits || []) {
      if (!p.reference || db.prepare("SELECT 1 FROM produits WHERE id = ?").get(p.id)) continue;
      const local = db.prepare("SELECT id FROM produits WHERE reference = ?").get(p.reference);
      if (!local) continue;
      db.prepare("UPDATE produits SET id = ? WHERE id = ?").run(p.id, local.id);
      for (const table of ["stock", "mouvements_stock", "lignes_vente", "lignes_retour"]) {
        db.prepare(`UPDATE ${table} SET produit_id = ? WHERE produit_id = ?`).run(p.id, local.id);
      }
      remplacerDansFile(db, local.id, p.id);
      rapport.produitsRelies++;
    }
    db.prepare("INSERT INTO config (cle, valeur) VALUES ('premiere_synchro_faite', ?)").run(new Date().toISOString());
  });
  return rapport;
}

// fetchFn injectable pour les tests ; par défaut le fetch de Node/Electron.
function creerSynchroniseur(db, { fetchFn = globalThis.fetch, minuteur = setTimeout, annulerMinuteur = clearTimeout } = {}) {
  const etat = { enCours: null, delai: DELAI_NORMAL_MS, minuteur: null, derniereErreur: null, dernierEssai: null,
    dernierSucces: null, dernierRapportStock: null, arrete: true };

  async function requete(chemin, { methode = "GET", corps } = {}) {
    const c = lireConfig(db);
    if (!c.serveur_url || !c.serveur_jeton) throw erreur("SERVEUR_NON_CONFIGURE", "Serveur non configuré.");
    const entetes = { Authorization: `Bearer ${c.serveur_jeton}`, "Accept-Encoding": "gzip" };
    let body;
    if (corps !== undefined) {
      body = zlib.gzipSync(Buffer.from(JSON.stringify(corps)));
      entetes["Content-Type"] = "application/json";
      entetes["Content-Encoding"] = "gzip";
    }
    let r;
    try {
      r = await fetchFn(c.serveur_url + chemin, { method: methode, headers: entetes, body, signal: AbortSignal.timeout(DELAI_REQUETE_MS) });
    } catch (e) {
      throw erreur("SERVEUR_INJOIGNABLE", `Serveur injoignable (${e.name === "TimeoutError" ? "délai dépassé" : "pas de réseau"}).`);
    }
    let json;
    try {
      json = await r.json();  // fetch décompresse lui-même une réponse gzip
    } catch {
      throw erreur("REPONSE_INVALIDE", `Réponse illisible du serveur (HTTP ${r.status}).`);
    }
    if (!json.ok) throw erreur(json.erreur?.code || "ERREUR_SERVEUR", json.erreur?.message || `Erreur HTTP ${r.status}`);
    return json.data;
  }

  async function cycle() {
    etat.dernierEssai = new Date().toISOString();
    let envoyees = 0, rejetees = 0, premiere = null;
    if (!lireConfig(db).premiere_synchro_faite) {
      premiere = premiereSynchro(db, await requete("/api/sync/stock"));
      if (premiere) etat.premiereSynchro = premiere;
    }
    for (let tour = 0; tour < 50; tour++) {        // au plus 50 lots par cycle
      const lot = lotAEnvoyer(db);
      if (lot.length === 0) break;
      const r = await requete("/api/sync/envoyer", { methode: "POST", corps: { evenements: lot } });
      marquerResultat(db, r);
      envoyees += r.acceptes.length;
      rejetees += r.rejetes.length;
      if (r.acceptes.length === 0) break;           // que des refus : on réessaiera au prochain cycle
    }
    const stock = await requete("/api/sync/stock");
    etat.dernierRapportStock = appliquerStockServeur(db, stock);
    etat.dernierSucces = new Date().toISOString();
    etat.derniereErreur = null;
    return { envoyees, rejetees, premiereSynchro: premiere, ...etat.dernierRapportStock };
  }

  function planifier() {
    if (etat.arrete) return;
    annulerMinuteur(etat.minuteur);
    etat.minuteur = minuteur(() => { synchroniser().catch(() => {}); }, etat.delai);
    if (etat.minuteur && etat.minuteur.unref) etat.minuteur.unref();
  }

  // Un seul cycle à la fois. Sans internet : essais espacés (30 s, 1 min, 2 min... jusqu'à 10 min).
  function synchroniser() {
    if (etat.enCours) return etat.enCours;
    etat.enCours = cycle()
      .then((r) => { etat.delai = DELAI_NORMAL_MS; return r; })
      .catch((e) => {
        etat.derniereErreur = { code: e.code || "ERREUR_INTERNE", message: e.code ? e.message : "Erreur interne." };
        if (!e.code) console.error("[synchro]", e);
        etat.delai = e.code === "SERVEUR_NON_CONFIGURE" ? DELAI_NORMAL_MS : Math.min(etat.delai * 2, DELAI_MAX_MS);
        throw e;
      })
      .finally(() => { etat.enCours = null; planifier(); });
    return etat.enCours;
  }

  return {
    demarrer() { etat.arrete = false; etat.delai = 2_000; planifier(); etat.delai = DELAI_NORMAL_MS; },
    arreter() { etat.arrete = true; annulerMinuteur(etat.minuteur); },
    synchroniser,
    configurer({ url, jeton } = {}) {
      const propre = normaliserUrl(url);
      const j = String(jeton ?? "").trim();
      if (j.length < 20) throw erreur("JETON_INVALIDE", "Jeton de caisse invalide (il est affiché par le serveur à l'ajout de la caisse).");
      ecrireConfig(db, { serveur_url: propre, serveur_jeton: j });
      etat.delai = DELAI_NORMAL_MS;
      return { url: propre };
    },
    etat() {
      const c = lireConfig(db);
      return { configure: Boolean(c.serveur_url && c.serveur_jeton), url: c.serveur_url || null,
        dernierEssai: etat.dernierEssai, dernierSucces: etat.dernierSucces, derniereErreur: etat.derniereErreur,
        stockServeurLe: c.stock_serveur_le || null, produitsIgnores: etat.dernierRapportStock?.produitsIgnores || [],
        premiereSynchro: etat.premiereSynchro || null };
    },
  };
}

module.exports = { creerSynchroniseur, lotAEnvoyer, marquerResultat, appliquerStockServeur, mouvementsEnAttente, normaliserUrl,
  premiereSynchro };
