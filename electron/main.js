
const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { ouvrirBase } = require("./db/database");
const { creerApi, METHODES } = require("./ipc");


// =====================================================
// BASE LOCALE (SQLite) + API POUR L'INTERFACE
// Fichier : %APPDATA%\SOFT-VANN\softvann.db
// =====================================================

function enregistrerApi() {
    const db = ouvrirBase(path.join(app.getPath("userData"), "softvann.db"));
    const { api, synchro } = creerApi(db);
    for (const nom of METHODES) {
        ipcMain.handle(`pos:${nom}`, (_event, ...args) => api[nom](...args));
    }
    // Envoi des ventes au serveur et lecture du stock du magasin, en arrière-plan.
    synchro.demarrer();
    app.on("will-quit", () => { synchro.arreter(); db.close(); });
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1440,
        height: 900,

        minWidth: 1000,
        minHeight: 650,

        show: false,

        autoHideMenuBar: true,

        backgroundColor: "#ffffff",

        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            preload: path.join(__dirname, "preload.js")
        }
    });

    win.once("ready-to-show", () => {
        win.show();
    });

    // =====================================================
    // INDEX PRINCIPAL
    // index.html se nan rasin pwojè a
    // =====================================================

    const indexPath = path.join(
        __dirname,
        "..",
        "index.html"
    );

    console.log("====================================");
    console.log("SOFT-VANN - ELECTRON");
    console.log("Index:", indexPath);
    console.log("====================================");

    win.loadFile(indexPath);

    // Pou premye tès yo, nou kite DevTools louvri.
    // Apre tout bagay fin mache, n ap retire liy sa a.
    // win.webContents.openDevTools();
}


// =====================================================
// ELECTRON READY
// =====================================================

app.whenReady().then(() => {

    enregistrerApi();

    createWindow();

    app.on("activate", () => {

        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }

    });

});


// =====================================================
// FERMETI WINDOW
// =====================================================

app.on("window-all-closed", () => {

    if (process.platform !== "darwin") {
        app.quit();
    }

});

