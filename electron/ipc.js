"use strict";
// Pont entre l'interface (renderer) et la base locale (processus principal).
// L'utilisateur connecté est gardé ICI : l'interface ne peut pas choisir son rôle.
// Chaque fonction renvoie { ok: true, data } ou { ok: false, code, message }.

const { randomUUID } = require("node:crypto");
const { lireConfig, ecrireConfig } = require("./db/database");
const comptes = require("./db/comptes");
const ventes = require("./db/venteService");
const { importerDonneesLocales, importerClientsLocaux, importerVentesLocales } = require("./db/importLocal");
const clients = require("./db/clientsService");
const rapports = require("./db/rapportsService");
const produits = require("./db/produitsService");
const { creerSynchroniseur } = require("./db/synchro");

const CLES_CONFIG_ADMIN = new Set(["taxe_bp", "taux_usd_htg_centimes", "magasin_code", "caisse_code", "nom_entreprise"]);

function initialiserConfig(db) {
  const c = lireConfig(db);
  const defauts = {
    entreprise_id: randomUUID(), magasin_id: randomUUID(), magasin_code: "M1",
    caisse_id: randomUUID(), caisse_code: "C1", taxe_bp: "0",
  };
  const manquants = {};
  for (const [cle, valeur] of Object.entries(defauts)) if (c[cle] === undefined) manquants[cle] = valeur;
  if (Object.keys(manquants).length) ecrireConfig(db, manquants);
}

function creerApi(db, { fetchFn } = {}) {
  initialiserConfig(db);
  const session = { utilisateur: null };
  const synchro = creerSynchroniseur(db, fetchFn ? { fetchFn } : {});

  function connecte({ autoriserChangementMdp = false } = {}) {
    if (!session.utilisateur) {
      const e = new Error("Veuillez vous connecter.");
      e.code = "NON_CONNECTE";
      throw e;
    }
    if (session.utilisateur.doitChangerMotDePasse && !autoriserChangementMdp) {
      const e = new Error("Vous devez changer votre mot de passe avant de continuer.");
      e.code = "MDP_A_CHANGER";
      throw e;
    }
    return session.utilisateur;
  }

  function adminRequis() {
    const u = connecte();
    if (u.role !== "administrateur") {
      const e = new Error("Action réservée à l'administrateur.");
      e.code = "PERMISSION_REFUSEE";
      throw e;
    }
    return u;
  }

  const api = {
    // Au démarrage : reprise unique des anciennes données, puis compte admin si aucun compte.
    preparer(snapshot) {
      const c = lireConfig(db);
      if (!c.import_local_fait && snapshot && snapshot.tauxTaxePourcent !== undefined) {
        const bp = Math.round(Number(snapshot.tauxTaxePourcent) * 100);
        if (Number.isSafeInteger(bp) && bp >= 0) ecrireConfig(db, { taxe_bp: bp });
      }
      const rapport = importerDonneesLocales(db, snapshot || {});
      const rapportClients = importerClientsLocaux(db, (snapshot || {}).clients);
      const rapportVentes = importerVentesLocales(db, (snapshot || {}).transactions);
      comptes.initialiserAdmin(db);
      return { ...rapport, clients: rapportClients, ventes: rapportVentes };
    },

    connexion(username, motDePasse) {
      session.utilisateur = comptes.connexion(db, username, motDePasse);
      return session.utilisateur;
    },

    deconnexion() {
      if (session.utilisateur) comptes.journaliser(db, "DECONNEXION", session.utilisateur.id, null);
      session.utilisateur = null;
      return true;
    },

    utilisateurConnecte() {
      return session.utilisateur;
    },

    changerMotDePasse(ancien, nouveau) {
      const u = connecte({ autoriserChangementMdp: true });
      session.utilisateur = comptes.changerMotDePasse(db, u, ancien, nouveau);
      return session.utilisateur;
    },

    creerCompte(donnees) {
      return comptes.creerCompte(db, adminRequis(), donnees || {});
    },

    reinitialiserMotDePasse(compteId, nouveau) {
      return comptes.reinitialiserMotDePasse(db, adminRequis(), compteId, nouveau);
    },

    changerRole(compteId, role) {
      return comptes.changerRole(db, adminRequis(), compteId, role);
    },

    desactiverCompte(compteId) {
      return comptes.desactiverCompte(db, adminRequis(), compteId);
    },

    listerComptes() {
      return comptes.listerComptes(db, adminRequis());
    },

    lireConfiguration() {
      connecte();
      const c = lireConfig(db);
      return {
        magasinCode: c.magasin_code, caisseCode: c.caisse_code,
        taxeBp: Number(c.taxe_bp), tauxUsdHtgCentimes: c.taux_usd_htg_centimes ? Number(c.taux_usd_htg_centimes) : null,
        nomEntreprise: c.nom_entreprise || "",
        // Date de mise en service de la base : l'historique antérieur est resté dans l'ancienne version.
        miseEnService: c.import_local_fait || null,
      };
    },

    modifierConfiguration(valeurs) {
      const u = adminRequis();
      const propres = {};
      for (const [cle, valeur] of Object.entries(valeurs || {})) {
        if (!CLES_CONFIG_ADMIN.has(cle)) throw Object.assign(new Error(`Paramètre non modifiable : ${cle}`), { code: "CONFIG_INVALIDE" });
        if ((cle === "taxe_bp" || cle === "taux_usd_htg_centimes") && !(Number.isSafeInteger(valeur) && valeur >= 0)) {
          throw Object.assign(new Error(`${cle} doit être un entier positif.`), { code: "CONFIG_INVALIDE" });
        }
        propres[cle] = valeur;
      }
      ecrireConfig(db, propres);
      comptes.journaliser(db, "CONFIG_MODIFIEE", u.id, propres);
      return api.lireConfiguration();
    },

    listerProduits({ recherche = "", limite = 50, decalage = 0 } = {}) {
      connecte();
      const c = lireConfig(db);
      const motif = `%${String(recherche).trim()}%`;
      const lim = Math.min(Math.max(Number(limite) || 50, 1), 200);
      return db.prepare(
        `SELECT p.id, p.reference, p.nom, p.unite, p.prix_vente_centimes, p.seuil_alerte_milli,
                COALESCE(s.quantite_milli, 0) AS quantite_milli
         FROM produits p LEFT JOIN stock s ON s.produit_id = p.id AND s.magasin_id = ?
         WHERE p.actif = 1 AND (p.nom LIKE ? OR p.reference LIKE ?)
         ORDER BY p.nom LIMIT ? OFFSET ?`
      ).all(c.magasin_id, motif, motif, lim, Math.max(Number(decalage) || 0, 0)).map((r) => ({ ...r }));
    },

    enregistrerVente(demande) {
      return ventes.enregistrerVente(db, connecte(), demande);
    },

    enregistrerPaiementCredit(demande) {
      return ventes.enregistrerPaiementCredit(db, connecte(), demande);
    },

    tableauDeBord(periodes) {
      return rapports.tableauDeBord(db, connecte(), periodes || {});
    },

    etatStock() {
      return rapports.etatStock(db, connecte());
    },

    mouvementsStock(options) {
      return rapports.mouvementsStock(db, connecte(), options || {});
    },

    listerVentes(options) {
      return rapports.listerVentes(db, connecte(), options || {});
    },

    ventesParTranche(tranches) {
      return rapports.ventesParTranche(db, connecte(), tranches);
    },

    listerClients(options) {
      connecte();
      return clients.listerClients(db, options || {});
    },

    annulerVente(demande) {
      return ventes.annulerVente(db, connecte(), demande || {});
    },

    apercuRetour(demande) {
      return ventes.apercuRetour(db, connecte(), demande || {});
    },

    enregistrerRetour(demande) {
      return ventes.enregistrerRetour(db, connecte(), demande);
    },

    soldeClient(clientId) {
      connecte();
      return ventes.soldeClient(db, clientId);
    },

    lireVente(id) {
      connecte();
      return ventes.lireVente(db, id);
    },

    entreeStock(donnees) {
      return ventes.entreeStock(db, connecte(), donnees || {});
    },

    enregistrerProduitInventaire(produit, options) {
      return produits.enregistrerProduitInventaire(db, connecte(), produit || {}, options || {});
    },

    desactiverProduit(id) {
      return produits.desactiverProduit(db, connecte(), id);
    },

    etatSynchro() {
      connecte();
      const r = db.prepare(
        `SELECT SUM(CASE WHEN envoye_le IS NULL THEN 1 ELSE 0 END) AS attente, MAX(envoye_le) AS dernier
         FROM sync_outbox`
      ).get();
      const rejetees = db.prepare("SELECT COUNT(*) n FROM sync_outbox WHERE envoye_le IS NULL AND derniere_erreur IS NOT NULL").get().n;
      return { operationsEnAttente: r.attente || 0, operationsRefusees: rejetees, derniereSynchro: r.dernier || null,
        serveur: synchro.etat() };
    },

    // Adresse du serveur (en ligne ou ordinateur serveur du magasin) et jeton de cette caisse.
    configurerServeur(valeurs) {
      const u = adminRequis();
      const r = synchro.configurer(valeurs || {});
      comptes.journaliser(db, "SERVEUR_CONFIGURE", u.id, { url: r.url });
      synchro.synchroniser().catch(() => {});
      return synchro.etat();
    },

    // Asynchrone : renvoie une promesse (gérée par l'enveloppe).
    synchroniserMaintenant() {
      connecte();
      return synchro.synchroniser();
    },

    // Stock du magasin tel que la caisse le connaît (stock du serveur + ventes pas encore envoyées).
    stockPourCaisse() {
      connecte();
      return db.prepare(
        `SELECT p.id, p.reference, p.nom, p.unite, p.prix_vente_centimes, p.cout_achat_centimes, p.seuil_alerte_milli,
                COALESCE(s.quantite_milli, 0) AS quantite_milli
         FROM produits p LEFT JOIN stock s ON s.produit_id = p.id AND s.magasin_id = ? WHERE p.actif = 1`
      ).all(lireConfig(db).magasin_id).map((x) => ({ ...x }));
    },
  };

  // Enveloppe : jamais d'exception vers l'interface, toujours { ok, ... }.
  const sur = {};
  for (const [nom, fn] of Object.entries(api)) {
    const echec = (e) => {
      if (!e.code) console.error(`[ipc] ${nom}`, e);
      return { ok: false, code: e.code || "ERREUR_INTERNE", message: e.code ? e.message : "Erreur interne, voir le journal." };
    };
    sur[nom] = (...args) => {
      try {
        const data = fn(...args);
        if (data && typeof data.then === "function") return data.then((d) => ({ ok: true, data: d }), echec);
        return { ok: true, data };
      } catch (e) {
        return echec(e);
      }
    };
  }
  return { api: sur, session, synchro };
}

module.exports = { creerApi, METHODES: [
  "preparer", "connexion", "deconnexion", "utilisateurConnecte", "changerMotDePasse", "creerCompte", "listerComptes",
  "lireConfiguration", "modifierConfiguration", "listerProduits", "enregistrerVente", "lireVente", "entreeStock",
  "enregistrerProduitInventaire", "desactiverProduit", "etatSynchro",
  "reinitialiserMotDePasse", "changerRole", "desactiverCompte",
  "enregistrerPaiementCredit", "soldeClient", "listerClients", "tableauDeBord", "ventesParTranche", "annulerVente",
  "apercuRetour", "enregistrerRetour", "listerVentes",
  "etatStock", "mouvementsStock",
  "configurerServeur", "synchroniserMaintenant", "stockPourCaisse",
] };
