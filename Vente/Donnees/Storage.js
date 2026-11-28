
// ======================================================
// CLÉS LOCALSTORAGE
// ======================================================

import { notify } from "../controllers/Notifications.js";

const KEYS = {

    PRODUCTS:
        "softvann_products",

    CART:
        "softvann_cart",

    TRANSACTIONS:
        "softvann_transactions",

    SYNC_QUEUE:
        "softvann_sync_queue",

    LAST_SYNC:
        "softvann_last_sync",

    STOCK_MOUVEMENTS:
        "stockMouvements",

    PAIEMENTS:
        "softvann_paiements",

    AUDIT_LOGS:
        "softvann_audit_logs",

    CLIENTS:
        "softvann_clients"

};


// ======================================================
// SAVE GÉNÉRAL
// ======================================================

function save(
    key,
    data
) {

    localStorage.setItem(
        key,
        JSON.stringify(data)
    );

}


// ======================================================
// GET GÉNÉRAL
// ======================================================

function get(
    key,
    defaultValue = []
) {

    const data =
        localStorage.getItem(key);


    if (!data) {

        return defaultValue;

    }


    try {

        return JSON.parse(data);

    }

    catch (error) {

        console.error(
            "Erreur localStorage :",
            error
        );

        return defaultValue;

    }

}


// ======================================================
// GENERER ID UNIQUE
// ======================================================

function genererId(
    prefix = "ID"
) {

    return `${prefix}-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase()}`;

}


// ======================================================
// GENERER REFERENCE PAIEMENT
// ======================================================

function genererReferencePaiement() {

    const maintenant =
        new Date();


    const annee =
        maintenant.getFullYear();


    const mois =
        String(
            maintenant.getMonth() + 1
        ).padStart(2, "0");


    const jour =
        String(
            maintenant.getDate()
        ).padStart(2, "0");


    const heure =
        String(
            maintenant.getHours()
        ).padStart(2, "0");


    const minute =
        String(
            maintenant.getMinutes()
        ).padStart(2, "0");


    const seconde =
        String(
            maintenant.getSeconds()
        ).padStart(2, "0");


    const random =
        Math.floor(
            Math.random() * 1000
        )
        .toString()
        .padStart(3, "0");


    return `PAY-${annee}${mois}${jour}-${heure}${minute}${seconde}-${random}`;

}


// ======================================================
// OUTILS NUMÉRIQUES
// ======================================================

function nombre(
    valeur,
    defaut = 0
) {

    const n =
        Number(valeur);


    return Number.isFinite(n)
        ? n
        : defaut;

}


// ======================================================
// ARRONDIR MONNAIE
// ======================================================

function arrondirMontant(
    valeur
) {

    return Math.round(
        nombre(valeur) * 100
    ) / 100;

}


// ======================================================
// NORMALISER UN PRODUIT
//
// Compatible avec:
// - prixAchat
// - prixVente
// - prixInite
// - ancien prixInite
// - stockMinimum
// ======================================================

function normaliserProduit(
    produit = {}
) {

    const ancienPrixInite =
        nombre(
            produit.prixInite,
            0
        );


    const prixVente =
        nombre(
            produit.prixVente,
            ancienPrixInite
        );


    const prixAchat =
        nombre(
            produit.prixAchat,
            0
        );


    const stockMinimum =
        Math.max(
            0,
            nombre(
                produit.stockMinimum,
                0
            )
        );


    return {

        ...produit,

        prixAchat:
            arrondirMontant(
                prixAchat
            ),

        prixVente:
            arrondirMontant(
                prixVente
            ),

        // Compatibilité avec ancien code
        prixInite:
            arrondirMontant(
                prixVente
            ),

        stockMinimum:

            stockMinimum

    };

}


// ======================================================
// PRODUITS / INVENTAIRE
// ======================================================

export function getProducts() {

    const produits =
        get(
            KEYS.PRODUCTS,
            []
        );


    if (!Array.isArray(produits)) {

        return [];

    }


    return produits.map(
        produit =>
            normaliserProduit(
                produit
            )
    );

}


// ======================================================
// SAVE PRODUCTS
// ======================================================

export function saveProducts(
    products
) {

    const produitsNormalises =
        Array.isArray(products)
            ? products.map(
                produit =>
                    normaliserProduit(
                        produit
                    )
            )
            : [];


    save(
        KEYS.PRODUCTS,
        produitsNormalises
    );


    return produitsNormalises;

}


// ======================================================
// ADD PRODUCT
// ======================================================

export function addProduct(
    product
) {

    const products =
        getProducts();


    const nouveauProduit =
        normaliserProduit(
            product
        );


    products.push(
        nouveauProduit
    );


    saveProducts(
        products
    );


    return nouveauProduit;

}


// ======================================================
// UPDATE PRODUCT
// ======================================================

export function updateProduct(
    id,
    modifications
) {

    const products =
        getProducts();


    const index =
        products.findIndex(
            product =>
                String(product.id)
                ===
                String(id)
        );


    if (index === -1) {

        return false;

    }


    const produitActuel =
        products[index];


    const produitModifie =
        normaliserProduit({

            ...produitActuel,

            ...modifications

        });


    products[index] =
        produitModifie;


    saveProducts(
        products
    );


    return true;

}


// ======================================================
// DELETE PRODUCT
// ======================================================

export function deleteProduct(
    id
) {

    const products =
        getProducts();


    const newProducts =
        products.filter(
            product =>
                String(product.id)
                !==
                String(id)
        );


    saveProducts(
        newProducts
    );


    return true;

}


// ======================================================
// OBTENIR UN PRODUIT PAR ID
// ======================================================

export function getProductById(
    id
) {

    const products =
        getProducts();


    return products.find(
        product =>
            String(product.id)
            ===
            String(id)
    );

}


// ======================================================
// PANIER
// ======================================================

export function getCart() {

    return get(
        KEYS.CART,
        []
    );

}


// ======================================================
// PREPARER ARTICLE PANIER
//
// On conserve toujours:
// prixAchat
// prixVente
// prixInite
//
// pour éviter de perdre le coût réel
// avant la création de la transaction.
// ======================================================

function normaliserArticlePanier(
    article = {}
) {

    const prixVente =
        nombre(
            article.prixVente,
            nombre(
                article.prixInite,
                0
            )
        );


    const prixAchat =
        nombre(
            article.prixAchat,
            0
        );


    const quantite =
        Math.max(
            0,
            nombre(
                article.quantite,
                article.quantity || 0
            )
        );


    return {

        ...article,

        prixAchat:
            arrondirMontant(
                prixAchat
            ),

        prixVente:
            arrondirMontant(
                prixVente
            ),

        prixInite:
            arrondirMontant(
                prixVente
            ),

        quantite:
            quantite

    };

}


// ======================================================
// SAVE CART
// ======================================================

export function saveCart(
    cart
) {

    const panierNormalise =
        Array.isArray(cart)
            ? cart.map(
                article =>
                    normaliserArticlePanier(
                        article
                    )
            )
            : [];


    save(
        KEYS.CART,
        panierNormalise
    );


    return panierNormalise;

}



// ======================================================
// CLEAR CART
// ======================================================

export function clearCart() {

    localStorage.removeItem(
        KEYS.CART
    );

}
//====================================
// fonction VOID
//=====================================
// export function estTransactionValide(transaction) {

//     return (
//         String(transaction?.statut || "")
//             .trim()
//             .toUpperCase() !== "VOID"
//     );

// }
// ======================================================
// TRANSACTIONS
// ======================================================

export function getTransactions() {

    return get(
        KEYS.TRANSACTIONS,
        []
    );

}

// ======================================================
// VERIFIER SI UNE TRANSACTION EST VALIDE
//
// Une transaction VOID reste dans l'historique
// pour la traçabilité, mais ne doit pas entrer
// dans les calculs financiers.
// ======================================================

export function estTransactionValide(
    transaction
) {

    return (
        String(
            transaction?.statut || ""
        )
        .trim()
        .toUpperCase()
        !==
        "VOID"
    );

}


// ======================================================
// SAVE TRANSACTIONS
// ======================================================

export function saveTransactions(
    transactions
) {

    save(
        KEYS.TRANSACTIONS,
        Array.isArray(transactions)
            ? transactions
            : []
    );

}


// ======================================================
// EXTRAIRE LES ARTICLES D'UNE TRANSACTION
//
// Accepte:
// transaction.items
// transaction.panier
// transaction.produits
// ======================================================

function obtenirArticlesTransaction(
    transaction = {}
) {

    if (
        Array.isArray(
            transaction.items
        )
    ) {

        return transaction.items;

    }


    if (
        Array.isArray(
            transaction.panier
        )
    ) {

        return transaction.panier;

    }


    if (
        Array.isArray(
            transaction.produits
        )
    ) {

        return transaction.produits;

    }


    return [];

}


// ======================================================
// PREPARER ARTICLE TRANSACTION
//
// C'est ici que le SNAPSHOT du prix achat
// est conservé.
//
// Même si le prix du produit change demain,
// la transaction historique garde son ancien prix.
// ======================================================

function preparerArticleTransaction(
    article = {}
) {

    const prixVente =
        nombre(
            article.prixVente,
            nombre(
                article.prixInite,
                0
            )
        );


    const prixAchat =
        nombre(
            article.prixAchat,
            0
        );


    const quantite =
        Math.max(
            0,
            nombre(
                article.quantite,
                article.quantity || 0
            )
        );


    const sousTotalExistant =
        nombre(
            article.sousTotal,
            prixVente * quantite
        );


    const sousTotal =
        arrondirMontant(
            sousTotalExistant
        );


    const coutTotal =
        arrondirMontant(
            prixAchat * quantite
        );


    const benefice =
        arrondirMontant(
            sousTotal - coutTotal
        );


    return {

        ...article,

        // Identification
        produitId:
            article.produitId
            ||
            article.idProduit
            ||
            article.id
            ||
            null,

        description:
            article.description
            ||
            article.nom
            ||
            article.designation
            ||
            "",

        // SNAPSHOT PRIX
        prixAchat:
            arrondirMontant(
                prixAchat
            ),

        prixVente:
            arrondirMontant(
                prixVente
            ),

        // Compatibilité
        prixInite:
            arrondirMontant(
                prixVente
            ),

        quantite:
            quantite,

        sousTotal:
            sousTotal,

        coutTotal:
            coutTotal,

        benefice:
            benefice

    };

}


// ======================================================
// PREPARER TRANSACTION
// ======================================================

function normaliserTransaction(
    transaction = {}
) {

    const articles =
        obtenirArticlesTransaction(
            transaction
        );


    const articlesSnapshot =
        articles.map(
            article =>
                preparerArticleTransaction(
                    article
                )
        );


    // --------------------------------------------------
    // Calcul du coût total et bénéfice
    // --------------------------------------------------

    const coutTotal =
        arrondirMontant(
            articlesSnapshot.reduce(
                (
                    total,
                    article
                ) =>
                    total +
                    nombre(
                        article.coutTotal
                    ),
                0
            )
        );


    const benefice =
        arrondirMontant(
            articlesSnapshot.reduce(
                (
                    total,
                    article
                ) =>
                    total +
                    nombre(
                        article.benefice
                    ),
                0
            )
        );


    const resultat = {

        ...transaction,

        coutTotal:
            coutTotal,

        benefice:
            benefice,

        updatedAt:
            transaction.updatedAt
            ||
            new Date().toISOString()

    };


    // --------------------------------------------------
    // Conserver le nom du tableau original
    // --------------------------------------------------

    if (
        Array.isArray(
            transaction.items
        )
    ) {

        resultat.items =
            articlesSnapshot;

    }


    if (
        Array.isArray(
            transaction.panier
        )
    ) {

        resultat.panier =
            articlesSnapshot;

    }


    if (
        Array.isArray(
            transaction.produits
        )
    ) {

        resultat.produits =
            articlesSnapshot;

    }


    return resultat;

}


// ======================================================
// ADD TRANSACTION
//
// Toutes les transactions passent ici.
// Le snapshot du coût et du bénéfice
// est donc automatiquement conservé.
// ======================================================

export function addTransaction(
    transaction
) {

    const transactions =
        getTransactions();


    const transactionPreparee =
        normaliserTransaction(
            transaction
        );


    transactions.push(
        transactionPreparee
    );


    saveTransactions(
        transactions
    );


    return transactionPreparee;

}


// ======================================================
// GET TRANSACTION BY ID
// ======================================================

export function getTransactionById(
    id
) {

    const transactions =
        getTransactions();


    return transactions.find(
        transaction =>
            String(
                transaction.id
            ).trim()
            ===
            String(
                id
            ).trim()
    );

}


// ======================================================
// CLEAR TRANSACTIONS
// ======================================================

export function clearTransactions() {

    localStorage.removeItem(
        KEYS.TRANSACTIONS
    );

}


// ======================================================
// CLIENTS
// ======================================================


// ------------------------------------------------------
// GENERER ID CLIENT
// ------------------------------------------------------

function genererClientId() {

    return `CLI-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 7)
        .toUpperCase()}`;

}


// ------------------------------------------------------
// GET CLIENTS
// ------------------------------------------------------

export function getClients() {

    return get(
        KEYS.CLIENTS,
        []
    );

}


// ------------------------------------------------------
// SAVE CLIENTS
// ------------------------------------------------------

export function saveClients(
    clients
) {

    save(
        KEYS.CLIENTS,
        clients
    );

}


// ------------------------------------------------------
// GET CLIENT PAR ID
// ------------------------------------------------------

export function getClientById(
    clientId
) {

    const clients =
        getClients();


    return clients.find(

        client =>

            String(
                client.id
            ).trim()

            ===

            String(
                clientId
            ).trim()

    );

}


// ------------------------------------------------------
// RECHERCHER CLIENT
// Nom ou téléphone
// ------------------------------------------------------

export function rechercherClients(
    recherche = ""
) {

    const clients =
        getClients();


    const terme =
        String(
            recherche
        )
        .trim()
        .toLowerCase();


    if (!terme) {

        return clients;

    }


    return clients.filter(

        client => {

            const nom =
                String(
                    client.nom || ""
                )
                .toLowerCase();


            const telephone =
                String(
                    client.telephone || ""
                )
                .toLowerCase();


            return (

                nom.includes(
                    terme
                )

                ||

                telephone.includes(
                    terme
                )

            );

        }

    );

}


// ------------------------------------------------------
// AJOUTER CLIENT
// Evite les doublons
// ------------------------------------------------------

export function addClient(
    clientData
) {

    const clients =
        getClients();


    const nom =
        String(
            clientData?.nom || ""
        )
        .trim();


    const telephone =
        String(
            clientData?.telephone || ""
        )
        .trim();


    if (!nom) {

        return null;

    }


    // --------------------------------------------------
    // CHERCHER PAR TELEPHONE
    // --------------------------------------------------

    if (telephone) {

        const clientExistant =
            clients.find(

                // Comparaison sur les chiffres seulement, comme la base :
                // "+509 3800-0000" = "50938000000".
                client =>

                    String(
                        client.telephone || ""
                    )
                    .replace(/\D/g, "")

                    ===

                    String(telephone)
                    .replace(/\D/g, "")

            );


        if (clientExistant) {

            clientExistant.nom =
                nom;


            clientExistant.updatedAt =
                new Date().toISOString();


            saveClients(
                clients
            );


            return clientExistant;

        }

    }


    // --------------------------------------------------
    // CHERCHER PAR NOM
    // --------------------------------------------------

    const clientParNom =
        clients.find(

            client =>

                String(
                    client.nom || ""
                )
                .trim()
                .toLowerCase()

                ===

                nom.toLowerCase()

        );


    if (clientParNom) {

        if (
            telephone
            &&
            !clientParNom.telephone
        ) {

            clientParNom.telephone =
                telephone;

        }


        clientParNom.updatedAt =
            new Date().toISOString();


        saveClients(
            clients
        );


        return clientParNom;

    }


    // --------------------------------------------------
    // NOUVEAU CLIENT
    // --------------------------------------------------

    const nouveauClient = {

        id:
            clientData?.id
            ||
            genererClientId(),

        nom:
            nom,

        telephone:
            telephone,

        dateCreation:
            new Date().toISOString(),

        createdAt:
            new Date().toISOString(),

        updatedAt:
            new Date().toISOString()

    };


    clients.push(
        nouveauClient
    );


    saveClients(
        clients
    );


    return nouveauClient;

}


// ------------------------------------------------------
// CREER OU RECUPERER CLIENT
// ------------------------------------------------------

export function creerOuRecupererClient(
    clientData
) {

    return addClient(
        clientData
    );

}


// ------------------------------------------------------
// COMPATIBILITE ANCIEN CODE
// ------------------------------------------------------

export function enregistrerClient(
    clientData
) {

    return creerOuRecupererClient(
        clientData
    );

}


// ======================================================
// PAIEMENTS
// ======================================================


// ------------------------------------------------------
// GET PAIEMENTS
// ------------------------------------------------------

export function getPaiements() {

    return get(
        KEYS.PAIEMENTS,
        []
    );

}


// ------------------------------------------------------
// AJOUTER PAIEMENT
// ------------------------------------------------------

export function addPaiement(
    paiement
) {

    const paiements =
        getPaiements();


    paiements.push(
        paiement
    );


    save(
        KEYS.PAIEMENTS,
        paiements
    );


    return paiement;

}


// ------------------------------------------------------
// PAIEMENTS PAR TRANSACTION
// ------------------------------------------------------

export function getPaiementsByTransaction(
    transactionId
) {

    const paiements =
        getPaiements();


    return paiements.filter(

        paiement =>

            String(
                paiement.transactionId
            ).trim()

            ===

            String(
                transactionId
            ).trim()

    );

}


// ------------------------------------------------------
// PAIEMENTS PAR CLIENT
// ------------------------------------------------------

export function getPaiementsByClient(
    clientId
) {

    const paiements =
        getPaiements();


    return paiements.filter(

        paiement =>

            String(
                paiement.clientId
                ||
                paiement.client?.id
                ||
                ""
            ).trim()

            ===

            String(
                clientId
            ).trim()

    );

}


// ======================================================
// AUDIT PAIEMENT KREDI
// ======================================================

function creerAuditPaiement(
    paiement,
    transactionAvant,
    transactionApres
) {

    return {

        auditId:
            genererId("AUDIT"),

        type:
            "PAIEMENT_KREDI",

        action:
            "CREATE",

        date:
            new Date().toISOString(),

        referencePaiement:
            paiement.reference,

        paiementId:
            paiement.id,

        transactionId:
            paiement.transactionId,

        clientId:
            paiement.clientId
            ||
            null,

        montant:
            paiement.montant,


        avant: {

            montantPaye:
                Number(
                    transactionAvant.montantPaye
                    || 0
                ),

            resteAPayer:
                Number(
                    transactionAvant.resteAPayer
                    || 0
                )

        },


        mouvement: {

            ancienBalance:
                paiement.ancienBalance,

            montant:
                paiement.montant,

            nouveauBalance:
                paiement.nouveauBalance

        },


        apres: {

            montantPaye:
                Number(
                    transactionApres.montantPaye
                    || 0
                ),

            resteAPayer:
                Number(
                    transactionApres.resteAPayer
                    || 0
                )

        },


        statut:
            "VALIDE"

    };

}


// ======================================================
// ENREGISTRER PAIEMENT KREDI
// ======================================================

export function enregistrerPaiementKredi(
    transactionId,
    montant,
    options = {}
) {

    console.log(
        "===================================="
    );

    console.log(
        "PAIEMENT KREDI"
    );

    console.log(
        "Transaction ID :",
        transactionId
    );

    console.log(
        "Montant :",
        montant
    );


    // --------------------------------------------------
    // 1. CHARGER TRANSACTIONS
    // --------------------------------------------------

    const transactions =
        getTransactions();


    if (!Array.isArray(transactions)) {

        notify.error(
            "Erreur : transactions invalides."
        );

        return null;

    }


    // --------------------------------------------------
    // 2. CHERCHER TRANSACTION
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

        console.error(
            "Transaction ID recherché :",
            transactionId
        );

        console.log(
            "Transactions disponibles :",
            transactions
        );

        return null;

    }


    // --------------------------------------------------
    // 3. TRANSACTION
    // --------------------------------------------------

    const transaction =
        transactions[index];


    // --------------------------------------------------
    // 4. VERIFIER KREDI
    // --------------------------------------------------

    const statut =
        String(
            transaction.statut || ""
        )
        .trim()
        .toUpperCase();


    if (
        statut !== "KREDI"
        &&
        statut !== "CREDIT"
        &&
        statut !== "CRÉDIT"
    ) {

        notify.info(
            `Cette transaction n'est pas une dette KREDI.
Statut actuel : ${transaction.statut}`
        );

        return null;

    }


    // --------------------------------------------------
    // 5. CALCUL BALANCE
    // --------------------------------------------------

    const total =
        Number(
            transaction.total || 0
        );


    const montantPayeAvant =
        Number(
            transaction.montantPaye || 0
        );


    let ancienBalance =
        Number(
            transaction.resteAPayer
        );


    if (
        !Number.isFinite(
            ancienBalance
        )
    ) {

        ancienBalance =
            total -
            montantPayeAvant;

    }


    // --------------------------------------------------
    // 6. VERIFIER BALANCE
    // --------------------------------------------------

    if (
        !Number.isFinite(
            ancienBalance
        )
        ||
        ancienBalance <= 0
    ) {

        notify.success(
            "Cette dette est déjà entièrement payée."
        );

        return null;

    }


    // --------------------------------------------------
    // 7. VERIFIER MONTANT
    // --------------------------------------------------

    const montantPaiement =
        Number(
            montant
        );


    if (
        !Number.isFinite(
            montantPaiement
        )
        ||
        montantPaiement <= 0
    ) {

        notify.error(
            "Antre yon montant paiement valid."
        );

        return null;

    }


    // --------------------------------------------------
    // 8. NE PAS DEPASSER LA DETTE
    // --------------------------------------------------

    if (
        montantPaiement >
        ancienBalance
    ) {

        notify.error(
            `Le paiement ne peut pas dépasser ${ancienBalance} HTG.`
        );

        return null;

    }


    // --------------------------------------------------
    // 9. NOUVEAUX MONTANTS
    // --------------------------------------------------

    const nouveauBalance =
        Math.max(
            0,
            ancienBalance -
            montantPaiement
        );


    const nouveauMontantPaye =
        montantPayeAvant +
        montantPaiement;


    const nouveauStatut =
        nouveauBalance === 0
            ? "PAYE"
            : "KREDI";


    // --------------------------------------------------
    // 10. SNAPSHOT AVANT
    // --------------------------------------------------

    const transactionAvant =
        JSON.parse(
            JSON.stringify(
                transaction
            )
        );


    // --------------------------------------------------
    // 11. MODIFIER TRANSACTION
    // --------------------------------------------------

    transaction.montantPaye =
        arrondirMontant(
            nouveauMontantPaye
        );


    transaction.resteAPayer =
        arrondirMontant(
            nouveauBalance
        );


    transaction.statut =
        nouveauStatut;


    transaction.updatedAt =
        new Date().toISOString();


    // --------------------------------------------------
    // 12. CREER PAIEMENT
    // --------------------------------------------------

    const paiement = {

        id:
            genererId("PAY"),

        reference:
            genererReferencePaiement(),

        transactionId:
            transaction.id,

        numeroFacture:
            transaction.numero
            ||
            null,

        clientId:
            transaction.client?.id
            ||
            transaction.clientId
            ||
            null,

        clientNom:
            transaction.client?.nom
            ||
            transaction.clientNom
            ||
            null,

        clientTelephone:
            transaction.client?.telephone
            ||
            null,

        montant:
            arrondirMontant(
                montantPaiement
            ),

        ancienBalance:
            arrondirMontant(
                ancienBalance
            ),

        nouveauBalance:
            arrondirMontant(
                nouveauBalance
            ),

        date:
            new Date().toISOString(),

        modePaiement:
            options.modePaiement
            ||
            "NON_DEFINI",

        utilisateurId:
            options.utilisateurId
            ||
            null,

        utilisateurNom:
            options.utilisateurNom
            ||
            null,

        statut:
            "VALIDE"

    };


    // --------------------------------------------------
    // 13. AUDIT
    // --------------------------------------------------

    const audit =
        creerAuditPaiement(
            paiement,
            transactionAvant,
            transaction
        );


    paiement.auditId =
        audit.auditId;


    // --------------------------------------------------
    // 14. SAUVEGARDER TRANSACTION
    // --------------------------------------------------

    saveTransactions(
        transactions
    );


    // --------------------------------------------------
    // 15. SAUVEGARDER PAIEMENT
    // --------------------------------------------------

    addPaiement(
        paiement
    );


    // --------------------------------------------------
    // 16. SAUVEGARDER AUDIT
    // --------------------------------------------------

    const audits =
        get(
            KEYS.AUDIT_LOGS,
            []
        );


    audits.push(
        audit
    );


    save(
        KEYS.AUDIT_LOGS,
        audits
    );


    // --------------------------------------------------
    // 17. SYNCHRONISATION
    // --------------------------------------------------

    addSyncAction(
        "CREATE_PAIEMENT_KREDI",
        paiement
    );


    // --------------------------------------------------
    // 18. RESULTAT
    // --------------------------------------------------

    console.log(
        "PAIEMENT ENREGISTRE AVEC SUCCES"
    );

    console.log(
        "Transaction :",
        transaction.id
    );

    console.log(
        "Paiement :",
        paiement
    );

    console.log(
        "Ancien solde :",
        ancienBalance
    );

    console.log(
        "Nouveau solde :",
        nouveauBalance
    );


    return {

        success:
            true,

        paiement:
            paiement,

        transaction:
            transaction,

        audit:
            audit

    };

}


// ======================================================
// SUPPRIMER TOUS PAIEMENTS
// ======================================================

export function clearPaiements() {

    localStorage.removeItem(
        KEYS.PAIEMENTS
    );

}


// ======================================================
// SYNCHRONISATION
// ======================================================

export function getSyncQueue() {

    return get(
        KEYS.SYNC_QUEUE,
        []
    );

}


// ======================================================
// ADD SYNC ACTION
// ======================================================

export function addSyncAction(
    type,
    data
) {

    const queue =
        getSyncQueue();


    const action = {

        id:
            (
                typeof crypto !== "undefined"
                &&
                crypto.randomUUID
            )
                ? crypto.randomUUID()
                : genererId("SYNC"),

        type,

        data,

        createdAt:
            new Date().toISOString(),

        attempts:
            0

    };


    queue.push(
        action
    );


    save(
        KEYS.SYNC_QUEUE,
        queue
    );


    return action;

}


// ======================================================
// REMOVE SYNC ACTION
// ======================================================

export function removeSyncAction(
    actionId
) {

    const queue =
        getSyncQueue();


    const newQueue =
        queue.filter(

            action =>

                action.id !== actionId

        );


    save(
        KEYS.SYNC_QUEUE,
        newQueue
    );

}


// ======================================================
// DERNIERE SYNCHRONISATION
// ======================================================

export function getLastSync() {

    return localStorage.getItem(
        KEYS.LAST_SYNC
    );

}


// ======================================================
// SAVE LAST SYNC
// ======================================================

export function saveLastSync() {

    localStorage.setItem(

        KEYS.LAST_SYNC,

        new Date().toISOString()

    );

}


// ======================================================
// HISTORIQUE MOUVEMENTS STOCK
// ======================================================

export function getStockMouvements() {

    return get(
        KEYS.STOCK_MOUVEMENTS,
        []
    );

}


// ======================================================
// ADD STOCK MOUVEMENT
// ======================================================

export function addStockMouvement(
    mouvement
) {

    const mouvements =
        getStockMouvements();


    const nouveauMouvement = {

        id:

            (
                typeof crypto !== "undefined"
                &&
                crypto.randomUUID
            )
                ? crypto.randomUUID()
                : genererId("STOCK"),

        date:
            new Date().toISOString(),

        ...mouvement

    };


    mouvements.push(
        nouveauMouvement
    );


    save(
        KEYS.STOCK_MOUVEMENTS,
        mouvements
    );


    return nouveauMouvement;

}


// ======================================================
// CONFIGURATION
// ======================================================

const CONFIGURATION_KEY =
    "softvann_configuration";


// ======================================================
// CONFIGURATION PAR DEFAUT
// ======================================================

const CONFIGURATION_DEFAUT = {

    rabais: {

        normal: 0,

        detail: 5,

        grossiste: 10

    }

};


// ======================================================
// RECUPERER CONFIGURATION
// ======================================================

export function getConfiguration() {

    const data =
        localStorage.getItem(
            CONFIGURATION_KEY
        );


    if (!data) {

        localStorage.setItem(
            CONFIGURATION_KEY,
            JSON.stringify(
                CONFIGURATION_DEFAUT
            )
        );


        return structuredClone(
            CONFIGURATION_DEFAUT
        );

    }


    try {

        const configuration =
            JSON.parse(data);


        return {

            ...CONFIGURATION_DEFAUT,

            ...configuration,

            rabais: {

                ...CONFIGURATION_DEFAUT.rabais,

                ...(configuration.rabais || {})

            }

        };

    }

    catch (error) {

        console.error(
            "Erreur configuration :",
            error
        );


        return structuredClone(
            CONFIGURATION_DEFAUT
        );

    }

}


// ======================================================
// ENREGISTRER CONFIGURATION
// ======================================================

export function saveConfiguration(
    configuration
) {

    localStorage.setItem(

        CONFIGURATION_KEY,

        JSON.stringify(
            configuration
        )

    );

}


// ======================================================
// MODIFIER BAREM RABAIS
// ======================================================

export function saveTauxRabais(
    typeClient,
    taux
) {

    const configuration =
        getConfiguration();


    configuration.rabais[typeClient] =
        Number(taux) || 0;


    saveConfiguration(
        configuration
    );


    return configuration;

}
