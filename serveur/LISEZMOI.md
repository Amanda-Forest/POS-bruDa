# Serveur SOFT-VANN (Python)

Reçoit les opérations des caisses (ventes, paiements de crédit, retours, annulations, stock)
et sert le tableau de bord en ligne du propriétaire.

- Python 3.10 ou plus récent, **aucune installation** : bibliothèque standard uniquement.
- Base SQLite (`serveur.db`), mode WAL.
- Mots de passe hachés (PBKDF2-SHA256, 310 000 itérations). Les jetons de caisse et de session
  ne sont stockés que sous forme d'empreinte.
- Internet lent : envois et réponses compressés (gzip), lots de 500 opérations au plus.
- Une opération reçue deux fois n'est comptée qu'une fois (identifiant de la file d'envoi).

## Démarrer

```
cd serveur
python -m pos_serveur creer-admin
python -m pos_serveur ajouter-caisse "Caisse 1"     # affiche le jeton à saisir dans la caisse
python -m pos_serveur demarrer --port 8080
```

`--hote 0.0.0.0` pour accepter d'autres ordinateurs. En ligne, placer le serveur derrière HTTPS
(par exemple Caddy ou nginx) : ne jamais exposer le port 8080 directement sur internet.

## Tableau de bord en ligne

Ouvrir l'adresse du serveur dans un navigateur (téléphone ou ordinateur), se connecter avec le compte
créé par `creer-admin`. Ventes et bénéfice du jour et du mois, crédit à encaisser, meilleurs produits,
stock à surveiller, dernier envoi de chaque caisse. Actualisation chaque minute, page légère (aucun
fichier externe) pour un internet lent.

## API

| Méthode | Adresse | Accès |
|---|---|---|
| GET | `/api/sante` | libre |
| POST | `/api/sync/envoyer` `{evenements: [...]}` | jeton de caisse |
| POST | `/api/connexion` `{username, motDePasse}` | libre, 5 échecs max / 15 min |
| POST | `/api/deconnexion` | session |
| GET | `/api/tableau-de-bord?jourDebut&jourFin&moisDebut&moisFin` | session |

## Tests

```
cd serveur
python -m unittest discover -s tests -t .
```

Les tests utilisent une vraie file d'envoi produite par les services de la caisse (Node requis).
