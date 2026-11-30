"use strict";
// Expose à l'interface une API limitée : window.posApi.<methode>(...) -> Promise<{ ok, data | code, message }>.
// Aucun accès direct à Node ni à la base depuis l'interface.

const { contextBridge, ipcRenderer } = require("electron");

const METHODES = [
  "preparer", "connexion", "deconnexion", "utilisateurConnecte", "changerMotDePasse", "creerCompte", "listerComptes",
  "lireConfiguration", "modifierConfiguration", "listerProduits", "enregistrerVente", "lireVente", "entreeStock",
  "enregistrerProduitInventaire", "desactiverProduit", "etatSynchro",
  "reinitialiserMotDePasse", "changerRole", "desactiverCompte",
  "enregistrerPaiementCredit", "soldeClient", "listerClients", "tableauDeBord", "ventesParTranche", "annulerVente",
  "apercuRetour", "enregistrerRetour", "listerVentes",
  "etatStock", "mouvementsStock",
  "configurerServeur", "synchroniserMaintenant", "stockPourCaisse",
];

const posApi = {};
for (const nom of METHODES) {
  posApi[nom] = (...args) => ipcRenderer.invoke(`pos:${nom}`, ...args);
}

contextBridge.exposeInMainWorld("posApi", Object.freeze(posApi));
