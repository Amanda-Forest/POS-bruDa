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

// Reprise unique des crédits encore ouverts de l'ancienne version.
// - Seules les ventes à crédit avec un reste à payer, faites AVANT la mise en service de la base
//   (les suivantes sont déjà passées par la base).
// - La vente garde l'identifiant de l'ancienne transaction : l'écran Dèt peut ensuite
//   enregistrer les versements dans la base.
// - Aucun mouvement de stock : le stock repris tenait déjà compte de ces ventes.
// - Ce qui a déjà été payé est inscrit comme un seul paiement « REPRISE ».
function importerCreditsLocaux(db, transactions) {
  const config = lireConfig(db);
  if (config.import_credits_fait) return { dejaFait: true };
  const { trouverOuCreerClient } = require("./clientsService");
  const miseEnService = config.import_local_fait || new Date().toISOString();
  const liste = Array.isArray(transactions) ? transactions : [];
  const rapport = { credits: 0, resteDuCentimes: 0, ignores: [], ids: [] };

  return transaction(db, () => {
    const t = new Date().toISOString();
    for (const tr of liste) {
      const id = texte(tr?.id);
      const estCredit = tr?.paiement === "KREDI" || tr?.statut === "KREDI";
      const annulee = ["VOID", "ANNULE", "ANNULEE"].includes(String(tr?.statut || "").toUpperCase());
      const total = versCentimes(tr?.total);
      const reste = versCentimes(tr?.resteAPayer ?? tr?.resteKredi);
      if (!id || !estCredit || annulee || reste <= 0) continue;
      if (tr.venteId || db.prepare("SELECT 1 FROM ventes WHERE id = ?").get(id)) continue;
      const date = texte(tr.date, tr.createdAt) || t;
      if (date >= miseEnService) { rapport.ignores.push({ id, raison: "après la mise en service" }); continue; }
      if (reste > total) { rapport.ignores.push({ id, raison: "reste supérieur au total" }); continue; }
      const nom = texte(tr.client?.nom, tr.clientNom);
      if (!nom) { rapport.ignores.push({ id, raison: "client sans nom" }); continue; }
      const client = trouverOuCreerClient(db, { id: texte(tr.clientId, tr.client?.id) || undefined, nom,
        telephone: texte(tr.client?.telephone) });

      const paye = total - reste;
      const items = Array.isArray(tr.items) ? tr.items : [];
      const coutTotal = items.reduce((s, it) => s + versCentimes(it?.coutTotal), 0);
      let numero = texte(tr.numero) || `REPRISE-${id.slice(0, 8)}`;
      if (db.prepare("SELECT 1 FROM ventes WHERE numero = ?").get(numero)) numero = `${numero}-${id.slice(0, 4)}`;
      db.prepare(
        `INSERT INTO ventes (id, numero, entreprise_id, magasin_id, caisse_id, vendeur_id, client_id, devise,
           sous_total_centimes, remise_centimes, taxe_taux_bp, taxe_centimes, total_centimes, cout_total_centimes,
           paye_centimes, monnaie_rendue_centimes, reste_du_centimes, statut, statut_paiement, cree_le, origine)
         VALUES (?,?,?,?,?,?,?,'HTG',?,?,?,?,?,?,?,0,?,'VALIDEE',?,?,'REPRISE')`
      ).run(id, numero, config.entreprise_id, config.magasin_id, config.caisse_id, "REPRISE", client.id,
        versCentimes(tr.sousTotal) || total, versCentimes(tr.rabe), Math.round(Number(tr.tauxTaks || 0) * 100) || 0,
        versCentimes(tr.taks), total, coutTotal, paye, reste, paye > 0 ? "PARTIELLE" : "CREDIT", date);

      // Lignes (pour l'historique), seulement pour les produits connus de la base.
      let position = 0;
      for (const it of items) {
        const produit = db.prepare("SELECT * FROM produits WHERE id = ?").get(texte(it?.productId, it?.produitId));
        const qte = versMilli(it?.quantite ?? it?.kantite);
        if (!produit || qte <= 0) continue;
        db.prepare(
          `INSERT INTO lignes_vente (id, vente_id, position, produit_id, reference, nom, unite, quantite_milli,
             prix_unitaire_centimes, remise_centimes, total_centimes, cout_unitaire_centimes, cout_total_centimes)
           VALUES (?,?,?,?,?,?,?,?,?,0,?,?,?)`
        ).run(randomUUID(), id, ++position, produit.id, produit.reference, produit.nom, produit.unite, qte,
          versCentimes(it.prixVente ?? it.prixInite), versCentimes(it.sousTotal ?? it.montant),
          versCentimes(it.prixAchat), versCentimes(it.coutTotal));
      }
      if (paye > 0) {
        db.prepare(
          `INSERT INTO paiements (id, vente_id, mode, devise, montant_devise_centimes, taux_htg_centimes,
             montant_htg_centimes, utilisateur_id, cree_le) VALUES (?,?,'REPRISE','HTG',?,100,?,'REPRISE',?)`
        ).run(randomUUID(), id, paye, paye, date);
      }
      db.prepare("INSERT INTO sync_outbox (id, type, entite_id, payload, cree_le) VALUES (?,?,?,?,?)")
        .run(randomUUID(), "VENTE_REPRISE", id, JSON.stringify({ id, numero, clientId: client.id, total, paye, reste }), t);
      rapport.credits++;
      rapport.resteDuCentimes += reste;
      rapport.ids.push(id);
    }
    db.prepare("INSERT INTO config (cle, valeur) VALUES ('import_credits_fait', ?)").run(t);
    journaliser(db, "IMPORT_CREDITS", null, { credits: rapport.credits, resteDuCentimes: rapport.resteDuCentimes,
      ignores: rapport.ignores.length });
    return rapport;
  });
}

module.exports = { importerDonneesLocales, importerClientsLocaux, importerCreditsLocaux, versCentimes, versMilli };
