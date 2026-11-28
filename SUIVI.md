# SOFT-VANN (POS PME Haïti) — Fichier de suivi

Dernière mise à jour : 28/11/2026

## Projet existant
- Dossier : `C:\Users\Manda\Desktop\SoftinfoWebPratique_EXE` (pas de dépôt Git).
- Electron 44 + HTML/JS vanilla (modules ES) + Bootstrap. Écran d'entrée `index.html` → `Vente/`.
- Données : `localStorage` uniquement (clés `softvann_*`).
- Code métier : `Vente/Donnees/` (Storage.js, cart.js, transactions.js, StockMouvements.js, ComptesStorage.js, SyncManager.js, backup.js).
- Vues : `Vente/Views/` (Vann = caisse, Inventaire, tableauDeBord, Configuration, Sauvegarde, EtatCompte, Rapo…).
- Déjà présent : produits avec prix d'achat, panier, remise par type de client, taxe (10 %), crédit (kredi) et paiements, annulation (VOID), mouvements de stock, journal d'audit, sauvegarde, tableau de bord local, rôles admin/caissier.

## Écarts majeurs constatés (non corrigés)
1. Une vente = 5 écritures séparées (stock, mouvement, transaction, paiement, file de synchro) : non atomique.
2. `localStorage` : quota ~5–10 Mo, pas de transaction, fragile pour l'historique.
3. Montants en nombres flottants arrondis à 2 décimales (pas de représentation exacte).
4. Deux chemins de vente concurrents : `cart.js#enregistrerVente` et `transactions.js#creerTransaction` (+ copie `Vann_CREDIT_RESU_CORRIGE.js`).
5. Synchro inactive : `SyncManager.js` n'est importé nulle part ; URL `http://127.0.0.1:5000` en clair ; pas d'ID appareil/magasin/entreprise ; serveur Flask/PostgreSQL absent du dossier.
6. Mots de passe stockés en clair ; compte par défaut `admin/admin123`.
7. Permissions surtout côté menu (Navigation.js), une seule vérification métier (annulation).
8. Aucune notion d'entreprise / magasin / caisse.
9. Chart.js chargé depuis un CDN : graphiques indisponibles hors ligne.
10. Aucun test automatisé, aucun contrôle de version.

## Architecture proposée (à valider)
- Garder Electron et l'interface existante.
- Stockage local : SQLite dans le processus principal (transactions atomiques, fichier sauvegardable), accès via IPC.
- Ventes et mouvements de stock = opérations immuables avec UUID ; stock = somme des mouvements.
- Multi-caisses : un poste « principal » par magasin sert les autres caisses sur le réseau local ; chaque caisse garde un mode dégradé autonome.
- Serveur central + tableau de bord web ; synchro par lots, idempotente, HTTPS.

## Décisions validées (28/11/2026)
- Départ : 1 magasin, 2 caisses. L'architecture doit permettre plusieurs magasins par propriétaire.
- Stock négatif : autorisé, avec alerte.
- Devises : HTG et USD. L'admin fixe le taux (quotidien ou à volonté). Devise de comptabilité : HTG.
- Taxe : pourcentage configuré par l'admin, peut être 0.
- Crédit et paiements partiels : oui.
- Retours : le produit revient en stock ; remboursement total ou partiel selon la politique de l'entreprise.
- CMV : coût moyen pondéré (choix de Claude, délégué par l'utilisateur).
- Serveur : à créer en Python, mots de passe hachés.
- Dépôt GitHub privé : accepté, pas encore ajouté au projet.

## Conventions adoptées (mineures)
- Montants en centimes entiers (HTG). Taux de taxe en points de base (10 % = 1000).
- Quantités en millièmes entiers (1 unité = 1000) pour gérer kg/litres.
- Taxe ajoutée au sous-total après remise (comme le code actuel), arrondie une fois par vente.
- Taux USD stocké en centimes HTG pour 1 USD, copié sur chaque paiement.
- Stockage local : `node:sqlite` intégré à Electron (aucune dépendance ajoutée).

## Décisions en attente
- Taxe incluse dans le prix ou ajoutée ? (convention actuelle : ajoutée)

## État actuel (28/11/2026)
- Ajouté dans `electron/db/` (sur le PC de l'utilisateur) : schéma SQLite v1, `enregistrerVente` atomique et idempotente, `entreeStock` avec coût moyen pondéré, calculs en entiers, 15 tests (`npm test`).
- Pas encore branché sur l'interface : la caisse utilise toujours `localStorage`.
- Tests : 15/15 réussis dans le cloud (Node 22, Linux) et sur le PC Windows (Node 24.21). Pas encore exécutés dans Electron.
- Interprétation retenue : « Python pour ce projet » = serveur en Python ; la caisse reste en Electron/JS.

- Dépôt GitHub privé `Amanda-Forest/POS-bruDa` : premier commit poussé sur `main` le 28/11/2026.
- Le dossier du PC est un clone Git à jour de `main` (récupération OK ; envoi depuis le PC pas encore authentifié). Le dossier `Vente/css/icons/` (SVG Bootstrap non utilisés) est exclu.

## Problèmes connus
- Mots de passe locaux encore en clair (`ComptesStorage.js`) : à hacher lors du branchement des comptes sur SQLite.

## Prochaine étape
1. Exposer le module à l'interface (IPC sécurisé via preload) et faire utiliser `enregistrerVente` par la caisse (Vann.js), avec import des produits et du stock depuis `localStorage` (migration).
2. Retours et annulations avec traçabilité.
