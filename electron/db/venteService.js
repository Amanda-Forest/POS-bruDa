"use strict";
// Règles métier : ventes et entrées de stock.
// Toutes les écritures d'une opération se font dans UNE transaction SQLite.
// Les prix et coûts viennent de la base, jamais de l'interface.

const { randomUUID } = require("node:crypto");
const { transaction, lireConfig } = require("./database");
const M = require("./montants");
const clients = require("./clientsService");
const { ErreurMetier, entier } = M;

const ROLES_VENTE = new Set(["administrateur", "gestionnaire", "caissier"]);
const ROLES_STOCK = new Set(["administrateur", "gestionnaire"]);
const DEVISES = new Set(["HTG", "USD"]);

// Point d'injection réservé aux tests (simuler une panne avant validation).
const _hooksTest = { avantCommit: null };

function maintenant() {
  return new Date().toISOString();
}

function exigerRole(utilisateur, roles, action) {
  if (!utilisateur || !utilisateur.id || !roles.has(utilisateur.role)) {
    throw new ErreurMetier("PERMISSION_REFUSEE", `Rôle non autorisé pour : ${action}`);
  }
}

function exigerConfig(config, cles) {
  for (const cle of cles) {
    if (config[cle] === undefined || config[cle] === "") {
      throw new ErreurMetier("CONFIG_MANQUANTE", `Paramètre manquant : ${cle}`);
    }
  }
}

function lireStock(db, magasinId, produit) {
  const ligne = db
    .prepare("SELECT quantite_milli, cout_moyen_centimes FROM stock WHERE magasin_id = ? AND produit_id = ?")
    .get(magasinId, produit.id);
  if (ligne) return { quantite: ligne.quantite_milli, coutMoyen: ligne.cout_moyen_centimes, existe: true };
  return { quantite: 0, coutMoyen: produit.cout_achat_centimes, existe: false };
}

function ecrireStock(db, magasinId, produitId, quantite, coutMoyen) {
  db.prepare(
    `INSERT INTO stock (magasin_id, produit_id, quantite_milli, cout_moyen_centimes) VALUES (?, ?, ?, ?)
     ON CONFLICT(magasin_id, produit_id) DO UPDATE SET quantite_milli = excluded.quantite_milli,
       cout_moyen_centimes = excluded.cout_moyen_centimes`
  ).run(magasinId, produitId, quantite, coutMoyen);
}

function ajouterMouvement(db, m) {
  const id = m.id || randomUUID();
  db.prepare(
    `INSERT INTO mouvements_stock (id, magasin_id, produit_id, type, quantite_milli, cout_unitaire_centimes,
       stock_apres_milli, operation_id, motif, utilisateur_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).run(id, m.magasinId, m.produitId, m.type, m.quantite, m.cout, m.stockApres, m.operationId ?? null,
        m.motif ?? null, m.utilisateurId, m.creeLe);
  return id;
}

function ajouterOutbox(db, type, entiteId, payload, creeLe) {
  db.prepare("INSERT INTO sync_outbox (id, type, entite_id, payload, cree_le) VALUES (?,?,?,?,?)")
    .run(randomUUID(), type, entiteId, JSON.stringify(payload), creeLe);
}

function prochainNumero(db, config) {
  const nom = `recu:${config.caisse_id}`;
  db.prepare("INSERT INTO compteurs (nom, prochain) VALUES (?, 1) ON CONFLICT(nom) DO NOTHING").run(nom);
  const { prochain } = db.prepare("SELECT prochain FROM compteurs WHERE nom = ?").get(nom);
  db.prepare("UPDATE compteurs SET prochain = prochain + 1 WHERE nom = ?").run(nom);
  return `${config.magasin_code}-${config.caisse_code}-${String(prochain).padStart(6, "0")}`;
}

// ---------------------------------------------------------------------------
// Produits (minimal, pour l'initialisation et les tests)
// ---------------------------------------------------------------------------
function creerProduit(db, utilisateur, p) {
  exigerRole(utilisateur, ROLES_STOCK, "créer un produit");
  const id = p.id || randomUUID();
  db.prepare(
    `INSERT INTO produits (id, reference, nom, unite, prix_vente_centimes, cout_achat_centimes, seuil_alerte_milli, modifie_le)
     VALUES (?,?,?,?,?,?,?,?)`
  ).run(id, p.reference, p.nom, p.unite || "u", entier(p.prixVenteCentimes, "prixVenteCentimes"),
        entier(p.coutAchatCentimes ?? 0, "coutAchatCentimes"), entier(p.seuilAlerteMilli ?? 0, "seuilAlerteMilli"),
        maintenant());
  // Le serveur doit connaître le produit (catalogue commun à toutes les caisses).
  ajouterOutbox(db, "PRODUIT", id, { ...db.prepare("SELECT * FROM produits WHERE id = ?").get(id) }, maintenant());
  return id;
}

// ---------------------------------------------------------------------------
// Entrée de stock (achat / réception) — met à jour le coût moyen pondéré
// ---------------------------------------------------------------------------
function entreeStock(db, utilisateur, { produitId, quantiteMilli, coutUnitaireCentimes, motif }) {
  exigerRole(utilisateur, ROLES_STOCK, "entrée de stock");
  entier(quantiteMilli, "quantiteMilli", { min: 1 });
  entier(coutUnitaireCentimes, "coutUnitaireCentimes");
  const config = lireConfig(db);
  exigerConfig(config, ["magasin_id"]);

  return transaction(db, () => {
    const produit = db.prepare("SELECT * FROM produits WHERE id = ?").get(produitId);
    if (!produit) throw new ErreurMetier("PRODUIT_INCONNU", `Produit inconnu : ${produitId}`);
    const s = lireStock(db, config.magasin_id, produit);
    const nouvelleQte = s.quantite + quantiteMilli;
    const nouveauCout = M.coutMoyenApresEntree(s.quantite, s.coutMoyen, quantiteMilli, coutUnitaireCentimes);
    const creeLe = maintenant();
    ecrireStock(db, config.magasin_id, produit.id, nouvelleQte, nouveauCout);
    const mouvementId = ajouterMouvement(db, {
      magasinId: config.magasin_id, produitId: produit.id, type: "ENTREE", quantite: quantiteMilli,
      cout: coutUnitaireCentimes, stockApres: nouvelleQte, motif: motif || "Entrée de stock",
      utilisateurId: utilisateur.id, creeLe,
    });
    const mouvement = db.prepare("SELECT * FROM mouvements_stock WHERE id = ?").get(mouvementId);
    ajouterOutbox(db, "MOUVEMENT_STOCK", mouvementId, { ...mouvement }, creeLe);
    return { mouvementId, quantiteMilli: nouvelleQte, coutMoyenCentimes: nouveauCout };
  });
}

// ---------------------------------------------------------------------------
// Enregistrer une vente
//
// demande = {
//   id: UUID généré par l'interface AVANT validation (sert à éviter les doublons),
//   clientId?: obligatoire si la vente n'est pas payée entièrement (crédit),
//   remiseCentimes?: remise globale,
//   lignes: [{ produitId, quantiteMilli, remiseCentimes? }],
//   paiements: [{ mode, devise: 'HTG'|'USD', montantCentimes }]
// }
// Retour : { vente, alertes, dejaEnregistree }
// ---------------------------------------------------------------------------
function enregistrerVente(db, utilisateur, demande) {
  exigerRole(utilisateur, ROLES_VENTE, "vendre");
  const config = lireConfig(db);
  exigerConfig(config, ["entreprise_id", "magasin_id", "magasin_code", "caisse_id", "caisse_code", "taxe_bp"]);

  if (!demande || typeof demande.id !== "string" || demande.id.length < 8) {
    throw new ErreurMetier("ID_MANQUANT", "La vente doit avoir un identifiant unique généré avant validation.");
  }

  // Idempotence : une vente déjà enregistrée n'est jamais recréée.
  const existante = db.prepare("SELECT * FROM ventes WHERE id = ?").get(demande.id);
  if (existante) return { vente: lireVente(db, demande.id), alertes: [], dejaEnregistree: true };

  const lignesDemandees = Array.isArray(demande.lignes) ? demande.lignes : [];
  if (lignesDemandees.length === 0) throw new ErreurMetier("VENTE_VIDE", "La vente ne contient aucun article.");
  const paiementsDemandes = Array.isArray(demande.paiements) ? demande.paiements : [];
  const remiseVente = entier(demande.remiseCentimes ?? 0, "remiseCentimes");
  // Le caissier peut retirer la taxe sur une vente (décision validée) ; le taux vient toujours de la configuration.
  const tauxTaxe = demande.taxeAppliquee === false ? 0 : entier(Number(config.taxe_bp), "taxe_bp");

  return transaction(db, () => {
    const creeLe = maintenant();
    const alertes = [];

    // 1. Lignes : prix et coût lus en base et figés sur la vente.
    const lignes = lignesDemandees.map((l, i) => {
      const produit = db.prepare("SELECT * FROM produits WHERE id = ?").get(l.produitId);
      if (!produit || !produit.actif) throw new ErreurMetier("PRODUIT_INCONNU", `Produit inconnu ou inactif : ${l.produitId}`);
      const qte = entier(l.quantiteMilli, `lignes[${i}].quantiteMilli`, { min: 1 });
      const brut = M.montantLigne(produit.prix_vente_centimes, qte);
      const remise = entier(l.remiseCentimes ?? 0, `lignes[${i}].remiseCentimes`);
      if (remise > brut) throw new ErreurMetier("REMISE_INVALIDE", `Remise supérieure au montant de la ligne ${i + 1}.`);
      const s = lireStock(db, config.magasin_id, produit);
      return {
        id: randomUUID(), position: i + 1, produit, quantite: qte,
        prix: produit.prix_vente_centimes, remise, total: brut - remise,
        coutUnitaire: s.coutMoyen, coutTotal: M.montantLigne(s.coutMoyen, qte),
      };
    });

    // 2. Totaux.
    const sousTotal = lignes.reduce((t, l) => t + l.total, 0);
    if (remiseVente > sousTotal) throw new ErreurMetier("REMISE_INVALIDE", "Remise supérieure au sous-total.");
    const base = sousTotal - remiseVente;
    const montantTaxe = M.taxe(base, tauxTaxe);
    const total = base + montantTaxe;
    const coutTotal = lignes.reduce((t, l) => t + l.coutTotal, 0);
    // L'interface envoie le total qu'elle a affiché : en cas d'écart, rien n'est enregistré.
    if (demande.totalAttenduCentimes !== undefined && demande.totalAttenduCentimes !== total) {
      throw new ErreurMetier("ECART_TOTAL",
        `Le total affiché (${(demande.totalAttenduCentimes / 100).toFixed(2)}) ne correspond pas au total calculé (${(total / 100).toFixed(2)}). Vente non enregistrée.`);
    }

    // 3. Paiements (convertis en HTG au taux du jour, copié sur le paiement).
    const paiements = paiementsDemandes.map((p, i) => {
      const devise = String(p.devise || "HTG").toUpperCase();
      if (!DEVISES.has(devise)) throw new ErreurMetier("DEVISE_INVALIDE", `Devise non acceptée : ${p.devise}`);
      const montant = entier(p.montantCentimes, `paiements[${i}].montantCentimes`, { min: 1 });
      let taux = 100;
      if (devise === "USD") {
        taux = Number(config.taux_usd_htg_centimes);
        if (!Number.isSafeInteger(taux) || taux <= 0) {
          throw new ErreurMetier("TAUX_MANQUANT", "Le taux USD/HTG n'est pas configuré.");
        }
      }
      if (!p.mode) throw new ErreurMetier("MODE_PAIEMENT_MANQUANT", `Mode de paiement manquant (paiement ${i + 1}).`);
      return { id: randomUUID(), mode: String(p.mode), devise, montant, taux, montantHtg: M.versHtg(montant, taux) };
    });
    const recu = paiements.reduce((t, p) => t + p.montantHtg, 0);
    const monnaieRendue = Math.max(recu - total, 0);
    const paye = recu - monnaieRendue;
    const resteDu = total - paye;
    const statutPaiement = resteDu === 0 ? "PAYEE" : paye > 0 ? "PARTIELLE" : "CREDIT";
    // Client : créé ou retrouvé dans la même transaction que la vente.
    let clientId = null;
    if (demande.client) {
      clientId = clients.trouverOuCreerClient(db, demande.client, ajouterOutbox).id;
    } else if (demande.clientId) {
      if (!clients.lireClient(db, demande.clientId)) {
        throw new ErreurMetier("CLIENT_INCONNU", "Client introuvable.");
      }
      clientId = demande.clientId;
    }
    if (resteDu > 0 && !clientId) {
      throw new ErreurMetier("CLIENT_REQUIS", "Un client est obligatoire pour une vente à crédit ou partiellement payée.");
    }

    // 4. Écritures.
    const numero = prochainNumero(db, config);
    db.prepare(
      `INSERT INTO ventes (id, numero, entreprise_id, magasin_id, caisse_id, vendeur_id, client_id, devise,
         sous_total_centimes, remise_centimes, taxe_taux_bp, taxe_centimes, total_centimes, cout_total_centimes,
         paye_centimes, monnaie_rendue_centimes, reste_du_centimes, statut, statut_paiement, cree_le)
       VALUES (?,?,?,?,?,?,?,'HTG',?,?,?,?,?,?,?,?,?,'VALIDEE',?,?)`
    ).run(demande.id, numero, config.entreprise_id, config.magasin_id, config.caisse_id, utilisateur.id,
          clientId, sousTotal, remiseVente, tauxTaxe, montantTaxe, total, coutTotal,
          paye, monnaieRendue, resteDu, statutPaiement, creeLe);

    const insLigne = db.prepare(
      `INSERT INTO lignes_vente (id, vente_id, position, produit_id, reference, nom, unite, quantite_milli,
         prix_unitaire_centimes, remise_centimes, total_centimes, cout_unitaire_centimes, cout_total_centimes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
    );
    for (const l of lignes) {
      insLigne.run(l.id, demande.id, l.position, l.produit.id, l.produit.reference, l.produit.nom, l.produit.unite,
                   l.quantite, l.prix, l.remise, l.total, l.coutUnitaire, l.coutTotal);
      // Relecture : deux lignes du même produit se cumulent correctement.
      const s = lireStock(db, config.magasin_id, l.produit);
      const apres = s.quantite - l.quantite;
      ecrireStock(db, config.magasin_id, l.produit.id, apres, s.coutMoyen);
      ajouterMouvement(db, {
        magasinId: config.magasin_id, produitId: l.produit.id, type: "VENTE", quantite: -l.quantite,
        cout: l.coutUnitaire, stockApres: apres, operationId: demande.id, motif: `Vente ${numero}`,
        utilisateurId: utilisateur.id, creeLe,
      });
      if (apres < 0) {
        alertes.push({ type: "STOCK_NEGATIF", produitId: l.produit.id, nom: l.produit.nom, quantiteMilli: apres });
      } else if (apres <= l.produit.seuil_alerte_milli) {
        alertes.push({ type: "STOCK_FAIBLE", produitId: l.produit.id, nom: l.produit.nom, quantiteMilli: apres });
      }
    }

    const insPaiement = db.prepare(
      `INSERT INTO paiements (id, vente_id, mode, devise, montant_devise_centimes, taux_htg_centimes,
         montant_htg_centimes, utilisateur_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?)`
    );
    for (const p of paiements) {
      insPaiement.run(p.id, demande.id, p.mode, p.devise, p.montant, p.taux, p.montantHtg, utilisateur.id, creeLe);
    }

    const vente = lireVente(db, demande.id);
    ajouterOutbox(db, "VENTE", demande.id, vente, creeLe);

    if (_hooksTest.avantCommit) _hooksTest.avantCommit();
    return { vente, alertes, dejaEnregistree: false };
  });
}

// ---------------------------------------------------------------------------
// Paiement d'une partie (ou du reste) d'une vente à crédit.
// demande = { id: UUID du paiement (anti-doublon), venteId, mode, devise, montantCentimes }
// Le paiement ne peut pas dépasser le reste dû ; le reste reste en crédit.
// ---------------------------------------------------------------------------
function enregistrerPaiementCredit(db, utilisateur, demande) {
  exigerRole(utilisateur, ROLES_VENTE, "encaisser un paiement");
  const config = lireConfig(db);
  if (!demande || typeof demande.id !== "string" || demande.id.length < 8) {
    throw new ErreurMetier("ID_MANQUANT", "Le paiement doit avoir un identifiant unique.");
  }
  const existant = db.prepare("SELECT vente_id FROM paiements WHERE id = ?").get(demande.id);
  if (existant) return { vente: lireVente(db, existant.vente_id), dejaEnregistre: true };

  const devise = String(demande.devise || "HTG").toUpperCase();
  if (!DEVISES.has(devise)) throw new ErreurMetier("DEVISE_INVALIDE", `Devise non acceptée : ${demande.devise}`);
  const montant = entier(demande.montantCentimes, "montantCentimes", { min: 1 });
  let taux = 100;
  if (devise === "USD") {
    taux = Number(config.taux_usd_htg_centimes);
    if (!Number.isSafeInteger(taux) || taux <= 0) throw new ErreurMetier("TAUX_MANQUANT", "Le taux USD/HTG n'est pas configuré.");
  }
  const montantHtg = M.versHtg(montant, taux);

  return transaction(db, () => {
    const vente = db.prepare("SELECT * FROM ventes WHERE id = ?").get(demande.venteId);
    if (!vente) throw new ErreurMetier("VENTE_INCONNUE", "Vente introuvable.");
    if (vente.statut !== "VALIDEE") throw new ErreurMetier("VENTE_ANNULEE", "Cette vente est annulée.");
    if (vente.reste_du_centimes <= 0) throw new ErreurMetier("DEJA_PAYEE", "Cette vente est déjà entièrement payée.");
    if (montantHtg > vente.reste_du_centimes) {
      throw new ErreurMetier("PAIEMENT_TROP_ELEVE",
        `Le paiement (${(montantHtg / 100).toFixed(2)} HTG) dépasse le reste dû (${(vente.reste_du_centimes / 100).toFixed(2)} HTG).`);
    }
    const creeLe = maintenant();
    db.prepare(
      `INSERT INTO paiements (id, vente_id, mode, devise, montant_devise_centimes, taux_htg_centimes,
         montant_htg_centimes, utilisateur_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?)`
    ).run(demande.id, vente.id, String(demande.mode || "CASH"), devise, montant, taux, montantHtg, utilisateur.id, creeLe);
    const reste = vente.reste_du_centimes - montantHtg;
    db.prepare("UPDATE ventes SET paye_centimes = paye_centimes + ?, reste_du_centimes = ?, statut_paiement = ? WHERE id = ?")
      .run(montantHtg, reste, reste === 0 ? "PAYEE" : "PARTIELLE", vente.id);
    const paiement = { ...db.prepare("SELECT * FROM paiements WHERE id = ?").get(demande.id) };
    ajouterOutbox(db, "PAIEMENT_CREDIT", demande.id, paiement, creeLe);
    return { vente: lireVente(db, vente.id), dejaEnregistre: false };
  });
}

// ---------------------------------------------------------------------------
// Annuler une vente (administrateur seulement, motif obligatoire).
// La vente n'est jamais effacée : elle passe à ANNULEE avec date, auteur et motif.
// Chaque article revient en stock (mouvement RETOUR au coût figé sur la vente).
// Refusé pour une vente à crédit qui a déjà reçu de l'argent (même règle que l'ancienne version).
// ---------------------------------------------------------------------------
function annulerVente(db, utilisateur, { venteId, motif } = {}) {
  exigerRole(utilisateur, new Set(["administrateur"]), "annuler une vente");
  const motifPropre = String(motif ?? "").trim();
  if (!motifPropre) throw new ErreurMetier("MOTIF_REQUIS", "Le motif de l'annulation est obligatoire.");
  const config = lireConfig(db);

  return transaction(db, () => {
    const vente = db.prepare("SELECT * FROM ventes WHERE id = ?").get(venteId);
    if (!vente) throw new ErreurMetier("VENTE_INCONNUE", "Vente introuvable.");
    if (vente.statut === "ANNULEE") throw new ErreurMetier("DEJA_ANNULEE", "Cette vente est déjà annulée.");
    if (db.prepare("SELECT 1 FROM retours WHERE vente_id = ?").get(vente.id)) {
      throw new ErreurMetier("VENTE_AVEC_RETOUR", "Cette vente a déjà un retour : elle ne peut plus être annulée.");
    }
    const paiements = db.prepare("SELECT COUNT(*) AS n FROM paiements WHERE vente_id = ?").get(vente.id).n;
    if (vente.client_id && paiements > 0) {
      throw new ErreurMetier("CREDIT_AVEC_VERSEMENTS",
        "Cette vente à crédit a déjà reçu de l'argent : elle ne peut pas être annulée (faire un retour).");
    }
    const creeLe = maintenant();
    const magasinId = vente.magasin_id || config.magasin_id;
    const lignes = db.prepare("SELECT * FROM lignes_vente WHERE vente_id = ? ORDER BY position").all(vente.id);
    for (const l of lignes) {
      const produit = db.prepare("SELECT * FROM produits WHERE id = ?").get(l.produit_id);
      const st = lireStock(db, magasinId, produit);
      const nouvelleQte = st.quantite + l.quantite_milli;
      const nouveauCout = M.coutMoyenApresEntree(Math.max(st.quantite, 0), st.coutMoyen, l.quantite_milli, l.cout_unitaire_centimes);
      ecrireStock(db, magasinId, produit.id, nouvelleQte, nouveauCout);
      const mouvementId = ajouterMouvement(db, {
        magasinId, produitId: produit.id, type: "RETOUR", quantite: l.quantite_milli, cout: l.cout_unitaire_centimes,
        stockApres: nouvelleQte, operationId: vente.id, motif: `Annulation ${vente.numero} : ${motifPropre}`,
        utilisateurId: utilisateur.id, creeLe,
      });
      ajouterOutbox(db, "MOUVEMENT_STOCK", mouvementId,
        { ...db.prepare("SELECT * FROM mouvements_stock WHERE id = ?").get(mouvementId) }, creeLe);
    }
    db.prepare("UPDATE ventes SET statut = 'ANNULEE', annulee_le = ?, annulee_par = ?, motif_annulation = ? WHERE id = ?")
      .run(creeLe, utilisateur.id, motifPropre, vente.id);
    ajouterOutbox(db, "ANNULATION_VENTE", vente.id, { venteId: vente.id, motif: motifPropre, par: utilisateur.id, le: creeLe }, creeLe);
    db.prepare("INSERT INTO journal_audit (id, action, utilisateur_id, details, cree_le) VALUES (?,?,?,?,?)")
      .run(randomUUID(), "VENTE_ANNULEE", utilisateur.id, JSON.stringify({ venteId: vente.id, numero: vente.numero, motif: motifPropre }), creeLe);
    return { vente: lireVente(db, vente.id) };
  });
}

// ---------------------------------------------------------------------------
// Retours (partiels ou complets)
// demande = { id: UUID du retour (anti-doublon), venteId, motif,
//             lignes: [{ ligneVenteId, quantiteMilli }], rembourseCentimes? }
// - valeur rendue = part du total payé de la vente (remise et taxe comprises) ;
// - elle diminue d'abord la dette du client (vente à crédit), le reste peut être remboursé ;
// - rembourseCentimes absent = remboursement total ; plus petit = politique de l'entreprise.
// ---------------------------------------------------------------------------
const ROLES_RETOUR = new Set(["administrateur", "gestionnaire"]);

function calculerRetour(db, demande) {
  const vente = db.prepare("SELECT * FROM ventes WHERE id = ?").get(demande?.venteId);
  if (!vente) throw new ErreurMetier("VENTE_INCONNUE", "Vente introuvable.");
  if (vente.statut !== "VALIDEE") throw new ErreurMetier("VENTE_ANNULEE", "Cette vente est annulée.");
  const demandees = Array.isArray(demande.lignes) ? demande.lignes.filter((l) => Number(l?.quantiteMilli) > 0) : [];
  if (demandees.length === 0) throw new ErreurMetier("RETOUR_VIDE", "Aucun article à retourner.");
  const sousTotal = vente.sous_total_centimes;
  const vus = new Set();
  const lignes = demandees.map((d, i) => {
    const l = db.prepare("SELECT * FROM lignes_vente WHERE id = ? AND vente_id = ?").get(d.ligneVenteId, vente.id);
    if (!l) throw new ErreurMetier("LIGNE_INCONNUE", `Article ${i + 1} introuvable dans cette vente.`);
    if (vus.has(l.id)) throw new ErreurMetier("LIGNE_EN_DOUBLE", `Article en double : ${l.nom}.`);
    vus.add(l.id);
    const qte = entier(d.quantiteMilli, `lignes[${i}].quantiteMilli`, { min: 1 });
    const dejaRendu = db.prepare("SELECT COALESCE(SUM(quantite_milli),0) AS q FROM lignes_retour WHERE ligne_vente_id = ?").get(l.id).q;
    if (qte > l.quantite_milli - dejaRendu) {
      throw new ErreurMetier("QUANTITE_RETOUR_TROP_ELEVEE",
        `${l.nom} : ${(l.quantite_milli - dejaRendu) / 1000} au plus peut être rendu.`);
    }
    // Part de la ligne, puis part du total de la vente (remise et taxe réparties au prorata).
    const partLigne = M.divArrondi(l.total_centimes * qte, l.quantite_milli);
    const valeur = sousTotal > 0 ? M.divArrondi(vente.total_centimes * partLigne, sousTotal) : 0;
    return { ligne: l, quantite: qte, valeur, cout: M.montantLigne(l.cout_unitaire_centimes, qte) };
  });
  // Dernier retour qui rend tout : il prend exactement ce qui reste (pas de centime perdu dans les arrondis).
  const restantApres = db.prepare(
    `SELECT COALESCE(SUM(l.quantite_milli - COALESCE((SELECT SUM(r.quantite_milli) FROM lignes_retour r WHERE r.ligne_vente_id = l.id), 0)), 0) AS q
     FROM lignes_vente l WHERE l.vente_id = ?`
  ).get(vente.id).q - lignes.reduce((t, l) => t + l.quantite, 0);
  if (restantApres === 0) {
    const dejaRendu = db.prepare("SELECT COALESCE(SUM(valeur_centimes),0) AS v FROM retours WHERE vente_id = ?").get(vente.id).v;
    const ecart = vente.total_centimes - dejaRendu - lignes.reduce((t, l) => t + l.valeur, 0);
    lignes[lignes.length - 1].valeur += ecart;
  }
  const valeur = lignes.reduce((t, l) => t + l.valeur, 0);
  const reductionCredit = Math.min(valeur, vente.reste_du_centimes);
  const remboursableMax = Math.min(valeur - reductionCredit, vente.paye_centimes - dejaRembourse(db, vente.id));
  return { vente, lignes, valeur, reductionCredit, remboursableMax: Math.max(remboursableMax, 0) };
}

function dejaRembourse(db, venteId) {
  return db.prepare("SELECT COALESCE(SUM(rembourse_centimes),0) AS r FROM retours WHERE vente_id = ?").get(venteId).r;
}

// Aperçu sans rien écrire (pour l'écran).
function apercuRetour(db, utilisateur, demande) {
  exigerRole(utilisateur, ROLES_RETOUR, "faire un retour");
  const c = calculerRetour(db, demande || {});
  return {
    valeurCentimes: c.valeur, reductionCreditCentimes: c.reductionCredit, remboursableMaxCentimes: c.remboursableMax,
    lignes: c.lignes.map((l) => ({ ligneVenteId: l.ligne.id, nom: l.ligne.nom, quantiteMilli: l.quantite, valeurCentimes: l.valeur })),
  };
}

function enregistrerRetour(db, utilisateur, demande) {
  exigerRole(utilisateur, ROLES_RETOUR, "faire un retour");
  if (!demande || typeof demande.id !== "string" || demande.id.length < 8) {
    throw new ErreurMetier("ID_MANQUANT", "Le retour doit avoir un identifiant unique.");
  }
  const motif = String(demande.motif ?? "").trim();
  if (!motif) throw new ErreurMetier("MOTIF_REQUIS", "Le motif du retour est obligatoire.");
  const existant = db.prepare("SELECT vente_id FROM retours WHERE id = ?").get(demande.id);
  if (existant) return { vente: lireVente(db, existant.vente_id), retourId: demande.id, dejaEnregistre: true };

  return transaction(db, () => {
    const c = calculerRetour(db, demande);
    const rembourse = demande.rembourseCentimes === undefined || demande.rembourseCentimes === null
      ? c.remboursableMax
      : entier(demande.rembourseCentimes, "rembourseCentimes");
    if (rembourse > c.remboursableMax) {
      throw new ErreurMetier("REMBOURSEMENT_TROP_ELEVE",
        `Remboursement maximum : ${(c.remboursableMax / 100).toFixed(2)} HTG.`);
    }
    const v = c.vente;
    const creeLe = maintenant();
    const coutTotal = c.lignes.reduce((t, l) => t + l.cout, 0);
    const taxe = v.total_centimes > 0 ? M.divArrondi(v.taxe_centimes * (c.reductionCredit + rembourse), v.total_centimes) : 0;
    db.prepare(
      `INSERT INTO retours (id, vente_id, valeur_centimes, reduction_credit_centimes, rembourse_centimes, taxe_centimes,
         cout_centimes, motif, utilisateur_id, cree_le) VALUES (?,?,?,?,?,?,?,?,?,?)`
    ).run(demande.id, v.id, c.valeur, c.reductionCredit, rembourse, taxe, coutTotal, motif, utilisateur.id, creeLe);

    for (const l of c.lignes) {
      db.prepare(
        `INSERT INTO lignes_retour (id, retour_id, ligne_vente_id, produit_id, quantite_milli, valeur_centimes, cout_centimes)
         VALUES (?,?,?,?,?,?,?)`
      ).run(randomUUID(), demande.id, l.ligne.id, l.ligne.produit_id, l.quantite, l.valeur, l.cout);
      const produit = db.prepare("SELECT * FROM produits WHERE id = ?").get(l.ligne.produit_id);
      const st = lireStock(db, v.magasin_id, produit);
      const nouvelleQte = st.quantite + l.quantite;
      const nouveauCout = M.coutMoyenApresEntree(Math.max(st.quantite, 0), st.coutMoyen, l.quantite, l.ligne.cout_unitaire_centimes);
      ecrireStock(db, v.magasin_id, produit.id, nouvelleQte, nouveauCout);
      const mouvementId = ajouterMouvement(db, {
        magasinId: v.magasin_id, produitId: produit.id, type: "RETOUR", quantite: l.quantite,
        cout: l.ligne.cout_unitaire_centimes, stockApres: nouvelleQte, operationId: demande.id,
        motif: `Retour ${v.numero} : ${motif}`, utilisateurId: utilisateur.id, creeLe,
      });
      ajouterOutbox(db, "MOUVEMENT_STOCK", mouvementId,
        { ...db.prepare("SELECT * FROM mouvements_stock WHERE id = ?").get(mouvementId) }, creeLe);
    }
    if (c.reductionCredit > 0) {
      const reste = v.reste_du_centimes - c.reductionCredit;
      db.prepare("UPDATE ventes SET reste_du_centimes = ?, statut_paiement = ? WHERE id = ?")
        .run(reste, reste === 0 ? "PAYEE" : v.paye_centimes > 0 ? "PARTIELLE" : "CREDIT", v.id);
    }
    ajouterOutbox(db, "RETOUR", demande.id, {
      ...db.prepare("SELECT * FROM retours WHERE id = ?").get(demande.id),
      lignes: db.prepare("SELECT * FROM lignes_retour WHERE retour_id = ?").all(demande.id).map((x) => ({ ...x })),
    }, creeLe);
    db.prepare("INSERT INTO journal_audit (id, action, utilisateur_id, details, cree_le) VALUES (?,?,?,?,?)")
      .run(randomUUID(), "RETOUR", utilisateur.id, JSON.stringify({ retourId: demande.id, venteId: v.id, valeur: c.valeur,
        reductionCredit: c.reductionCredit, rembourse }), creeLe);
    return {
      vente: lireVente(db, v.id), retourId: demande.id, valeurCentimes: c.valeur,
      reductionCreditCentimes: c.reductionCredit, rembourseCentimes: rembourse,
      lignes: c.lignes.map((l) => ({ produitId: l.ligne.produit_id, quantiteMilli: l.quantite })),
    };
  });
}

// Total restant dû par un client, toutes ventes confondues.
function soldeClient(db, clientId) {
  const r = db.prepare(
    `SELECT COUNT(*) AS ventes, COALESCE(SUM(reste_du_centimes), 0) AS reste
     FROM ventes WHERE client_id = ? AND statut = 'VALIDEE' AND reste_du_centimes > 0`
  ).get(clientId);
  return { ventesAvecReste: r.ventes, resteDuCentimes: r.reste };
}

function lireVente(db, id) {
  const vente = db.prepare("SELECT * FROM ventes WHERE id = ?").get(id);
  if (!vente) return null;
  return {
    ...vente,
    lignes: db.prepare(
      `SELECT l.*, COALESCE((SELECT SUM(r.quantite_milli) FROM lignes_retour r WHERE r.ligne_vente_id = l.id), 0) AS quantite_rendue_milli
       FROM lignes_vente l WHERE l.vente_id = ? ORDER BY l.position`
    ).all(id).map((x) => ({ ...x })),
    retours: db.prepare("SELECT * FROM retours WHERE vente_id = ? ORDER BY cree_le").all(id).map((x) => ({ ...x })),
    paiements: db.prepare("SELECT * FROM paiements WHERE vente_id = ? ORDER BY cree_le, id").all(id).map((x) => ({ ...x })),
    mouvements: db.prepare("SELECT * FROM mouvements_stock WHERE operation_id = ? ORDER BY cree_le, id").all(id).map((x) => ({ ...x })),
  };
}

// Stock recalculé depuis le journal des mouvements (contrôle de cohérence).
function stockDepuisMouvements(db, magasinId, produitId) {
  return db.prepare(
    "SELECT COALESCE(SUM(quantite_milli), 0) AS q FROM mouvements_stock WHERE magasin_id = ? AND produit_id = ?"
  ).get(magasinId, produitId).q;
}

module.exports = {
  creerProduit, entreeStock, enregistrerVente, lireVente, stockDepuisMouvements, _hooksTest,
  enregistrerPaiementCredit, soldeClient, annulerVente, apercuRetour, enregistrerRetour,
  // utilitaires internes partagés avec produitsService
  exigerRole, lireStock, ecrireStock, ajouterMouvement, ajouterOutbox, ROLES_STOCK,
};
