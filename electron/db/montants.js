"use strict";
// Calculs monétaires exacts en entiers. Aucune fonction ici ne touche la base.

class ErreurMetier extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function entier(valeur, nom, { min = 0 } = {}) {
  if (!Number.isSafeInteger(valeur) || valeur < min) {
    throw new ErreurMetier("VALEUR_INVALIDE", `${nom} doit être un entier >= ${min} (reçu : ${valeur})`);
  }
  return valeur;
}

// Division entière arrondie au plus proche (0,5 vers le haut), pour a >= 0, b > 0.
function divArrondi(a, b) {
  if (a < 0) return -divArrondi(-a, b);
  return Math.floor((2 * a + b) / (2 * b));
}

// prix (centimes / unité) x quantité (millièmes) -> centimes
function montantLigne(prixCentimes, quantiteMilli) {
  return divArrondi(prixCentimes * quantiteMilli, 1000);
}

function taxe(baseCentimes, tauxBp) {
  return divArrondi(baseCentimes * tauxBp, 10000);
}

// Montant en devise (centimes) converti en HTG (centimes).
// taux = centimes HTG pour 1 unité de devise (ex. 132,50 HTG/USD -> 13250).
function versHtg(montantDeviseCentimes, tauxHtgCentimes) {
  return divArrondi(montantDeviseCentimes * tauxHtgCentimes, 100);
}

// Coût moyen pondéré après une entrée de stock.
// Si le stock existant est négatif ou nul, le nouveau coût est celui de l'entrée.
function coutMoyenApresEntree(qteAvantMilli, coutAvant, qteEntreeMilli, coutEntree) {
  const qAvant = Math.max(qteAvantMilli, 0);
  if (qAvant === 0) return coutEntree;
  return divArrondi(qAvant * coutAvant + qteEntreeMilli * coutEntree, qAvant + qteEntreeMilli);
}

module.exports = { ErreurMetier, entier, divArrondi, montantLigne, taxe, versHtg, coutMoyenApresEntree };
