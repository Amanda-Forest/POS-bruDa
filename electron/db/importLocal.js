"use strict";
// Reprise unique des données de l'ancienne version (localStorage) vers SQLite.
// Idempotente : une fois faite, elle n'est jamais rejouée (clé config import_local_fait).
// Les mots de passe en clair sont hachés pendant la reprise.

const { randomUUID } = require("node:crypto");
const { transaction, lireConfig } = require("./database");
const { insererCompte, journaliser } = require("./comptes");

const ROLES = new Set(["administrateur", "gestionnaire", "caissier"]);

// Montant décimal de l'ancienne version (ex. 19.99) -> centimes entiers.
function versCentimes(valeur) {
  const n = Number(valeur);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

// Quantité décimale -> millièmes entiers (peut être négative).
function versMilli(valeur) {
  const n = Number(valeur);
  return Number.isFinite(n) ? Math.round(n * 1000) : 0;
}

function texte(...valeurs) {
  for (const v of valeurs) {
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
}

function importerDonneesLocales(db, snapshot = {}) {
  if (lireConfig(db).import_local_fait) return { dejaFait: true };
  const config = lireConfig(db);
  const magasinId = config.magasin_id;
  if (!magasinId) throw new Error("magasin_id doit être configuré avant la reprise des données.");

  const produits = Array.isArray(snapshot.produits) ? snapshot.produits : [];
  const comptes = Array.isArray(snapshot.comptes) ? snapshot.comptes : [];

  return transaction(db, () => {
    const rapport = { dejaFait: false, produits: 0, stocks: 0, comptes: 0, anomalies: [] };
    const t = new Date().toISOString();
    const references = new Set(db.prepare("SELECT reference FROM produits").all().map((r) => r.reference));

    for (const p of produits) {
      const id = texte(p.id) || randomUUID();
      if (db.prepare("SELECT 1 FROM produits WHERE id = ?").get(id)) continue;
      const nom = texte(p.deskripsyon, p.nom, p.description, p.kod) || "Produit sans nom";
      let reference = texte(p.kod, p.reference, p.code) || `IMP-${id.slice(0, 8)}`;
      if (references.has(reference)) {
        const origine = reference;
        let i = 2;
        while (references.has(`${origine}-${i}`)) i++;
        reference = `${origine}-${i}`;
        rapport.anomalies.push(`Référence en double « ${origine} » renommée en « ${reference} » (${nom}).`);
      }
      references.add(reference);
      const prix = versCentimes(p.prixVente ?? p.prixInite ?? p.prixUnitaire ?? p.prix);
      const cout = versCentimes(p.prixAchat ?? p.coutAchat ?? p.prixAchatUnitaire);
      if (prix === 0) rapport.anomalies.push(`Prix de vente nul pour « ${nom} ».`);
      db.prepare(
        `INSERT INTO produits (id, reference, nom, unite, prix_vente_centimes, cout_achat_centimes, seuil_alerte_milli, modifie_le)
         VALUES (?,?,?,?,?,?,?,?)`
      ).run(id, reference, nom, texte(p.unite) || "u", prix, cout, Math.max(versMilli(p.stockMinimum), 0), t);
      rapport.produits++;

      const quantite = versMilli(p.kantiteStok ?? p.quantiteStock ?? p.stock ?? p.quantite);
      db.prepare(
        `INSERT INTO stock (magasin_id, produit_id, quantite_milli, cout_moyen_centimes) VALUES (?,?,?,?)`
      ).run(magasinId, id, quantite, cout);
      if (quantite !== 0) {
        db.prepare(
          `INSERT INTO mouvements_stock (id, magasin_id, produit_id, type, quantite_milli, cout_unitaire_centimes,
             stock_apres_milli, operation_id, motif, utilisateur_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?,?)`
        ).run(randomUUID(), magasinId, id, "AJUSTEMENT", quantite, cout, quantite, null,
              "Reprise des données de l'ancienne version", "import", t);
        rapport.stocks++;
      }
    }

    for (const c of comptes) {
      const username = texte(c.username);
      const role = texte(c.role).toLowerCase();
      if (!username || !c.password) {
        rapport.anomalies.push(`Compte ignoré (identifiant ou mot de passe manquant) : ${username || "?"}`);
        continue;
      }
      if (!ROLES.has(role)) {
        rapport.anomalies.push(`Compte « ${username} » ignoré : rôle inconnu « ${c.role} ».`);
        continue;
      }
      if (db.prepare("SELECT 1 FROM comptes WHERE username = ?").get(username)) continue;
      const faible = String(c.password).length < 6 || (username === "admin" && c.password === "admin123");
      insererCompte(db, { id: texte(c.id) || undefined, nom: texte(c.nom) || username, username,
        motDePasse: String(c.password), role, doitChanger: faible });
      rapport.comptes++;
    }

    db.prepare("INSERT INTO config (cle, valeur) VALUES ('import_local_fait', ?)").run(t);
    journaliser(db, "IMPORT_LOCAL", null, { produits: rapport.produits, comptes: rapport.comptes,
      anomalies: rapport.anomalies.length });
    return rapport;
  });
}

// Reprise des clients de l'ancienne version (une seule fois). Les identifiants sont gardés
// pour que les écrans pas encore migrés continuent de désigner le même client.
function importerClientsLocaux(db, listeClients) {
  if (lireConfig(db).import_clients_fait) return { dejaFait: true };
  const { trouverOuCreerClient } = require("./clientsService");
  const liste = Array.isArray(listeClients) ? listeClients : [];
  return transaction(db, () => {
    let importes = 0;
    for (const c of liste) {
      const nom = texte(c?.nom, c?.name);
      if (!nom) continue;
      trouverOuCreerClient(db, { id: texte(c?.id) || undefined, nom, telephone: texte(c?.telephone, c?.phone) });
      importes++;
    }
    db.prepare("INSERT INTO config (cle, valeur) VALUES ('import_clients_fait', ?)").run(new Date().toISOString());
    journaliser(db, "IMPORT_CLIENTS", null, { importes });
    return { clients: importes };
  });
}

module.exports = { importerDonneesLocales, importerClientsLocaux, versCentimes, versMilli };
