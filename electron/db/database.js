"use strict";
// Ouverture de la base locale et transactions atomiques.
// Utilise node:sqlite, intégré à Node/Electron : aucune dépendance ajoutée.

const { DatabaseSync } = require("node:sqlite");
const { MIGRATIONS } = require("./schema");

function ouvrirBase(chemin) {
  const db = new DatabaseSync(chemin);
  // WAL + synchronous=FULL : une transaction validée survit à une coupure
  // de courant ou à la fermeture brutale de l'application.
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA synchronous = FULL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  migrer(db);
  return db;
}

function migrer(db) {
  const version = db.prepare("PRAGMA user_version").get().user_version;
  for (let v = version; v < MIGRATIONS.length; v++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
}

// Exécute fn dans une transaction : tout est validé, ou rien.
function transaction(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const resultat = fn();
    db.exec("COMMIT");
    return resultat;
  } catch (erreur) {
    try { db.exec("ROLLBACK"); } catch (_) { /* déjà annulée */ }
    throw erreur;
  }
}

function lireConfig(db) {
  const config = {};
  for (const { cle, valeur } of db.prepare("SELECT cle, valeur FROM config").all()) {
    config[cle] = valeur;
  }
  return config;
}

function ecrireConfig(db, valeurs) {
  const stmt = db.prepare(
    "INSERT INTO config (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur"
  );
  transaction(db, () => {
    for (const [cle, valeur] of Object.entries(valeurs)) stmt.run(cle, String(valeur));
  });
}

module.exports = { ouvrirBase, transaction, lireConfig, ecrireConfig };
