
const { app, BrowserWindow } = require("electron");
const path = require("path");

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
            nodeIntegration: false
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

