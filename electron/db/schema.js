"use strict";
// Migrations du stockage local (SQLite). Ne jamais modifier une migration
// déjà livrée : ajouter une nouvelle entrée à la fin du tableau.
// La version courante est stockée dans PRAGMA user_version.
//
// Conventions :
//  - montants en centimes entiers (devise de comptabilité : HTG)
//  - quantités en millièmes entiers (1 unité = 1000)
//  - taux de taxe en points de base (10 % = 1000)
//  - identifiants : UUID texte générés par l'appareil

const MIGRATIONS = [
  // v1
  `
  CREATE TABLE config (
    cle    TEXT PRIMARY KEY,
    valeur TEXT NOT NULL
  );

  CREATE TABLE produits (
    id                  TEXT PRIMARY KEY,
    reference           TEXT NOT NULL UNIQUE,
    nom                 TEXT NOT NULL,
    unite               TEXT NOT NULL DEFAULT 'u',
    prix_vente_centimes INTEGER NOT NULL CHECK (prix_vente_centimes >= 0),
    cout_achat_centimes INTEGER NOT NULL DEFAULT 0 CHECK (cout_achat_centimes >= 0),
    seuil_alerte_milli  INTEGER NOT NULL DEFAULT 0,
    actif               INTEGER NOT NULL DEFAULT 1,
    version             INTEGER NOT NULL DEFAULT 1,
    modifie_le          TEXT NOT NULL
  );

  -- Stock courant par magasin : cache recalculable depuis mouvements_stock.
  CREATE TABLE stock (
    magasin_id          TEXT NOT NULL,
    produit_id          TEXT NOT NULL REFERENCES produits(id),
    quantite_milli      INTEGER NOT NULL DEFAULT 0,
    cout_moyen_centimes INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (magasin_id, produit_id)
  );

  -- Journal immuable : jamais de UPDATE ni DELETE.
  CREATE TABLE mouvements_stock (
    id                    TEXT PRIMARY KEY,
    magasin_id            TEXT NOT NULL,
    produit_id            TEXT NOT NULL REFERENCES produits(id),
    type                  TEXT NOT NULL CHECK (type IN ('ENTREE','VENTE','RETOUR','AJUSTEMENT','TRANSFERT_SORTIE','TRANSFERT_ENTREE')),
    quantite_milli        INTEGER NOT NULL,          -- signée : + entrée, - sortie
    cout_unitaire_centimes INTEGER NOT NULL,
    stock_apres_milli     INTEGER NOT NULL,
    operation_id          TEXT,                      -- vente, retour, bon d'entrée...
    motif                 TEXT,
    utilisateur_id        TEXT NOT NULL,
    cree_le               TEXT NOT NULL
  );
  CREATE INDEX idx_mvt_produit ON mouvements_stock(magasin_id, produit_id, cree_le);

  CREATE TABLE ventes (
    id                   TEXT PRIMARY KEY,
    numero               TEXT NOT NULL UNIQUE,
    entreprise_id        TEXT NOT NULL,
    magasin_id           TEXT NOT NULL,
    caisse_id            TEXT NOT NULL,
    vendeur_id           TEXT NOT NULL,
    client_id            TEXT,
    devise               TEXT NOT NULL DEFAULT 'HTG',
    sous_total_centimes  INTEGER NOT NULL,
    remise_centimes      INTEGER NOT NULL,
    taxe_taux_bp         INTEGER NOT NULL,
    taxe_centimes        INTEGER NOT NULL,
    total_centimes       INTEGER NOT NULL,
    cout_total_centimes  INTEGER NOT NULL,
    paye_centimes        INTEGER NOT NULL,
    monnaie_rendue_centimes INTEGER NOT NULL,
    reste_du_centimes    INTEGER NOT NULL,
    statut               TEXT NOT NULL CHECK (statut IN ('VALIDEE','ANNULEE')),
    statut_paiement      TEXT NOT NULL CHECK (statut_paiement IN ('PAYEE','PARTIELLE','CREDIT')),
    cree_le              TEXT NOT NULL
  );
  CREATE INDEX idx_ventes_date ON ventes(cree_le);
  CREATE INDEX idx_ventes_vendeur ON ventes(vendeur_id, cree_le);

  -- Copie figée des informations au moment de la vente.
  CREATE TABLE lignes_vente (
    id                     TEXT PRIMARY KEY,
    vente_id               TEXT NOT NULL REFERENCES ventes(id),
    position               INTEGER NOT NULL,
    produit_id             TEXT NOT NULL REFERENCES produits(id),
    reference              TEXT NOT NULL,
    nom                    TEXT NOT NULL,
    unite                  TEXT NOT NULL,
    quantite_milli         INTEGER NOT NULL CHECK (quantite_milli > 0),
    prix_unitaire_centimes INTEGER NOT NULL,
    remise_centimes        INTEGER NOT NULL,
    total_centimes         INTEGER NOT NULL,
    cout_unitaire_centimes INTEGER NOT NULL,
    cout_total_centimes    INTEGER NOT NULL
  );

  CREATE TABLE paiements (
    id                    TEXT PRIMARY KEY,
    vente_id              TEXT NOT NULL REFERENCES ventes(id),
    mode                  TEXT NOT NULL,
    devise                TEXT NOT NULL CHECK (devise IN ('HTG','USD')),
    montant_devise_centimes INTEGER NOT NULL CHECK (montant_devise_centimes > 0),
    taux_htg_centimes     INTEGER NOT NULL,          -- HTG (centimes) pour 1 unité de devise ; 100 pour HTG
    montant_htg_centimes  INTEGER NOT NULL,
    utilisateur_id        TEXT NOT NULL,
    cree_le               TEXT NOT NULL
  );

  CREATE TABLE compteurs (
    nom      TEXT PRIMARY KEY,
    prochain INTEGER NOT NULL
  );

  -- File d'envoi vers le serveur. Une ligne reste tant que le serveur
  -- n'a pas confirmé la réception (envoye_le NULL).
  CREATE TABLE sync_outbox (
    id          TEXT PRIMARY KEY,               -- = identifiant d'idempotence côté serveur
    type        TEXT NOT NULL,
    entite_id   TEXT NOT NULL,
    payload     TEXT NOT NULL,
    cree_le     TEXT NOT NULL,
    tentatives  INTEGER NOT NULL DEFAULT 0,
    derniere_erreur TEXT,
    envoye_le   TEXT
  );
  CREATE INDEX idx_outbox_attente ON sync_outbox(envoye_le, cree_le);
  `,

  // v2 : comptes (mots de passe hachés) et journal des opérations sensibles
  `
  CREATE TABLE comptes (
    id                 TEXT PRIMARY KEY,
    nom                TEXT NOT NULL,
    username           TEXT NOT NULL UNIQUE COLLATE NOCASE,
    mot_de_passe_hash  TEXT NOT NULL,
    role               TEXT NOT NULL CHECK (role IN ('administrateur','gestionnaire','caissier')),
    actif              INTEGER NOT NULL DEFAULT 1,
    doit_changer_mdp   INTEGER NOT NULL DEFAULT 0,
    cree_le            TEXT NOT NULL,
    modifie_le         TEXT NOT NULL
  );

  CREATE TABLE journal_audit (
    id             TEXT PRIMARY KEY,
    action         TEXT NOT NULL,
    utilisateur_id TEXT,
    details        TEXT,
    cree_le        TEXT NOT NULL
  );
  CREATE INDEX idx_audit_date ON journal_audit(cree_le);
  `,

  // v3 : clients (crédit). Téléphone gardé en chiffres seulement ; '' si inconnu.
  `
  CREATE TABLE clients (
    id         TEXT PRIMARY KEY,
    nom        TEXT NOT NULL,
    telephone  TEXT NOT NULL DEFAULT '',
    cree_le    TEXT NOT NULL,
    modifie_le TEXT NOT NULL
  );
  CREATE INDEX idx_clients_telephone ON clients(telephone);
  CREATE INDEX idx_ventes_client ON ventes(client_id, reste_du_centimes);
  `,

  // v4 : origine d'une vente. 'REPRISE' = crédit repris de l'ancienne version
  // (sans mouvement de stock : le stock repris était déjà diminué).
  `
  ALTER TABLE ventes ADD COLUMN origine TEXT NOT NULL DEFAULT 'CAISSE';
  `,

  // v5 : traçabilité des annulations (la vente reste dans l'historique).
  `
  ALTER TABLE ventes ADD COLUMN annulee_le TEXT;
  ALTER TABLE ventes ADD COLUMN annulee_par TEXT;
  ALTER TABLE ventes ADD COLUMN motif_annulation TEXT;
  `,

  // v6 : retours (partiels ou complets). Immuables : jamais de UPDATE ni DELETE.
  // valeur = part du total de la vente (remise et taxe comprises) correspondant aux articles rendus.
  // reduction_credit = part de la valeur qui diminue la dette du client ; rembourse = argent rendu.
  // L'écart (valeur - reduction_credit - rembourse) reste acquis à l'entreprise (politique de remboursement).
  `
  CREATE TABLE retours (
    id                      TEXT PRIMARY KEY,
    vente_id                TEXT NOT NULL REFERENCES ventes(id),
    valeur_centimes         INTEGER NOT NULL CHECK (valeur_centimes >= 0),
    reduction_credit_centimes INTEGER NOT NULL CHECK (reduction_credit_centimes >= 0),
    rembourse_centimes      INTEGER NOT NULL CHECK (rembourse_centimes >= 0),
    taxe_centimes           INTEGER NOT NULL,
    cout_centimes           INTEGER NOT NULL,
    motif                   TEXT NOT NULL,
    utilisateur_id          TEXT NOT NULL,
    cree_le                 TEXT NOT NULL
  );
  CREATE INDEX idx_retours_vente ON retours(vente_id);
  CREATE INDEX idx_retours_date ON retours(cree_le);

  CREATE TABLE lignes_retour (
    id              TEXT PRIMARY KEY,
    retour_id       TEXT NOT NULL REFERENCES retours(id),
    ligne_vente_id  TEXT NOT NULL REFERENCES lignes_vente(id),
    produit_id      TEXT NOT NULL REFERENCES produits(id),
    quantite_milli  INTEGER NOT NULL CHECK (quantite_milli > 0),
    valeur_centimes INTEGER NOT NULL,
    cout_centimes   INTEGER NOT NULL
  );
  CREATE INDEX idx_lignes_retour_ligne ON lignes_retour(ligne_vente_id);
  `,
];

module.exports = { MIGRATIONS };
