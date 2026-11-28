
// ========================================
// IMPORTS STORAGE
// ========================================

import { notify } from "../controllers/Notifications.js";

import {
    getUtilisateurConnecte
} from "./ComptesStorage.js";

import {
    addTransaction,
    addSyncAction,
    getProducts,
    updateProduct,
    addStockMouvement,
    addPaiement,
    enregistrerClient,
    getTransactions,
    saveTransactions,
    getPaiementsByTransaction
} from "./Storage.js";
// ========================================
// IMPORTS CALCUL
// ========================================

import {
    calculSousTotal,
    taks,
    rabeSurTotal,
    grandTotal
} from "./utils/calcul.js";


// ========================================
// TAUX TAXE
// ========================================

const TAXE_KEY =
    "softvann_taux_taxe";


// ========================================
// TAUX RABE
// ========================================

const RABE_KEY =
    "softvann_taux_rabe";


// ========================================
// JWENN TAUX TAXE
// ========================================

function getTauxTaks() {

    const taux =
        Number(
            localStorage.getItem(
                TAXE_KEY
            )
        );

    if (
        !Number.isFinite(taux) ||
        taux < 0
    ) {
        return 0;
    }

    return taux;
}


// ========================================
// JWENN TAUX RABE
// ========================================

function getTauxRabe() {

    const taux =
        Number(
            localStorage.getItem(
                RABE_KEY
            )
        );

    if (
        !Number.isFinite(taux) ||
        taux < 0
    ) {
        return 0;
    }

    return taux;
}


// ========================================
// NETWAYE NOMBRE
// ========================================

function nombre(valeur, defaut = 0) {

    const n =
        Number(valeur);

    return Number.isFinite(n)
        ? n
        : defaut;
}


// ========================================
// ARRONDI MONETÈ
// ========================================

function arrondir(valeur) {

    return Math.round(
        (nombre(valeur) + Number.EPSILON) * 100
    ) / 100;

}


// ========================================
// JWENN PRI VANT
// ========================================
//
// Nouvo modal pwodwi:
// prixVente
//
// Compatibilité:
// prixInite
// prixUnitaire
// prix
// ========================================

function getPrixVente(produit) {

    return arrondir(
        nombre(
            produit?.prixVente
            ??
            produit?.prixInite
            ??
            produit?.prixUnitaire
            ??
            produit?.prix
            ??
            0
        )
    );

}


// ========================================
// JWENN PRI ACHAT
// ========================================
//
// Nouvo modal pwodwi:
// prixAchat
//
// Compatibilité:
// coutAchat
// prixAchatUnitaire
// ========================================

function getPrixAchat(produit) {

    return arrondir(
        nombre(
            produit?.prixAchat
            ??
            produit?.coutAchat
            ??
            produit?.prixAchatUnitaire
            ??
            0
        )
    );

}


// ========================================
// JWENN QUANTITE
// ========================================

function getQuantite(produit) {

    return nombre(
        produit?.kantite
        ??
        produit?.quantite
        ??
        0
    );

}


// ========================================
// JWENN STOCK
// ========================================

function getStock(produit) {

    return nombre(
        produit?.kantiteStok
        ??
        produit?.quantiteStock
        ??
        produit?.stock
        ??
        produit?.quantite
        ??
        0
    );

}


// ========================================
// CREER TRANSACTION
// ========================================

export function creerTransaction(
    panier,
    options = {}
) {

    console.log(
        "========================================"
    );

    console.log(
        "CREER TRANSACTION"
    );

    console.log(
        "PANIER RECU :",
        panier
    );

    console.log(
        "OPTIONS :",
        options
    );

    console.log(
        "========================================"
    );


    // ====================================
    // VERIFYE PANYE
    // ====================================

    if (
        !Array.isArray(panier) ||
        panier.length === 0
    ) {

        notify.error(
            "Panye a vid."
        );

        return null;

    }


    // ====================================
    // OPTIONS
    // ====================================

    const paiement =
        options.paiement
        ||
        "ESPECES";


    const statut =
        options.statut
        ||
        "PAYEE";


    let client =
        options.client
        ||
        null;


    // ====================================
    // PREPARE ITEMS
    // ====================================
    //
    // Chak atik konsève:
    //
    // prixAchat
    // prixVente
    // prixInite
    // quantite
    // kantite
    // coutTotal
    // sousTotal
    // benefice
    //
    // Sa enpòtan anpil pou Dashboard.
    // ====================================

    const items =
        panier.map(
            produit => {

                const prixAchat =
                    getPrixAchat(
                        produit
                    );


                const prixVente =
                    getPrixVente(
                        produit
                    );


                const quantite =
                    getQuantite(
                        produit
                    );


                const sousTotalLigne =
                    arrondir(
                        prixVente *
                        quantite
                    );


                const coutTotal =
                    arrondir(
                        prixAchat *
                        quantite
                    );


                const benefice =
                    arrondir(
                        sousTotalLigne -
                        coutTotal
                    );


                return {

                    // --------------------------------
                    // ID PRODUIT
                    // --------------------------------

                    productId:
                        produit?.id
                        ??
                        produit?.produitId
                        ??
                        null,


                    produitId:
                        produit?.id
                        ??
                        produit?.produitId
                        ??
                        null,


                    // --------------------------------
                    // CODE
                    // --------------------------------

                    kod:
                        produit?.kod
                        ??
                        produit?.code
                        ??
                        "",


                    // --------------------------------
                    // DESCRIPTION
                    // --------------------------------

                    deskripsyon:
                        produit?.deskripsyon
                        ??
                        produit?.description
                        ??
                        produit?.nom
                        ??
                        "",


                    // --------------------------------
                    // PRI ACHAT
                    // --------------------------------

                    prixAchat:
                        prixAchat,


                    // --------------------------------
                    // PRI VENTE
                    // --------------------------------

                    prixVente:
                        prixVente,


                    // --------------------------------
                    // ALIAS ANSYEN SISTÈM
                    // --------------------------------

                    prixInite:
                        prixVente,


                    prixUnitaire:
                        prixVente,


                    // --------------------------------
                    // QUANTITE
                    // --------------------------------

                    kantite:
                        quantite,


                    quantite:
                        quantite,


                    // --------------------------------
                    // STOCK MINIMUM
                    // --------------------------------

                    stockMinimum:
                        nombre(
                            produit?.stockMinimum
                            ??
                            produit?.stockMin
                            ??
                            0
                        ),


                    // --------------------------------
                    // SOUS TOTAL LIGNE
                    // --------------------------------

                    sousTotal:
                        sousTotalLigne,


                    montant:
                        sousTotalLigne,


                    // --------------------------------
                    // COUT TOTAL
                    // --------------------------------

                    coutTotal:
                        coutTotal,


                    // --------------------------------
                    // BENEFICE
                    // --------------------------------

                    benefice:
                        benefice

                };

            }
        );


    // ====================================
    // VERIFYE ITEMS
    // ====================================

    for (
        const item of items
    ) {

        if (
            !item.productId
        ) {

            notify.info(
                `Produit invalide : ${item.deskripsyon}`
            );

            return null;

        }


        if (
            item.kantite <= 0
        ) {

            notify.error(
                `Quantité invalide : ${item.deskripsyon}`
            );

            return null;

        }


        if (
            item.prixVente < 0
        ) {

            notify.error(
                `Prix de vente invalide : ${item.deskripsyon}`
            );

            return null;

        }


        if (
            item.prixAchat < 0
        ) {

            notify.error(
                `Prix d'achat invalide : ${item.deskripsyon}`
            );

            return null;

        }

    }


    // ====================================
    // SOUS TOTAL
    // ====================================
    //
    // Nou rekonstwi total la dirèkteman
    // apati prixVente yo.
    //
    // Sa evite Dashboard lan itilize
    // move pri.
    // ====================================

    const sousTotal =
        arrondir(
            items.reduce(
                (
                    total,
                    item
                ) => {

                    return total +
                        nombre(
                            item.sousTotal
                        );

                },
                0
            )
        );


    console.log(
        "SOUS TOTAL :",
        sousTotal
    );


    // ====================================
    // COUT TOTAL ACHAT
    // ====================================

    const coutTotal =
        arrondir(
            items.reduce(
                (
                    total,
                    item
                ) => {

                    return total +
                        nombre(
                            item.coutTotal
                        );

                },
                0
            )
        );


    // ====================================
    // BENEFICE BRUT
    // ====================================

    const beneficeBrut =
        arrondir(
            sousTotal -
            coutTotal
        );


    console.log(
        "COUT TOTAL :",
        coutTotal
    );


    console.log(
        "BENEFICE BRUT :",
        beneficeBrut
    );


    // ====================================
    // TAUX TAXE
    // ====================================

    let tauxTaks =
        Number(
            options.tauxTaks
            ??
            getTauxTaks()
        );


    if (
        !Number.isFinite(
            tauxTaks
        ) ||
        tauxTaks < 0
    ) {

        tauxTaks = 0;

    }


    console.log(
        "TAUX TAKS :",
        tauxTaks,
        "%"
    );


    // ====================================
    // CALCUL TAXE
    // ====================================

    const valeurTaks =
        arrondir(
            taks(
                sousTotal,
                tauxTaks
            )
        );


    console.log(
        "VALEUR TAKS :",
        valeurTaks
    );


    // ====================================
    // TAUX RABE
    // ====================================

    let tauxRabe =
        Number(
            options.tauxRabe
            ??
            getTauxRabe()
        );


    if (
        !Number.isFinite(
            tauxRabe
        ) ||
        tauxRabe < 0
    ) {

        tauxRabe = 0;

    }


    // ====================================
    // CALCUL RABE
    // ====================================

    let valeurRabe;


    if (
        options.rabe !== undefined &&
        options.rabe !== null &&
        Number.isFinite(
            Number(
                options.rabe
            )
        )
    ) {

        valeurRabe =
            arrondir(
                Number(
                    options.rabe
                )
            );

    }
    else {

        valeurRabe =
            arrondir(
                rabeSurTotal(
                    sousTotal,
                    tauxRabe
                )
            );

    }


    if (
        !Number.isFinite(
            valeurRabe
        ) ||
        valeurRabe < 0
    ) {

        // alert(
        //     "Rabe pa valid."
        // );

        return null;

    }


    // ====================================
    // RABE PA KA DEPASE SOUS TOTAL
    // ====================================

    if (
        valeurRabe >
        sousTotal
    ) {

        valeurRabe =
            sousTotal;

    }


    console.log(
        "TAUX RABE :",
        tauxRabe,
        "%"
    );


    console.log(
        "VALEUR RABE :",
        valeurRabe
    );


    // ====================================
    // TOTAL FINAL
    // ====================================

    let total =
        arrondir(
            grandTotal(
                sousTotal,
                valeurTaks,
                valeurRabe
            )
        );


    console.log(
        "TOTAL FINAL :",
        total
    );


    // ====================================
    // VERIFYE TOTAL
    // ====================================

    if (
        !Number.isFinite(
            total
        ) ||
        total < 0
    ) {

        notify.error(
            "Total la pa valid."
        );

        return null;

    }


    // ====================================
    // MONTANT PAYE
    // ====================================

    let montantPaye;


    if (
        options.montantPaye !== undefined &&
        options.montantPaye !== null
    ) {

        montantPaye =
            Number(
                options.montantPaye
            );

    }
    else {

        montantPaye =
            statut === "PAYEE"
                ? total
                : 0;

    }


    // ====================================
    // VERIFYE MONTANT PAYE
    // ====================================

    if (
        !Number.isFinite(
            montantPaye
        ) ||
        montantPaye < 0
    ) {

        notify.error(
            "Montan peye a pa valid."
        );

        return null;

    }


    // ====================================
    // MONTANT RECU
    // ====================================

    let montantRecu;


    if (
        options.montantRecu !== undefined &&
        options.montantRecu !== null
    ) {

        montantRecu =
            Number(
                options.montantRecu
            );

    }
    else {

        montantRecu =
            montantPaye;

    }


    // ====================================
    // VERIFYE MONTANT RECU
    // ====================================

    if (
        !Number.isFinite(
            montantRecu
        ) ||
        montantRecu < 0
    ) {

        notify.error(
            "Montan kliyan bay la pa valid."
        );

        return null;

    }


    // ====================================
    // REMIZ
    // ====================================
    //
    // REMIZ = lajan pou remèt kliyan.
    //
    // Li pa rabè.
    // ====================================

    let remiz =
        Math.max(
            0,
            montantRecu -
            total
        );


    if (
        options.remiz !== undefined &&
        options.remiz !== null
    ) {

        const remizOption =
            Number(
                options.remiz
            );


        if (
            !Number.isFinite(
                remizOption
            ) ||
            remizOption < 0
        ) {

            // alert(
            //     "Remiz la pa valid."
            // );

            return null;

        }


        remiz =
            Math.max(
                0,
                montantRecu -
                total
            );

    }


    // ====================================
    // RESTE A PAYER
    // ====================================

    let resteAPayer =
        0;


    // ====================================
    // VENTE PAYEE
    // ====================================

    if (
        statut === "PAYEE"
    ) {

        // --------------------------------
        // Kliyan dwe bay omwen total la.
        // --------------------------------

        if (
            montantRecu <
            total
        ) {

            const manque =
                arrondir(
                    total -
                    montantRecu
                );


            notify.error(
                `Montan kliyan bay la pa ase. Li manke ${manque.toFixed(2)}.`
            );

            return null;

        }


        montantPaye =
            total;


        resteAPayer =
            0;


        remiz =
            Math.max(
                0,
                montantRecu -
                total
            );

    }


    // ====================================
    // KREDI
    // ====================================

    if (
        statut === "KREDI"
    ) {

        // --------------------------------
        // VERIFYE CLIENT
        // --------------------------------

        if (
            !client ||
            !client.nom
        ) {

            notify.error(
                "Fòk gen non kliyan an pou yon vann sou kredi."
            );

            return null;

        }


        // --------------------------------
        // VERIFYE MONTANT PAYE
        // --------------------------------

        if (
            montantPaye >
            total
        ) {

            notify.error(
                "Montan peye kredi a pa kapab pi gwo pase total la."
            );

            return null;

        }


        // --------------------------------
        // ENREGISTRE CLIENT
        // --------------------------------

        try {

            client =
                enregistrerClient({

                    nom:
                        client.nom,

                    telephone:
                        client.telephone
                        ||
                        ""

                });

        }
        catch (
            erreur
        ) {

            console.error(
                "❌ ERÈ ENREGISTRE CLIENT :",
                erreur
            );

            notify.error(
                "Impossible d'enregistrer le client."
            );

            return null;

        }


        if (
            !client
        ) {

            notify.error(
                "Impossible d'enregistrer le client."
            );

            return null;

        }


        // --------------------------------
        // RESTE KREDI
        // --------------------------------

        resteAPayer =
            arrondir(
                Math.max(
                    0,
                    total -
                    montantPaye
                )
            );


        // --------------------------------
        // PA GEN REMIZ POU KREDI
        // --------------------------------

        remiz =
            0;

    }


    console.log(
        "MONTANT PAYE :",
        montantPaye
    );


    console.log(
        "MONTANT RECU :",
        montantRecu
    );


    console.log(
        "REMIZ :",
        remiz
    );


    console.log(
        "RESTE :",
        resteAPayer
    );


    // ====================================
    // GENERER ID TRANSACTION
    // ====================================

    const id =

        (
            typeof crypto !== "undefined" &&
            crypto.randomUUID
        )

            ?

            crypto.randomUUID()

            :

            `TX-${Date.now()}`;


    // ====================================
    // NUMERO FACTURE
    // ====================================

    const numero =
        genererNumeroFacture();


    // ====================================
    // BENEFICE APRES RABE
    // ====================================
    //
    // Rabè se yon rediksyon sou revni.
    //
    // Nou kalkile yon benefis apre rabè
    // pou Dashboard.
    //
    // Pri achat pa chanje.
    // ====================================

    const chiffreAffairesNet =
        arrondir(
            sousTotal -
            valeurRabe
        );


    const beneficeNet =
        arrondir(
            chiffreAffairesNet -
            coutTotal
        );


    // ====================================
    // BENEFIS PAR ITEM APRE RABE
    // ====================================
    //
    // Rabè a distribye pwopòsyonèlman
    // sou liy pwodwi yo.
    // ====================================

    const itemsAvecBenefice =
        items.map(
            item => {

                let partRabe =
                    0;


                if (
                    sousTotal > 0
                ) {

                    partRabe =
                        arrondir(
                            valeurRabe *
                            (
                                item.sousTotal /
                                sousTotal
                            )
                        );

                }


                const chiffreAffairesNetLigne =
                    arrondir(
                        item.sousTotal -
                        partRabe
                    );


                const beneficeNetLigne =
                    arrondir(
                        chiffreAffairesNetLigne -
                        item.coutTotal
                    );


                return {

                    ...item,

                    rabePart:
                        partRabe,

                    chiffreAffairesNet:
                        chiffreAffairesNetLigne,

                    beneficeNet:
                        beneficeNetLigne

                };

            }
        );


    // ====================================
    // CORRECTION ARRONDI BENEFICE
    // ====================================
    //
    // On conserve aussi le total exact
    // au niveau transaction.
    // ====================================


    // ====================================
    // CREER OBJET TRANSACTION
    // ====================================

    const transaction = {

        // =================================
        // IDENTIFICATION
        // =================================

        id:
            id,


        numero:
            numero,


        // Identifiant de la vente dans la base locale (SQLite).
        venteId:
            options.venteId
            ||
            null,


        date:
            new Date().toISOString(),


        type:
            "VENTE",


        statut:
            statut,


        paiement:
            paiement,


        // =================================
        // TAXE
        // =================================

        tauxTaks:
            tauxTaks,


        taks:
            valeurTaks,


        // =================================
        // RABE
        // =================================

        tauxRabe:
            tauxRabe,


        rabe:
            valeurRabe,


        // =================================
        // CLIENT ID
        // =================================

        clientId:
            client?.id
            ||
            null,


        // =================================
        // CLIENT
        // =================================

        client:

            client

                ?

                {

                    id:
                        client.id,

                    nom:
                        client.nom,

                    telephone:
                        client.telephone
                        ||
                        ""

                }

                :

                null,


        // =================================
        // PRODUITS
        // =================================

        items:
            itemsAvecBenefice,


        // =================================
        // TOTAUX
        // =================================

        sousTotal:
            sousTotal,


        coutTotal:
            coutTotal,


        // =================================
        // BENEFICE
        // =================================

        benefice:
            beneficeBrut,


        beneficeBrut:
            beneficeBrut,


        chiffreAffairesNet:
            chiffreAffairesNet,


        beneficeNet:
            beneficeNet,


        // =================================
        // TOTAL
        // =================================

        total:
            total,


        // =================================
        // PAIEMENT
        // =================================

        montantPaye:
            arrondir(
                montantPaye
            ),


        montantRecu:
            arrondir(
                montantRecu
            ),


        // =================================
        // REMIZ
        // =================================

        remiz:
            arrondir(
                remiz
            ),


        // =================================
        // RESTE
        // =================================

        resteAPayer:
            arrondir(
                resteAPayer
            )

    };


    console.log(
        "TRANSACTION PREPARE :",
        transaction
    );


    // ====================================
    // VERIFYE STOCK
    // ====================================

    const products =
        getProducts();


    if (
        !Array.isArray(
            products
        )
    ) {

        console.error(
            "❌ getProducts() pa retounen yon tableau."
        );

        // alert(
        //     "Impossible de lire le stock."
        // );

        return null;

    }


    // ====================================
    // VERIFYE TOUT STOCK AVAN
    // MODIFYE LI
    // ====================================

    for (
        const item of transaction.items
    ) {

        const produit =
            products.find(
                product =>

                    String(
                        product.id
                    )

                    ===

                    String(
                        item.productId
                    )
            );


        if (
            !produit
        ) {

            notify.error(
                `Produit introuvable : ${item.deskripsyon}`
            );

            return null;

        }


        const stock =
            getStock(
                produit
            );


        if (
            stock <
            Number(
                item.kantite
            )
        ) {

            notify.error(
                `Stock insuffisant : ${item.deskripsyon}`
            );

            return null;

        }

    }


    // ====================================
    // DIMINUTION STOCK
    // ====================================

    for (
        const item of transaction.items
    ) {

        const produit =
            products.find(
                product =>

                    String(
                        product.id
                    )

                    ===

                    String(
                        item.productId
                    )
            );


        if (
            !produit
        ) {

            console.error(
                "Produit introuvable pendant diminution stock :",
                item.productId
            );

            return null;

        }


        // --------------------------------
        // ANCIEN STOCK
        // --------------------------------

        const ancienStock =
            getStock(
                produit
            );


        // --------------------------------
        // QUANTITE VENDUE
        // --------------------------------

        const quantite =
            nombre(
                item.kantite
            );


        // --------------------------------
        // NOUVEAU STOCK
        // --------------------------------

        const nouveauStock =
            arrondir(
                ancienStock -
                quantite
            );


        if (
            nouveauStock < 0
        ) {

            notify.error(
                `Stock insuffisant : ${item.deskripsyon}`
            );

            return null;

        }


        // --------------------------------
        // UPDATE PRODUIT
        // --------------------------------

        const stockModifie =
            updateProduct(

                item.productId,

                {

                    // Nouveau champ
                    // utilisé par le modal produit

                    kantiteStok:
                        nouveauStock

                }

            );


        if (
            stockModifie === false
        ) {

            console.error(
                "Pa kapab modifye stock :",
                item.productId
            );

            return null;

        }


        // --------------------------------
        // HISTORIQUE STOCK
        // --------------------------------

        try {

            addStockMouvement({

                type:
                    "SORTIE",


                productId:
                    item.productId,


                kod:
                    item.kod,


                deskripsyon:
                    item.deskripsyon,


                quantite:
                    quantite,


                ancienStock:
                    ancienStock,


                nouveauStock:
                    nouveauStock,


                raison:
                    "VENTE",


                transactionId:
                    transaction.id,


                numeroFacture:
                    transaction.numero

            });

        }
        catch (
            erreur
        ) {

            console.error(
                "❌ ERÈ STOCK MOUVEMENT :",
                erreur
            );

        }

    }


    // ====================================
    // ENREGISTRER TRANSACTION
    // ====================================

    try {

        addTransaction(
            transaction
        );

    }
    catch (
        erreur
    ) {

        console.error(
            "❌ ERÈ ADD TRANSACTION :",
            erreur
        );

        notify.error(
            "Transaction pa kapab anrejistre."
        );

        return null;

    }


    console.log(
        "✅ TRANSACTION ANREJISTRE :",
        transaction
    );


    // ====================================
    // PREMIER PAIEMENT KREDI
    // ====================================

    if (

        transaction.statut ===
        "KREDI"

        &&

        Number(
            transaction.montantPaye
        ) > 0

    ) {

        const paiementInitial = {

            id:

                (
                    typeof crypto !== "undefined" &&
                    crypto.randomUUID
                )

                    ?

                    crypto.randomUUID()

                    :

                    `PAY-${Date.now()}`,


            transactionId:
                transaction.id,


            numeroFacture:
                transaction.numero,


            client:
                transaction.client
                ||
                null,


            date:
                transaction.date,


            montant:
                Number(
                    transaction.montantPaye
                ),


            ancienBalance:
                Number(
                    transaction.total
                ),


            nouveauBalance:
                Number(
                    transaction.resteAPayer
                ),


            type:
                "PAIEMENT_INITIAL_CREDIT"

        };


        try {

            addPaiement(
                paiementInitial
            );


            console.log(
                "✅ PREMIER PAIEMENT KREDI ANREJISTRE :",
                paiementInitial
            );

        }
        catch (
            erreur
        ) {

            console.error(
                "❌ ERÈ ADD PAIEMENT :",
                erreur
            );

        }

    }


    // ====================================
    // SYNCHRONISATION
    // ====================================

    try {

        addSyncAction(

            "CREATE_TRANSACTION",

            transaction

        );


        console.log(
            "✅ SYNCHRONISATION AJOUTE"
        );

    }
    catch (
        erreur
    ) {

        console.error(
            "❌ ERÈ SYNCHRONISATION :",
            erreur
        );

    }


    // ====================================
    // LOG FINAL
    // ====================================

    console.log(
        "========================================"
    );

    console.log(
        "✅ TRANSACTION FINI AVEK SIKSE"
    );

    console.log(
        "ID :",
        transaction.id
    );

    console.log(
        "FACTURE :",
        transaction.numero
    );

    console.log(
        "STATUT :",
        transaction.statut
    );

    console.log(
        "TAUX TAKS :",
        transaction.tauxTaks,
        "%"
    );

    console.log(
        "SOUS TOTAL :",
        transaction.sousTotal
    );

    console.log(
        "COUT TOTAL :",
        transaction.coutTotal
    );

    console.log(
        "BENEFICE BRUT :",
        transaction.beneficeBrut
    );

    console.log(
        "TAKS :",
        transaction.taks
    );

    console.log(
        "TAUX RABE :",
        transaction.tauxRabe,
        "%"
    );

    console.log(
        "RABE :",
        transaction.rabe
    );

    console.log(
        "CHIFFRE AFFAIRES NET :",
        transaction.chiffreAffairesNet
    );

    console.log(
        "BENEFICE NET :",
        transaction.beneficeNet
    );

    console.log(
        "TOTAL :",
        transaction.total
    );

    console.log(
        "MONTANT PAYE :",
        transaction.montantPaye
    );

    console.log(
        "MONTANT RECU :",
        transaction.montantRecu
    );

    console.log(
        "REMIZ :",
        transaction.remiz
    );

    console.log(
        "RESTE :",
        transaction.resteAPayer
    );

    console.log(
        "========================================"
    );


    // ====================================
    // RETOUR TRANSACTION
    // ====================================

    return transaction;

}

// ======================================================
// VOID TRANSACTION
//
// IMPORTANT :
// On ne supprime jamais une transaction financière.
// La transaction reste dans l'historique avec statut VOID.
//
// Seul l'administrateur peut effectuer cette opération.
// Le stock est restauré.
// ======================================================

export function voidTransaction(
    transactionId,
    raison = ""
) {

    // --------------------------------------------------
    // 1. VERIFIER UTILISATEUR CONNECTE
    // --------------------------------------------------

    const utilisateur =
        getUtilisateurConnecte();


    if (!utilisateur) {

        notify.error(
            "Ou dwe konekte pou fè operasyon sa a."
        );

        return {

            success: false,

            message:
                "Utilisateur non connecté."

        };

    }


    // --------------------------------------------------
    // 2. VERIFIER ADMINISTRATEUR
    // --------------------------------------------------

    if (
        utilisateur.role !==
        "administrateur"
    ) {

        notify.error(
            "Se administratè sèlman ki ka VOID yon transaction."
        );

        return {

            success: false,

            message:
                "Accès refusé. Administrateur requis."

        };

    }


    // --------------------------------------------------
    // 3. VERIFIER RAISON
    // --------------------------------------------------

    const raisonVoid =
        String(
            raison || ""
        ).trim();


    if (!raisonVoid) {

        notify.error(
            "Ou dwe bay yon rezon pou VOID transaction lan."
        );

        return {

            success: false,

            message:
                "La raison du VOID est obligatoire."

        };

    }


    // --------------------------------------------------
    // 4. CHARGER TRANSACTIONS
    // --------------------------------------------------

    const transactions =
        getTransactions();


    if (!Array.isArray(transactions)) {

        notify.error(
            "Erreur : historique des transactions invalide."
        );

        return {

            success: false,

            message:
                "Transactions invalides."

        };

    }


    // --------------------------------------------------
    // 5. CHERCHER TRANSACTION
    // --------------------------------------------------

    const index =
        transactions.findIndex(

            transaction =>

                String(
                    transaction.id
                ).trim()

                ===

                String(
                    transactionId
                ).trim()

        );


    if (index === -1) {

        notify.error(
            "Transaction pa jwenn."
        );

        return {

            success: false,

            message:
                "Transaction introuvable."

        };

    }


    // --------------------------------------------------
    // 6. TRANSACTION
    // --------------------------------------------------

    const transaction =
        transactions[index];


    // --------------------------------------------------
    // 7. VERIFIER SI DEJA VOID
    // --------------------------------------------------

    const statut =
        String(
            transaction.statut || ""
        )
        .trim()
        .toUpperCase();


    if (
        statut === "VOID"
    ) {

        notify.info(
            "Transaction sa a deja VOID."
        );

        return {

            success: false,

            message:
                "Transaction déjà VOID."

        };

    }


    // --------------------------------------------------
    // 8. VERIFIER PAIEMENTS KREDI
    // --------------------------------------------------

    const paiements =
        getPaiementsByTransaction(
            transaction.id
        );


    if (
        statut === "KREDI"
        &&
        paiements.length > 0
    ) {

        notify.error(
            "Transaction KREDI sa a deja gen peman. Li pa kapab VOID pou kounye a."
        );

        return {

            success: false,

            message:
                "Cette transaction KREDI possède déjà des paiements."

        };

    }


    // --------------------------------------------------
    // 9. SNAPSHOT AVANT MODIFICATION
    // --------------------------------------------------

    const transactionAvant =
        JSON.parse(
            JSON.stringify(
                transaction
            )
        );


    // --------------------------------------------------
    // 10. DATE VOID
    // --------------------------------------------------

    const dateVoid =
        new Date().toISOString();


    // --------------------------------------------------
    // 11. RESTAURER STOCK
    // --------------------------------------------------

    const articles =
        Array.isArray(
            transaction.items
        )
            ? transaction.items
            : [];


    const mouvementsStock = [];


    for (
        const item
        of articles
    ) {

        const productId =
            item.productId
            ??
            item.produitId
            ??
            item.idProduit;


        if (!productId) {

            console.warn(
                "Produit sans ID dans transaction VOID :",
                item
            );

            continue;

        }


        const produit =
            getProducts().find(

                product =>

                    String(
                        product.id
                    )

                    ===

                    String(
                        productId
                    )

            );


        if (!produit) {

            console.warn(
                "Produit introuvable pour restauration stock :",
                productId
            );

            continue;

        }


        const quantite =
            Number(
                item.kantite
                ??
                item.quantite
                ??
                item.quantity
                ??
                0
            );


        if (
            !Number.isFinite(
                quantite
            )
            ||
            quantite <= 0
        ) {

            continue;

        }


        const ancienStock =
            Number(
                produit.kantiteStok
                ??
                produit.quantiteStock
                ??
                produit.stock
                ??
                0
            );


        const nouveauStock =
            ancienStock +
            quantite;

            const updated =
            updateProduct(

                productId,

                {
                    kantiteStok:
                        nouveauStock
                }

            );


        if (!updated) {

            console.error(
                "Impossible de restaurer le stock :",
                productId
            );

            continue;

        }


        // ------------------------------------------------
        // HISTORIQUE STOCK
        // ------------------------------------------------

        const mouvement =
            addStockMouvement({

                type:
                    "VOID_VENTE",

                productId:
                    productId,

                kod:
                    item.kod
                    ||
                    produit.kod
                    ||
                    "",

                deskripsyon:
                    item.deskripsyon
                    ||
                    item.description
                    ||
                    produit.deskripsyon
                    ||
                    "",

                quantite:
                    quantite,

                ancienStock:
                    ancienStock,

                nouveauStock:
                    nouveauStock,

                raison:
                    "VOID_TRANSACTION",

                transactionId:
                    transaction.id,

                numeroFacture:
                    transaction.numero
                    ||
                    null,

                voidPar:
                    utilisateur.id,

                voidParNom:
                    utilisateur.nom

            });


        mouvementsStock.push(
            mouvement
        );

    }


    // --------------------------------------------------
    // 12. MODIFIER TRANSACTION
    // --------------------------------------------------

    transaction.statut =
        "VOID";


    transaction.voidPar =
        utilisateur.id;


    transaction.voidParNom =
        utilisateur.nom;


    transaction.voidDate =
        dateVoid;


    transaction.voidRaison =
        raisonVoid;


    transaction.updatedAt =
        dateVoid;


    // --------------------------------------------------
    // 13. SAUVEGARDER TRANSACTION
    // --------------------------------------------------

    saveTransactions(
        transactions
    );


    // --------------------------------------------------
    // 14. AUDIT
    // --------------------------------------------------

    const audit = {

        auditId:
            (
                typeof crypto !== "undefined"
                &&
                crypto.randomUUID
            )
                ? crypto.randomUUID()
                : `AUDIT-${Date.now()}`,

        type:
            "VOID_TRANSACTION",

        action:
            "VOID",

        date:
            dateVoid,

        transactionId:
            transaction.id,

        numeroFacture:
            transaction.numero
            ||
            null,

        utilisateurId:
            utilisateur.id,

        utilisateurNom:
            utilisateur.nom,

        utilisateurUsername:
            utilisateur.username
            ||
            null,

        avant:
            transactionAvant,

        apres: {

            statut:
                "VOID",

            voidPar:
                utilisateur.id,

            voidParNom:
                utilisateur.nom,

            voidDate:
                dateVoid,

            voidRaison:
                raisonVoid

        },

        stockMouvements:
            mouvementsStock.map(
                mouvement => ({
                    id:
                        mouvement.id,

                    productId:
                        mouvement.productId,

                    quantite:
                        mouvement.quantite
                })
            ),

        statut:
            "VALIDE"

    };


    // --------------------------------------------------
    // 15. SAUVEGARDER AUDIT
    // --------------------------------------------------

    const AUDIT_KEY =
        "softvann_audit_logs";


    let audits = [];


    try {

        const data =
            localStorage.getItem(
                AUDIT_KEY
            );


        audits =
            data
                ? JSON.parse(data)
                : [];


        if (
            !Array.isArray(
                audits
            )
        ) {

            audits = [];

        }

    }

    catch (error) {

        console.error(
            "Erreur lecture audit logs :",
            error
        );

        audits = [];

    }


    audits.push(
        audit
    );


    localStorage.setItem(

        AUDIT_KEY,

        JSON.stringify(
            audits
        )

    );


    // --------------------------------------------------
    // 16. SYNCHRONISATION
    // --------------------------------------------------

    addSyncAction(

        "VOID_TRANSACTION",

        {

            transactionId:
                transaction.id,

            numeroFacture:
                transaction.numero
                ||
                null,

            statut:
                "VOID",

            voidPar:
                utilisateur.id,

            voidParNom:
                utilisateur.nom,

            voidDate:
                dateVoid,

            voidRaison:
                raisonVoid,

            stockMouvements:
                mouvementsStock

        }

    );


    // --------------------------------------------------
    // 17. NOTIFICATION
    // --------------------------------------------------

    notify.success(

        `Transaction ${transaction.numero || transaction.id} VOID avec succès.`

    );


    // --------------------------------------------------
    // 18. RESULTAT
    // --------------------------------------------------

    return {

        success:
            true,

        transaction:
            transaction,

        audit:
            audit,

        mouvementsStock:
            mouvementsStock

    };

}

// ========================================
// GENERER NUMERO FACTURE
// ========================================

function genererNumeroFacture() {

    const maintenant =
        new Date();


    const annee =
        maintenant.getFullYear();


    const mois =
        String(
            maintenant.getMonth() + 1
        )
        .padStart(
            2,
            "0"
        );


    const jour =
        String(
            maintenant.getDate()
        )
        .padStart(
            2,
            "0"
        );


    const heure =
        String(
            maintenant.getHours()
        )
        .padStart(
            2,
            "0"
        );


    const minute =
        String(
            maintenant.getMinutes()
        )
        .padStart(
            2,
            "0"
        );


    const seconde =
        String(
            maintenant.getSeconds()
        )
        .padStart(
            2,
            "0"
        );


    return (

        `SOF-${annee}${mois}${jour}-${heure}${minute}${seconde}`

    );

}