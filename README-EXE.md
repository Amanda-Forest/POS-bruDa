# SOFT-VANN — Demo EXE

Cette version prépare le projet web existant pour Electron afin de produire une application Windows `.exe`.

## Pré-requis sur Windows
- Node.js LTS
- Connexion Internet la première fois pour télécharger Electron et electron-builder

## Lancer en mode développement
```bat
npm install
npm start
```

## Produire le programme Windows
```bat
npm install
npm run dist
```

Les fichiers générés seront dans `dist\`, notamment :
- un installateur Windows NSIS (`.exe`)
- une version portable (`.exe`)

## Notes
- L'écran d'entrée reste `Vente/index.html` (connexion), comme dans le projet original.
- Un protocole local `softinfo://` permet aux imports et chemins `/Vente/...` de fonctionner dans Electron.
- Quelques différences de casse Linux/Windows dans les imports JavaScript ont été corrigées pour rendre le projet plus robuste.
- Chart.js est encore chargé depuis le CDN présent dans le projet original ; le tableau de bord peut donc nécessiter Internet pour les graphiques.
