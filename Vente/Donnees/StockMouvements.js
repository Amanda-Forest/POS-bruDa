import { getProducts } from "./Storage.js";


// ======================================================
// CLE LOCALSTORAGE
// ======================================================

const STOCK_MOVEMENTS_KEY =
    "stockMouvements";


// ======================================================
// GENERER ID
// ======================================================

function genererId() {

    return crypto.randomUUID();

}


// ======================================================
// RECUPERER HISTORIQUE
// ======================================================

export function getStockMovements() {

    const data =
        localStorage.getItem(
            STOCK_MOVEMENTS_KEY
        );


    if (!data) {

        return [];

    }


    try {

        const mouvements =
            JSON.parse(data);


        return Array.isArray(mouvements)
            ? mouvements
            : [];

    }

    catch (error) {

        console.error(
            "Erreur lecture historique stock:",
            error
        );

        return [];

    }

}


// ======================================================
// SAUVEGARDER HISTORIQUE
// ======================================================

function saveStockMovements(
    mouvements
) {

    localStorage.setItem(
        STOCK_MOVEMENTS_KEY,
        JSON.stringify(mouvements)
    );

}


// ======================================================
// AJOUTER MOUVEMENT
// ======================================================

export function addStockMovement({

    productId,

    type,

    quantity,

    stockAvant,

    stockApres,

    motif = "",

    reference = "",

    utilisateur = ""

}) {

    // ==================================================
    // RECUPERER PRODUITS
    // ==================================================

    const products =
        getProducts();


    const produit =
        products.find(
            p =>
                p.id === productId
        );


    if (!produit) {

        console.error(
            "Produit introuvable pour historique:",
            productId
        );

        return null;

    }


    // ==================================================
    // CREER MOUVEMENT
    // ==================================================

    const mouvement = {

        id:
            genererId(),

        productId:

            productId,

        kod:

            produit.kod || "",

        deskripsyon:

            produit.deskripsyon || "",

        type:

            type,

        quantity:

            Number(quantity),

        stockAvant:

            Number(stockAvant),

        stockApres:

            Number(stockApres),

        motif:

            motif,

        reference:

            reference,

        utilisateur:

            utilisateur,

        date:

            new Date().toISOString()

    };


    // ==================================================
    // RECUPERER HISTORIQUE
    // ==================================================

    const mouvements =
        getStockMovements();


    // ==================================================
    // AJOUTER AU DEBUT
    // ==================================================

    mouvements.unshift(
        mouvement
    );


    // ==================================================
    // SAUVEGARDER
    // ==================================================

    saveStockMovements(
        mouvements
    );


    console.log(
        "Mouvement stock enregistré:",
        mouvement
    );


    return mouvement;

}


// ======================================================
// AJOUT STOCK
// ======================================================

export function enregistrerEntreeStock({

    productId,

    quantity,

    stockAvant,

    stockApres,

    motif = "Ajout de stock",

    reference = "",

    utilisateur = ""

}) {

    return addStockMovement({

        productId,

        type:
            "ADD_STOCK",

        quantity,

        stockAvant,

        stockApres,

        motif,

        reference,

        utilisateur

    });

}


// ======================================================
// SORTIE STOCK / VENTE
// ======================================================

export function enregistrerSortieStock({

    productId,

    quantity,

    stockAvant,

    stockApres,

    motif = "Vente",

    reference = "",

    utilisateur = ""

}) {

    return addStockMovement({

        productId,

        type:
            "SALE",

        quantity:
            -Math.abs(quantity),

        stockAvant,

        stockApres,

        motif,

        reference,

        utilisateur

    });

}


// ======================================================
// AJUSTEMENT
// ======================================================

export function enregistrerAjustementStock({

    productId,

    quantity,

    stockAvant,

    stockApres,

    motif = "Correction stock",

    reference = "",

    utilisateur = ""

}) {

    return addStockMovement({

        productId,

        type:
            "ADJUSTMENT",

        quantity,

        stockAvant,

        stockApres,

        motif,

        reference,

        utilisateur

    });

}


// ======================================================
// RETOUR CLIENT
// ======================================================

export function enregistrerRetourStock({

    productId,

    quantity,

    stockAvant,

    stockApres,

    motif = "Retour client",

    reference = "",

    utilisateur = ""

}) {

    return addStockMovement({

        productId,

        type:
            "RETURN",

        quantity:
            Math.abs(quantity),

        stockAvant,

        stockApres,

        motif,

        reference,

        utilisateur

    });

}


// ======================================================
// HISTORIQUE PAR PRODUIT
// ======================================================

export function getMovementsByProduct(
    productId
) {

    return getStockMovements()
        .filter(
            mouvement =>
                mouvement.productId === productId
        );

}


// ======================================================
// EFFACER HISTORIQUE
// ======================================================

export function clearStockMovements() {

    localStorage.removeItem(
        STOCK_MOVEMENTS_KEY
    );

}