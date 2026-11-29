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

const MIN_DATE = "0000-01-01T00:00:00.000Z";
const MAX_DATE = "9999-12-31T23:59:59.999Z";

// Ventes de la période moins retours de la période.
function netDesRetours(db, debut, fin) {
  const v = db.prepare(
    `SELECT COUNT(*) AS n, COALESCE(SUM(total_centimes),0) AS ca, COALESCE(SUM(taxe_centimes),0) AS taxe,
            COALESCE(SUM(cout_total_centimes),0) AS cout
     FROM ventes WHERE statut = 'VALIDEE' AND cree_le >= ? AND cree_le < ?`
  ).get(debut, fin);
  const r = db.prepare(
    `SELECT COALESCE(SUM(r.reduction_credit_centimes + r.rembourse_centimes),0) AS ca,
            COALESCE(SUM(r.taxe_centimes),0) AS taxe, COALESCE(SUM(r.cout_centimes),0) AS cout
     FROM retours r JOIN ventes v ON v.id = r.vente_id
     WHERE v.statut = 'VALIDEE' AND r.cree_le >= ? AND r.cree_le < ?`
  ).get(debut, fin);
  return { n: v.n, ca: v.ca - r.ca, taxe: v.taxe - r.taxe, cout: v.cout - r.cout };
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

  // Les retours sont déduits à la date du retour (argent rendu ou dette réduite ce jour-là).
  const total = netDesRetours(db, MIN_DATE, MAX_DATE);
  const jour = netDesRetours(db, jourDebut, jourFin);
  const qteJour = db.prepare(
    `SELECT COALESCE(SUM(l.quantite_milli),0) AS q FROM lignes_vente l JOIN ventes v ON v.id = l.vente_id
     WHERE v.statut = 'VALIDEE' AND v.cree_le >= ? AND v.cree_le < ?`
  ).get(jourDebut, jourFin).q - db.prepare(
    `SELECT COALESCE(SUM(lr.quantite_milli),0) AS q FROM lignes_retour lr JOIN retours r ON r.id = lr.retour_id
     WHERE r.cree_le >= ? AND r.cree_le < ?`
  ).get(jourDebut, jourFin).q;
  const nouveauxClients = db.prepare("SELECT COUNT(*) AS n FROM clients WHERE cree_le >= ? AND cree_le < ?")
    .get(jourDebut, jourFin).n;

  // Ventes à crédit = ventes rattachées à un client (le client n'est demandé que pour le crédit).
  const credit = db.prepare(
    `SELECT COALESCE(SUM(total_centimes - (SELECT COALESCE(SUM(r.reduction_credit_centimes),0) FROM retours r WHERE r.vente_id = ventes.id)),0) AS total,
            COALESCE(SUM(reste_du_centimes),0) AS reste,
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
    `SELECT produitId, MAX(nom) AS nom, SUM(q) AS quantiteMilli, SUM(m) AS montantCentimes, SUM(m - c) AS margeCentimes
     FROM (
       SELECT l.produit_id AS produitId, l.nom AS nom, l.quantite_milli AS q, l.total_centimes AS m, l.cout_total_centimes AS c
       FROM lignes_vente l JOIN ventes v ON v.id = l.vente_id
       WHERE v.statut = 'VALIDEE' AND v.cree_le >= ? AND v.cree_le < ?
       UNION ALL
       SELECT lr.produit_id, NULL, -lr.quantite_milli, -lr.valeur_centimes, -lr.cout_centimes
       FROM lignes_retour lr JOIN retours r ON r.id = lr.retour_id JOIN ventes v ON v.id = r.vente_id
       WHERE v.statut = 'VALIDEE' AND r.cree_le >= ? AND r.cree_le < ?
     )
     GROUP BY produitId HAVING SUM(q) > 0 ORDER BY quantiteMilli DESC, montantCentimes DESC LIMIT 5`
  ).all(moisDebut, moisFin, moisDebut, moisFin).map((r) => ({ ...r }));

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
  return tranches.map((t, i) => {
    const r = netDesRetours(db, exigerDate(t?.debut, `tranches[${i}].debut`), exigerDate(t?.fin, `tranches[${i}].fin`));
    return { ventesCentimes: r.ca, nombreVentes: r.n, beneficeCentimes: r.ca - r.taxe - r.cout };
  });
}

module.exports = { tableauDeBord, ventesParTranche };

// Liste des ventes les plus récentes (écran Transactions). Montants et statuts viennent de la base.
function listerVentes(db, acteur, { recherche = "", limite = 500, decalage = 0 } = {}) {
  if (!acteur || !acteur.id) throw new ErreurMetier("NON_CONNECTE", "Veuillez vous connecter.");
  const motif = `%${String(recherche).trim()}%`;
  return db.prepare(
    `SELECT v.id, v.numero, v.cree_le, v.statut, v.statut_paiement, v.origine, v.total_centimes, v.paye_centimes,
            v.reste_du_centimes, v.taxe_centimes, v.remise_centimes, v.annulee_le, v.motif_annulation, v.vendeur_id,
            c.nom AS client_nom, c.telephone AS client_telephone,
            (SELECT COALESCE(SUM(r.valeur_centimes),0) FROM retours r WHERE r.vente_id = v.id) AS retours_centimes,
            (SELECT COALESCE(SUM(r.rembourse_centimes),0) FROM retours r WHERE r.vente_id = v.id) AS rembourse_centimes
     FROM ventes v LEFT JOIN clients c ON c.id = v.client_id
     WHERE (? = '%%' OR v.numero LIKE ? OR c.nom LIKE ? OR c.telephone LIKE ?)
     ORDER BY v.cree_le DESC LIMIT ? OFFSET ?`
  ).all(motif, motif, motif, motif, Math.min(Math.max(Number(limite) || 500, 1), 2000), Math.max(Number(decalage) || 0, 0))
    .map((r) => ({ ...r }));
}

module.exports.listerVentes = listerVentes;

function exigerRapports(acteur) {
  if (!acteur || !ROLES_RAPPORTS.has(acteur.role)) {
    throw new ErreurMetier("PERMISSION_REFUSEE", "Les rapports sont réservés à l'administrateur et au gestionnaire.");
  }
}

// Stock actuel par produit, avec sa valeur au coût moyen pondéré et au prix de vente.
function etatStock(db, acteur) {
  exigerRapports(acteur);
  const magasin = lireConfig(db).magasin_id;
  return db.prepare(
    `SELECT p.id, p.reference, p.nom, p.prix_vente_centimes, p.seuil_alerte_milli,
            COALESCE(s.quantite_milli, 0) AS quantite_milli,
            COALESCE(s.cout_moyen_centimes, p.cout_achat_centimes) AS cout_moyen_centimes
     FROM produits p LEFT JOIN stock s ON s.produit_id = p.id AND s.magasin_id = ?
     WHERE p.actif = 1 ORDER BY p.nom`
  ).all(magasin).map((r) => ({
    ...r,
    valeur_cout_centimes: Math.round(Math.max(r.quantite_milli, 0) * r.cout_moyen_centimes / 1000),
    valeur_vente_centimes: Math.round(Math.max(r.quantite_milli, 0) * r.prix_vente_centimes / 1000),
  }));
}

// Journal des mouvements de stock (le plus récent d'abord). types : ex. ["ENTREE"].
function mouvementsStock(db, acteur, { types = null, limite = 500 } = {}) {
  exigerRapports(acteur);
  const filtre = Array.isArray(types) && types.length ? `AND m.type IN (${types.map(() => "?").join(",")})` : "";
  return db.prepare(
    `SELECT m.id, m.type, m.quantite_milli, m.stock_apres_milli, m.stock_apres_milli - m.quantite_milli AS stock_avant_milli,
            m.cout_unitaire_centimes, m.motif, m.cree_le, m.operation_id, p.reference, p.nom
     FROM mouvements_stock m JOIN produits p ON p.id = m.produit_id
     WHERE 1 = 1 ${filtre}
     ORDER BY m.cree_le DESC, m.rowid DESC LIMIT ?`
  ).all(...(filtre ? types : []), Math.min(Math.max(Number(limite) || 500, 1), 5000)).map((r) => ({ ...r }));
}

module.exports.etatStock = etatStock;
module.exports.mouvementsStock = mouvementsStock;
