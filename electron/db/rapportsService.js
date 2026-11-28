"use strict";
// Chiffres du tableau de bord, calculés dans la base (montants en centimes entiers).
// Ventes annulées exclues. Bénéfice = (total - taxe) - coût des marchandises (coût moyen pondéré figé sur la vente).

const { lireConfig } = require("./database");
const { ErreurMetier } = require("./montants");

const ROLES_RAPPORTS = new Set(["administrateur", "gestionnaire"]);

function exigerDate(v, nom) {
  if (typeof v !== "string" || Number.isNaN(Date.parse(v))) {
    throw new ErreurMetier("DATE_INVALIDE", `${nom} doit être une date ISO.`);
  }
  return new Date(v).toISOString();
}

// periodes = { jourDebut, jourFin, moisDebut, moisFin } (ISO, calculées dans le fuseau du poste).
function tableauDeBord(db, acteur, periodes = {}) {
  if (!acteur || !ROLES_RAPPORTS.has(acteur.role)) {
    throw new ErreurMetier("PERMISSION_REFUSEE", "Le tableau de bord est réservé à l'administrateur et au gestionnaire.");
  }
  const jourDebut = exigerDate(periodes.jourDebut, "jourDebut");
  const jourFin = exigerDate(periodes.jourFin, "jourFin");
  const moisDebut = exigerDate(periodes.moisDebut, "moisDebut");
  const moisFin = exigerDate(periodes.moisFin, "moisFin");
  const magasin = lireConfig(db).magasin_id;

  const total = db.prepare(
    `SELECT COUNT(*) AS n, COALESCE(SUM(total_centimes),0) AS ca, COALESCE(SUM(taxe_centimes),0) AS taxe,
            COALESCE(SUM(cout_total_centimes),0) AS cout
     FROM ventes WHERE statut = 'VALIDEE'`
  ).get();
  const jour = db.prepare(
    `SELECT COUNT(*) AS n, COALESCE(SUM(total_centimes),0) AS ca, COALESCE(SUM(taxe_centimes),0) AS taxe,
            COALESCE(SUM(cout_total_centimes),0) AS cout
     FROM ventes WHERE statut = 'VALIDEE' AND cree_le >= ? AND cree_le < ?`
  ).get(jourDebut, jourFin);
  const qteJour = db.prepare(
    `SELECT COALESCE(SUM(l.quantite_milli),0) AS q FROM lignes_vente l JOIN ventes v ON v.id = l.vente_id
     WHERE v.statut = 'VALIDEE' AND v.cree_le >= ? AND v.cree_le < ?`
  ).get(jourDebut, jourFin).q;
  const nouveauxClients = db.prepare("SELECT COUNT(*) AS n FROM clients WHERE cree_le >= ? AND cree_le < ?")
    .get(jourDebut, jourFin).n;

  // Ventes à crédit = ventes rattachées à un client (le client n'est demandé que pour le crédit).
  const credit = db.prepare(
    `SELECT COALESCE(SUM(total_centimes),0) AS total, COALESCE(SUM(reste_du_centimes),0) AS reste,
            COUNT(DISTINCT CASE WHEN reste_du_centimes > 0 THEN client_id END) AS clients
     FROM ventes WHERE statut = 'VALIDEE' AND client_id IS NOT NULL`
  ).get();

  const stock = db.prepare(
    `SELECT COUNT(*) AS produits,
            SUM(CASE WHEN COALESCE(s.quantite_milli,0) <= 0 THEN 1 ELSE 0 END) AS rupture,
            SUM(CASE WHEN COALESCE(s.quantite_milli,0) > 0 AND COALESCE(s.quantite_milli,0) <= p.seuil_alerte_milli THEN 1 ELSE 0 END) AS faible
     FROM produits p LEFT JOIN stock s ON s.produit_id = p.id AND s.magasin_id = ?
     WHERE p.actif = 1`
  ).get(magasin);

  const meilleursProduits = db.prepare(
    `SELECT l.produit_id AS produitId, MAX(l.nom) AS nom, SUM(l.quantite_milli) AS quantiteMilli,
            SUM(l.total_centimes) AS montantCentimes, SUM(l.total_centimes - l.cout_total_centimes) AS margeCentimes
     FROM lignes_vente l JOIN ventes v ON v.id = l.vente_id
     WHERE v.statut = 'VALIDEE' AND v.cree_le >= ? AND v.cree_le < ?
     GROUP BY l.produit_id ORDER BY quantiteMilli DESC, montantCentimes DESC LIMIT 5`
  ).all(moisDebut, moisFin).map((r) => ({ ...r }));

  return {
    chiffreAffairesCentimes: total.ca,
    beneficeCentimes: total.ca - total.taxe - total.cout,
    nombreVentes: total.n,
    jour: {
      ventesCentimes: jour.ca, nombreVentes: jour.n, beneficeCentimes: jour.ca - jour.taxe - jour.cout,
      panierMoyenCentimes: jour.n ? Math.round(jour.ca / jour.n) : 0,
      quantiteVendueMilli: qteJour, nouveauxClients,
    },
    credit: {
      totalCentimes: credit.total, resteCentimes: credit.reste, recupereCentimes: credit.total - credit.reste,
      clientsAvecSolde: credit.clients,
    },
    stock: {
      produits: stock.produits, rupture: stock.rupture || 0, faible: stock.faible || 0,
      normal: stock.produits - (stock.rupture || 0) - (stock.faible || 0),
    },
    meilleursProduits,
  };
}

// Total des ventes par tranche de temps (pour le graphique).
// tranches = [{ debut, fin }] en ISO, calculées dans le fuseau du poste ; 400 tranches au plus.
function ventesParTranche(db, acteur, tranches) {
  if (!acteur || !ROLES_RAPPORTS.has(acteur.role)) {
    throw new ErreurMetier("PERMISSION_REFUSEE", "Les rapports sont réservés à l'administrateur et au gestionnaire.");
  }
  if (!Array.isArray(tranches) || tranches.length === 0 || tranches.length > 400) {
    throw new ErreurMetier("TRANCHES_INVALIDES", "Entre 1 et 400 tranches de temps.");
  }
  const stmt = db.prepare(
    `SELECT COALESCE(SUM(total_centimes),0) AS ca, COUNT(*) AS n,
            COALESCE(SUM(total_centimes - taxe_centimes - cout_total_centimes),0) AS benefice
     FROM ventes WHERE statut = 'VALIDEE' AND cree_le >= ? AND cree_le < ?`
  );
  return tranches.map((t, i) => {
    const r = stmt.get(exigerDate(t?.debut, `tranches[${i}].debut`), exigerDate(t?.fin, `tranches[${i}].fin`));
    return { ventesCentimes: r.ca, nombreVentes: r.n, beneficeCentimes: r.benefice };
  });
}

module.exports = { tableauDeBord, ventesParTranche };
