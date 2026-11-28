"use strict";
// Produits : création / modification depuis l'écran Inventaire.
// Réservé à l'administrateur et au gestionnaire. Toute variation de stock passe par un mouvement.

const { transaction, lireConfig } = require("./database");
const { ErreurMetier } = require("./montants");
const { versCentimes, versMilli } = require("./importLocal");
const V = require("./venteService");

function texte(v) {
  return v === undefined || v === null ? "" : String(v).trim();
}

// p = produit au format de l'écran Inventaire : { id, kod, deskripsyon, prixVente, prixAchat, kantiteStok, stockMinimum }
// ancienStockAffiche = quantité que l'écran affichait avant modification (pour ne reporter que la correction voulue).
function enregistrerProduitInventaire(db, acteur, p, { ancienStockAffiche } = {}) {
  V.exigerRole(acteur, V.ROLES_STOCK, "modifier les produits");
  const id = texte(p && p.id);
  const reference = texte(p.kod ?? p.reference);
  const nom = texte(p.deskripsyon ?? p.nom);
  if (!id || !reference || !nom) throw new ErreurMetier("CHAMPS_MANQUANTS", "Code, description et identifiant sont obligatoires.");
  const prix = versCentimes(p.prixVente);
  const cout = versCentimes(p.prixAchat);
  const seuil = Math.max(versMilli(p.stockMinimum), 0);
  const config = lireConfig(db);

  return transaction(db, () => {
    const autre = db.prepare("SELECT id FROM produits WHERE reference = ? AND id <> ?").get(reference, id);
    if (autre) throw new ErreurMetier("REFERENCE_PRISE", `Le code « ${reference} » est déjà utilisé par un autre produit.`);
    const t = new Date().toISOString();
    const existant = db.prepare("SELECT * FROM produits WHERE id = ?").get(id);
    let mouvement = null;

    if (!existant) {
      db.prepare(
        `INSERT INTO produits (id, reference, nom, unite, prix_vente_centimes, cout_achat_centimes, seuil_alerte_milli, modifie_le)
         VALUES (?,?,?,?,?,?,?,?)`
      ).run(id, reference, nom, texte(p.unite) || "u", prix, cout, seuil, t);
      const quantite = versMilli(p.kantiteStok);
      V.ecrireStock(db, config.magasin_id, id, quantite, cout);
      if (quantite !== 0) {
        mouvement = { type: "ENTREE", quantite, stockApres: quantite, motif: "Stock initial à la création du produit" };
      }
    } else {
      db.prepare(
        `UPDATE produits SET reference = ?, nom = ?, prix_vente_centimes = ?, cout_achat_centimes = ?,
           seuil_alerte_milli = ?, actif = 1, version = version + 1, modifie_le = ? WHERE id = ?`
      ).run(reference, nom, prix, cout, seuil, t, id);
      // Correction manuelle de quantité : seul l'écart saisi par l'utilisateur est reporté.
      if (p.kantiteStok !== undefined && ancienStockAffiche !== undefined) {
        const delta = versMilli(p.kantiteStok) - versMilli(ancienStockAffiche);
        if (delta !== 0) {
          const s = V.lireStock(db, config.magasin_id, existant);
          const apres = s.quantite + delta;
          V.ecrireStock(db, config.magasin_id, id, apres, s.coutMoyen);
          mouvement = { type: "AJUSTEMENT", quantite: delta, stockApres: apres, cout: s.coutMoyen,
            motif: texte(p.motif) || "Correction de quantité depuis l'inventaire" };
        }
      }
    }

    if (mouvement) {
      const mid = V.ajouterMouvement(db, {
        magasinId: config.magasin_id, produitId: id, type: mouvement.type, quantite: mouvement.quantite,
        cout: mouvement.cout ?? cout, stockApres: mouvement.stockApres, motif: mouvement.motif,
        utilisateurId: acteur.id, creeLe: t,
      });
      V.ajouterOutbox(db, "MOUVEMENT_STOCK", mid, { ...db.prepare("SELECT * FROM mouvements_stock WHERE id = ?").get(mid) }, t);
    }
    const produit = { ...db.prepare("SELECT * FROM produits WHERE id = ?").get(id) };
    V.ajouterOutbox(db, "PRODUIT", id, produit, t);
    return produit;
  });
}

// Un produit n'est jamais supprimé (les ventes passées y font référence) : il est désactivé.
function desactiverProduit(db, acteur, id) {
  V.exigerRole(acteur, V.ROLES_STOCK, "retirer un produit");
  return transaction(db, () => {
    const r = db.prepare("UPDATE produits SET actif = 0, version = version + 1, modifie_le = ? WHERE id = ?")
      .run(new Date().toISOString(), id);
    if (r.changes === 0) throw new ErreurMetier("PRODUIT_INCONNU", `Produit inconnu : ${id}`);
    V.ajouterOutbox(db, "PRODUIT", id, { ...db.prepare("SELECT * FROM produits WHERE id = ?").get(id) }, new Date().toISOString());
    return true;
  });
}

module.exports = { enregistrerProduitInventaire, desactiverProduit };
