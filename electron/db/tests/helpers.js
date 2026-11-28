"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { ouvrirBase, ecrireConfig } = require("../database");
const S = require("../venteService");

const ADMIN = { id: "u-admin", role: "administrateur" };
const CAISSIER = { id: "u-caisse", role: "caissier" };

function fichierTemp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "softvann-"));
  return path.join(dir, "pos.db");
}

// Base prête : 1 magasin, caisse C1, taxe 10 %, taux 132,50 HTG/USD, 1 produit en stock.
function basePrete(chemin = fichierTemp(), { taxeBp = 1000 } = {}) {
  const db = ouvrirBase(chemin);
  ecrireConfig(db, {
    entreprise_id: "ent-1", magasin_id: "mag-1", magasin_code: "M1",
    caisse_id: "cai-1", caisse_code: "C1", taxe_bp: taxeBp, taux_usd_htg_centimes: 13250,
  });
  const produitId = S.creerProduit(db, ADMIN, {
    reference: "SAV-01", nom: "Savon", prixVenteCentimes: 3333, coutAchatCentimes: 2000, seuilAlerteMilli: 2000,
  });
  S.entreeStock(db, ADMIN, { produitId, quantiteMilli: 10000, coutUnitaireCentimes: 2000 });
  // Clients utilisés par les tests de crédit.
  const { trouverOuCreerClient } = require("../clientsService");
  trouverOuCreerClient(db, { id: "cli-1", nom: "Jean Pierre", telephone: "509 3700 0000" });
  trouverOuCreerClient(db, { id: "c", nom: "Client C" });
  return { db, chemin, produitId };
}

const nouvelId = () => randomUUID();

module.exports = { ADMIN, CAISSIER, fichierTemp, basePrete, nouvelId };
