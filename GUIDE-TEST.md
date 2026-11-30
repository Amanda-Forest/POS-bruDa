# Tester SOFT-VANN soi-même sur un PC Windows

Ce guide teste la nouvelle version (caisse + serveur + tableau de bord en ligne) **sans toucher à
tes vraies données** : tout se fait dans un dossier de test et un dossier de données à part.

Durée : environ 45 minutes la première fois.

---

## Méthode simple (sans taper de commandes)

1. Double-clique **« Tester SOFT-VANN »** sur le bureau (ou `LANCER-TEST.bat` dans `Desktop\SOFT-VANN-test`).
2. La première fois seulement, la fenêtre noire demande un nom d'utilisateur et un mot de passe :
   c'est le compte du **tableau de bord en ligne**. Le mot de passe ne s'affiche pas quand tu le tapes, c'est normal.
3. Trois choses s'ouvrent : la **caisse de test**, le **Bloc-notes** avec le jeton de la caisse, et le
   **navigateur** sur le tableau de bord en ligne. Une fenêtre « Serveur SOFT-VANN » reste ouverte : ne la ferme pas.
4. Dans la caisse : connexion `admin` / `admin123` (la première fois, elle demande un nouveau mot de passe).
5. Fais ensuite les scénarios des étapes 5, 6 et 7 plus bas.

---

## 0. Ce qu'il faut sur le PC

| Logiciel | Version | Vérifier dans l'invite de commandes |
|---|---|---|
| Node.js | 22.13 ou plus récent | `node --version` |
| Python | 3.10 ou plus récent | `python --version` |
| Git | n'importe laquelle | `git --version` |

Ouvrir l'invite de commandes : touche Windows, taper `cmd`, Entrée.

---

## 1. Récupérer la nouvelle version dans un dossier de test

Ton dossier habituel (`SoftinfoWebPratique_EXE`) ne change pas.

```bat
cd %USERPROFILE%\Desktop\SoftinfoWebPratique_EXE
git fetch origin
```

- Si le dossier `Desktop\SOFT-VANN-test` **existe déjà** :
  ```bat
  cd %USERPROFILE%\Desktop\SOFT-VANN-test
  git checkout --detach origin/serveur-python
  ```
- Sinon :
  ```bat
  git worktree add %USERPROFILE%\Desktop\SOFT-VANN-test origin/serveur-python
  cd %USERPROFILE%\Desktop\SOFT-VANN-test
  ```

Puis installer :

```bat
npm install
```

Si plus tard un message dit qu'Electron n'est pas installé : `node node_modules\electron\install.js`

---

## 2. Tests automatiques (5 minutes)

```bat
npm test
```
✅ Attendu à la fin : `# pass 52` et `# fail 0`.

```bat
cd serveur
python -m unittest discover -s tests -t .
cd ..
```
✅ Attendu : `OK` (10 tests).

---

## 3. Démarrer le serveur de test (fenêtre 1)

Dans une **nouvelle** invite de commandes :

```bat
cd %USERPROFILE%\Desktop\SOFT-VANN-test\serveur
python -m pos_serveur --base %USERPROFILE%\softvann-test-serveur.db creer-admin
```
Choisis un nom d'utilisateur et un mot de passe (8 caractères minimum) : c'est le compte du
**tableau de bord en ligne** du propriétaire.

```bat
python -m pos_serveur --base %USERPROFILE%\softvann-test-serveur.db ajouter-caisse "Caisse 1"
```
Le serveur affiche un **jeton** (longue suite de lettres). Copie-le dans le Bloc-notes : il ne
s'affiche qu'une fois.

```bat
python -m pos_serveur --base %USERPROFILE%\softvann-test-serveur.db demarrer --hote 0.0.0.0 --port 8080
```
✅ Attendu : `Serveur SOFT-VANN sur http://0.0.0.0:8080`. **Laisse cette fenêtre ouverte.**
Si Windows demande l'autorisation du pare-feu, accepte pour les **réseaux privés**.

---

## 4. Lancer la caisse en mode test (fenêtre 2)

⚠️ Pour le test, **n'utilise pas** `npm start` ni le .exe installé : ils utiliseraient tes vraies données.

```bat
cd %USERPROFILE%\Desktop\SOFT-VANN-test
node_modules\electron\dist\electron.exe . --user-data-dir=%USERPROFILE%\softvann-test-donnees
```

- **PC sans anciennes données** : connecte-toi avec `admin` / `admin123`. L'appli demande de
  changer le mot de passe : fais-le.
- **Ordinateur de la boutique (avec les vraies ventes)** : pour tester la reprise de l'ancienne
  version, ferme l'appli, copie d'abord tes données dans le dossier de test, puis relance la commande
  ci-dessus :
  ```bat
  xcopy "%APPDATA%\SOFT-VANN" "%USERPROFILE%\softvann-test-donnees\" /E /I /Y
  ```
  Connecte-toi avec ton compte habituel. ✅ Vérifie que tes produits, tes ventes passées et
  l'écran Dèt (crédits) sont bien là, avec les bons montants.

---

## 5. Scénarios à essayer dans la caisse

| # | Action | ✅ Ce qu'il faut voir |
|---|---|---|
| a | **ENVANTE** : ajoute un produit `TST1`, prix 250, coût 150, stock 20 | Le produit apparaît avec 20 en stock |
| b | **VANN** : cherche TST1, ajoute au panier, **PEYE**, donne 300 | Reçu ; stock de TST1 = 19 |
| c | **VANN** : TST1 x 2, **KREDI**, nom + téléphone du client, acompte 100 | Dans **DET** : le client doit 400 |
| d | **DET** : ouvre ce client, paie 150 | Reste dû = 250 ; un paiement trop élevé est refusé |
| e | **TRANSACTIONS** : bouton **RETOUR** sur la vente à crédit, rends 1 article, motif obligatoire | Stock +1 ; la dette du client baisse de 250 |
| f | **TRANSACTIONS** : annule la vente comptant (b), avec un motif | La vente reste visible comme annulée ; stock rendu |
| g | **TABLEAU DE BORD** | Ventes, marge brute, crédit et meilleurs produits cohérents avec a–f |
| h | **RAPO** | L'ajout de stock de TST1 apparaît, compteur « 1 Ajout Stock » |

---

## 6. Synchronisation avec le serveur

1. En haut, à côté de **Dekoneksyon**, clique la pastille **« Serveur non configuré »**.
2. Adresse du serveur : `http://127.0.0.1:8080` · Jeton : celui copié à l'étape 3 · Code de la caisse : `C1`.
3. **ENREGISTRER**. ✅ Après quelques secondes, la pastille affiche **« ● Synchronisé »**.

**Coupure d'internet simulée :**
1. Dans la fenêtre 1, arrête le serveur avec `Ctrl+C`.
2. Fais une vente dans la caisse. ✅ La vente marche ; la pastille passe à **« Hors ligne · n en attente »**.
3. Relance le serveur (dernière commande de l'étape 3), puis clique la pastille → **SYNCHRONISER MAINTENANT**.
   ✅ **« Synchronisé »**, 0 en attente. Rien n'est perdu ni compté deux fois.

---

## 7. Tableau de bord en ligne du propriétaire

- **Sur le PC** : ouvre le navigateur à `http://127.0.0.1:8080` et connecte-toi avec le compte créé à
  l'étape 3. ✅ Les chiffres (ventes, marge brute, crédit à encaisser, meilleurs produits) sont les
  **mêmes** que dans le tableau de bord de la caisse.
- **Sur ton téléphone** (même wifi) : dans la fenêtre 2, tape `ipconfig` et note l'« Adresse IPv4 »
  (ex. `192.168.1.25`). Sur le téléphone, ouvre `http://192.168.1.25:8080`.
- Un mauvais mot de passe 5 fois de suite bloque la connexion 15 minutes (protection).

---

## 8. (Facultatif) Deux caisses

1. Fenêtre 3 : `python -m pos_serveur --base %USERPROFILE%\softvann-test-serveur.db ajouter-caisse "Caisse 2"` (copie le jeton).
2. Fenêtre 4 : lance une 2e caisse avec un autre dossier de données :
   ```bat
   cd %USERPROFILE%\Desktop\SOFT-VANN-test
   node_modules\electron\dist\electron.exe . --user-data-dir=%USERPROFILE%\softvann-test-caisse2
   ```
3. Configure-la (pastille) avec le jeton de la Caisse 2 et le code `C2`.
4. ✅ Le produit TST1 apparaît sur la caisse 2 avec le **même stock**. Vends 1 TST1 sur la caisse 2 :
   après la synchro (20 secondes à 1 minute), la caisse 1 et le tableau de bord en ligne montrent le stock baissé.

---

## 9. À la fin

- Arrête le serveur (`Ctrl+C`) et ferme les caisses de test.
- Tes vraies données (`%APPDATA%\SOFT-VANN`) n'ont pas été touchées.
- Pour tout effacer : supprime `%USERPROFILE%\softvann-test-donnees`, `softvann-test-caisse2`,
  `softvann-test-serveur.db` et le dossier `Desktop\SOFT-VANN-test`.

## Que me renvoyer

- Pour chaque étape : ✅ ou ❌.
- Pour un ❌ : une capture d'écran et le texte exact du message d'erreur.
