# SOFT-VANN (POS PME Haïti) — Fichier de suivi

Dernière mise à jour : 28/11/2026

## Projet existant
- Dossier : sur le PC Windows de l utilisateur (clone Git de ce dépôt).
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
- Taxe : pourcentage configuré par l'admin, peut être 0. Calculée APRÈS la remise. Le caissier peut l'appliquer ou la retirer à chaque vente (28/11).
- Comptes créés uniquement par l'administrateur (plus d'inscription sur l'écran de connexion) (28/11).
- Crédit et paiements partiels : oui.
- Retours : le produit revient en stock ; remboursement total ou partiel selon la politique de l'entreprise.
- CMV : coût moyen pondéré (choix de Claude, délégué par l'utilisateur).
- Serveur : à créer en Python, mots de passe hachés.
- Dépôt GitHub privé : `Amanda-Forest/POS-bruDa`.

## Conventions adoptées (mineures)
- Montants en centimes entiers (HTG). Taux de taxe en points de base (10 % = 1000).
- Quantités en millièmes entiers (1 unité = 1000) pour gérer kg/litres.
- Taxe ajoutée au sous-total après remise, arrondie une fois par vente.
- Taux USD stocké en centimes HTG pour 1 USD, copié sur chaque paiement.
- Stockage local : `node:sqlite` intégré à Electron (aucune dépendance ajoutée).

## Décisions en attente
- Taxe incluse dans le prix ou ajoutée ? (convention actuelle : ajoutée)

## État actuel (28/11/2026)
- Interprétation retenue : « Python pour ce projet » = serveur en Python ; la caisse reste en Electron/JS.
- `main` : code d'origine + module `electron/db` (vente atomique SQLite). Le dossier du PC est un clone Git de `main` (pull OK, push depuis le PC pas encore authentifié). `Vente/css/icons/` exclu (SVG non utilisés).
- Branche `caisse-sqlite`, PR #1 (prête pour revue, non fusionnée) : connexion, caisse (comptant + crédit), inventaire et comptes passent par SQLite ; localStorage alimenté après, pour les écrans pas encore migrés. 32 tests OK ; scénario complet vérifié à l'écran dans Electron 44 (cloud). Pas encore testé sur le PC.
- Crédit (28/11) : acompte à la vente, puis paiements successifs sur le reste depuis l'écran Dèt, enregistrés dans SQLite (paiement trop élevé refusé, USD au taux du jour, anti-doublon). Le reste dû reste en crédit jusqu'à zéro. Les crédits faits avant la PR restent sur l'ancien chemin. 36 tests OK + vérifié dans Electron.
- Clients (28/11) : table `clients` dans SQLite (migration v3). Créé ou retrouvé dans la même opération que la vente à crédit ; reconnu par téléphone (chiffres seulement), sinon par nom. Reprise unique des clients de l'ancienne version, identifiants gardés. `listerClients` donne la dette par client. 38 tests OK + vérifié dans Electron.
- Anciennes ventes (28/11) : au premier démarrage, tout l'historique des ventes de l'ancienne version (comptant et crédit, hors VOID) est repris dans la base (origine REPRISE, même identifiant, déjà payé = un paiement REPRISE, aucun mouvement de stock). Les versements suivants passent par la base. Migration v4 (colonne `origine`). Tests OK + vérifié dans Electron (simulation du PC : ancienne version puis nouvelle).
- Tableau de bord (28/11) : chiffre d'affaires, bénéfice (hors taxe, coût moyen pondéré), ventes du jour, panier moyen, crédit, stock et meilleurs produits du mois calculés par la base (`tableauDeBord`, réservé admin/gestionnaire). Le graphique et l'historique d'activité lisent encore l'ancien stockage. 41 tests OK + vérifié dans Electron.
- Graphique (28/11) : Chart.js installé localement (fonctionne hors ligne ; `npm install` nécessaire après mise à jour) ; montants par tranche lus dans la base (`ventesParTranche`).
- Annulation (28/11) : `annulerVente` (admin, motif obligatoire, stock rendu par mouvement RETOUR, vente gardée avec date/auteur/motif, migration v5). Crédit ayant reçu de l'argent : refusé (même règle que l'ancienne version). Écran Transactions branché sur la base d'abord. 44 tests OK + vérifié dans Electron.
- Retours (28/11) : partiels ou complets, admin/gestionnaire, motif obligatoire (tables `retours`, `lignes_retour`, migration v6). Valeur = part du total (remise et taxe au prorata, dernier retour prend le reste exact). Sur un crédit, la valeur réduit d'abord la dette ; le remboursement est plafonné à l'argent versé et peut être partiel (politique). Stock rendu au coût figé. Tableau de bord et graphique nets des retours (à la date du retour). Annulation refusée après un retour. Bouton RETOUR sur l'écran Transactions. 48 tests OK + vérifié dans Electron.
- Écrans lus dans la base (29/11) : liste des transactions (`listerVentes`, montants/statuts/clients de la base ; anciennes ventes VOID non reprises restent affichées), Rapo (entrées de stock) et Rapo stock (état valorisé, historique, totaux) via `etatStock`/`mouvementsStock` ; l'historique de stock antérieur à la mise en service est lu dans l'ancien stockage et marqué « ancienne version ». 50 tests OK + vérifié dans Electron.
- Derniers écrans (29/11) : module `Vente/Donnees/ventesBase.js` (liste fusionnée base + identifiants anciens). Écran Dèt (liste, historique des versements avec retours, impression), détail VOIR des transactions et activités récentes du tableau de bord lus dans la base. `EtatCompte.js` n'est utilisé par aucun écran (laissé tel quel).
- Serveur Python (29/11), dossier `serveur/` : bibliothèque standard uniquement (rien à installer). Reçoit les files d'envoi des caisses (`/api/sync/envoyer`, jeton par caisse, gzip, lots de 500 max), idempotent sur l'identifiant de l'opération, applique ventes, paiements de crédit, retours, annulations, mouvements, clients, produits. Comptes web (admin/gestionnaire) à mot de passe haché, sessions 30 jours, 5 échecs max / 15 min. `/api/tableau-de-bord` : ventes et bénéfice du jour et du mois (nets des retours), crédit restant, meilleurs produits, alertes de stock, dernière synchro par caisse. 7 tests Python OK, nourris par une vraie file produite par les services de la caisse. Pas encore : envoi automatique depuis la caisse, page web du tableau de bord.
- Stock central (29/11, demande de l'utilisateur : « toutes les caisses stockent sur le serveur ») : le serveur tient le stock du magasin = stock initial + tous les mouvements reçus de toutes les caisses (table `stock`, migration serveur v2), chaque mouvement compté une seule fois. La reprise de l'ancienne version envoie maintenant produits, stock initial (`STOCK_INITIAL`), clients et ventes complètes. Un stock initial envoyé par une 2e caisse pour un produit déjà connu est ignoré et signalé (`conflits_stock`, compteur dans le tableau de bord) : pas de stock doublé. `/api/sync/stock` : chaque caisse lit le stock du magasin entier. 9 tests Python + 50 tests Node OK.
- Synchro caisse ↔ serveur (29/11) : `electron/db/synchro.js`, démarré en arrière-plan par `main.js`. Envoi de la file par lots de 200 (gzip), marquée envoyée seulement si le serveur accepte ; sans internet, essais espacés 30 s → 10 min. Puis lecture du stock du magasin : stock local = stock serveur + mouvements de la caisse pas encore envoyés ; produits créés sur une autre caisse ajoutés. Première synchro d'une caisse (rien encore envoyé) : elle rejoint le magasin du serveur et reprend l'identifiant des produits de même code (pas de 2e magasin, pas de produit en double, stock du serveur gagne). Les anciennes entrées `VENTE_REPRISE` sont remplacées par la vente complète. Interface : pastille dans l'en-tête (Synchronisé / Envoi · n en attente / Hors ligne), clic = adresse du serveur, jeton de la caisse et code de la caisse (admin). Les écrans qui lisent encore l'ancien stockage reçoivent le stock du serveur. 52 tests Node (dont 2 caisses + vrai serveur Python) + 9 Python OK ; vérifié dans Electron : configuration, envoi, produit d'une autre caisse reçu, chiffres du serveur identiques à ceux de la caisse.
- Tableau de bord en ligne (29/11) : page `serveur/pos_serveur/web/index.html` servie à `/` (aucun fichier externe, protections CSP et anti-iframe). Connexion du propriétaire, ventes et bénéfice du jour et du mois, crédit à encaisser, meilleurs produits, stock à surveiller, dernier envoi de chaque caisse (rouge si plus d'une heure), avis si un stock de 2e caisse a été ignoré. Actualisation chaque minute ; sans internet, les derniers chiffres restent affichés. 10 tests Python OK ; vérifié dans Chromium sur téléphone et ordinateur.
- Corrigé dans la PR : `tauxRabe is not defined` dans `meteStatistik` (cassait le bouton PEYE sur `main`), `showSoftMessage` non définie.

## Problèmes connus
- Serveur : `creerProduit` (caisse) ne met pas le produit dans la file d'envoi (seul `produitsService` le fait) ; les produits créés ainsi n'apparaissent pas dans les alertes de stock du serveur.
- Transition : produits, stock et ventes existent en double (SQLite = vérité, localStorage = copie pour tableau de bord/rapports/transactions). Si les deux divergent, la vente est refusée (contrôle du total).
- Le bouton « APLIKE TAKS 10% » applique 10 % en dur ; si l'admin configure un autre taux, la base refusera la vente (écart de total) : à aligner.

## Engagement envers l'utilisateur
- Guide de test pas à pas écrit le 30/11 : `GUIDE-TEST.md` (dépôt, branche serveur-python) et `/mnt/project-files/pos-vente/GUIDE-TEST.md`. À tenir à jour à chaque changement visible.
- À la fin de l'implémentation complète : lui donner un guide pas à pas pour tester lui-même sur son PC Windows (installer, lancer, scénarios à essayer, quoi vérifier).

## Prochaine étape
1. PR #1 et PR #2 testées sur le PC Windows le 30/11 (copie vide : aucune donnée de l'ancienne version sur ce PC). À fusionner avec l'accord de l'utilisateur.
2. Tous les écrans affichent les chiffres de la base. Reste à retirer l'écriture dans l'ancien stockage (une fois la PR testée sur le PC).
5. Hébergement en ligne (HTTPS) à choisir avec l'utilisateur.
