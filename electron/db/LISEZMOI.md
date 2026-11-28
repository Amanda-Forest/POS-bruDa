# Stockage local SOFT-VANN (SQLite)

Module « enregistrer une vente » atomique. Pas encore branché sur l'interface.

- `schema.js` : tables et migrations (version dans `PRAGMA user_version`).
- `database.js` : ouverture (WAL, synchronous=FULL), transactions, configuration.
- `montants.js` : calculs exacts en entiers (centimes, millièmes, points de base).
- `venteService.js` : `creerProduit`, `entreeStock`, `enregistrerVente`, `lireVente`.

Utilise `node:sqlite`, intégré à Node 22.13+ et à Electron : aucune dépendance ajoutée.

Tests : `npm test` (Node 22.13 ou plus récent requis).
