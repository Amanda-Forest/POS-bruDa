

import {
    sauvegarde,
    initialiserSauvegarde
} from "../Views/Sauvegarde.js";

import { tableauDeBord } from "../Views/tableauDeBord.js";

import {
    headers
} from "./Headers.js";


import {
    vann,
    initialiserVann
} from "../Views/Vann.js";


import {
    configuration,
    initialiserConfiguration
} from "../Views/Configuration.js";


import {
    navigation
} from "../Pages/Navigation.js";


import {
    inventaire,
    initialiserInventaire
} from "../Views/Inventaire.js";


import {
    det
} from "../Views/Det.js";


import {
    initialiserDet
} from "../Pages/DetController.js";


import {
    kredi
} from "../Views/Kredi.js";


import {
    rapo
} from "../Views/Rapo.js";


import {
    rapoStock,
    initialiserRapoStock
} from "../Views/RapoStock.js";

import {
    remplirRapoDepuisBase,
    remplirRapoStockDepuisBase
} from "../Views/RapportsBase.js";


import {
    transactions,
    initialiserTransactions
} from "../Views/Transactions.js";


import {
    getUtilisateurConnecte
} from "../Donnees/ComptesStorage.js";


// ========================================
// DOM
// ========================================

const navigationElement =
    document.querySelector(
        ".navigation-js"
    );


const pageElement =
    document.querySelector(
        ".js-ajouteArticle"
    );


const containerElement =
    document.querySelector(
        ".js-container"
    );


// ========================================
// BAR CALCUL
//
// TOTAL / TAX / REMIZ / RABE / SOUS TOTAL
// ========================================

const barCalcul =
    document.querySelector(
        ".bar-calcul"
    );


// ========================================
// BAR ACTIONS VENTE
//
// RABE / KREDI / PEYE
// ========================================

const barActionsVente =
    document.querySelector(
        "#barActionsVente"
    );


// ========================================
// NAVIGATION
// ========================================

if (navigationElement) {

    navigationElement.innerHTML =
        navigation();

}


// ========================================
// NETTOYER LES PAGES
// ========================================

function nettoyerPages() {

    if (pageElement) {

        pageElement.innerHTML =
            "";

    }


    if (containerElement) {

        containerElement.innerHTML =
            "";

    }

}


// ========================================
// AFFICHER BARRES VENTE
//
// SELMAN SOU VANN
// ========================================

function afficherBarresVente() {

    // ==================================
    // BAR CALCUL
    // ==================================

    if (barCalcul) {

        barCalcul.classList.remove(
            "d-none"
        );

    }


    // ==================================
    // BAR ACTIONS
    // ==================================

    if (barActionsVente) {

        barActionsVente.classList.remove(
            "d-none"
        );

    }

}


// ========================================
// CACHER BARRES VENTE
//
// TOUT LÒT PAJ
// ========================================

function cacherBarresVente() {

    // ==================================
    // BAR CALCUL
    // ==================================

    if (barCalcul) {

        barCalcul.classList.add(
            "d-none"
        );

    }


    // ==================================
    // BAR ACTIONS
    // ==================================

    if (barActionsVente) {

        barActionsVente.classList.add(
            "d-none"
        );

    }

}


// ========================================
// VERIFIER ACCES
// ========================================

function utilisateurEstAdministrateur() {

    const utilisateur =
        getUtilisateurConnecte();


    return (
        utilisateur?.role ===
        "administrateur"
    );

}


// ========================================
// AFFICHER PAGE
// ========================================

export function afficherPage(page) {

    console.log(
        "AFFICHER PAGE :",
        page
    );


    // ==================================
    // VERIFICATION SECURITE
    // ==================================

    const pagesAdmin = [

        "inventaire",

        "rapo",

        "rapoStock",

        "transactions",

        "configuration",

        "sauvegarde",

        "tableauDeBord"

    ];


    if (
        pagesAdmin.includes(page) &&
        !utilisateurEstAdministrateur()
    ) {

        console.warn(
            "🔒 Accès refusé :",
            page
        );


        afficherMessageAcces();


        return;

    }


    // ==================================
    // NETTOYER
    // ==================================

    nettoyerPages();


    // ==================================
    // KACHE BAR VANN YO
    // ==================================

    cacherBarresVente();
    //====================================
    // BAKOP E RESTORE
    //================================

  // ==================================
// SAUVEGARDE / BACKUP / RESTORE
// ==================================

  // ==================================
// SAUVEGARDE / BACKUP / RESTORE
// ==================================

// if (page === "sauvegarde") {

//     const pageSauvegarde =
//         sauvegarde();

//     // Afficher le contenu dans le container principal
//     if (containerElement) {

//         containerElement.innerHTML =
//             pageSauvegarde.contenu;

//     }

//     // Initialiser les boutons et statistiques
//     initialiserSauvegarde();

//     return;

// }

  // ==================================
// yablo de Bod / BACKUP / RESTORE / Chart
// ==================================

if (page === "tableauDeBord") {

    const pagetableauDeBord =
        tableauDeBord();

    // Afficher le contenu dans le container principal
    if (containerElement) {

        containerElement.innerHTML =
            pagetableauDeBord.contenu;

    }

    // Initialiser les boutons et statistiques
   

    return;

}
    // ==================================
    // VANN
    // ==================================

    if (page === "vann") {

        // ==================================
        // CHARGE PAGE VANN
        // ==================================

        const pageVann =
            vann();


        // ==================================
        // HEADER
        //
        // headers() GEN INPUT RECHERCHE
        // ==================================

        if (containerElement) {

            containerElement.innerHTML =
                headers();

        }


        // ==================================
        // CONTENU VANN
        // ==================================

        if (pageElement) {

            pageElement.classList.add(
                "vente-page"
            );


            pageElement.innerHTML =
                pageVann.contenu;

        }


        // ==================================
        // AFFICHE BAR VENTE
        // ==================================

        afficherBarresVente();


        // ==================================
        // INITIALISER VANN
        // ==================================

        initialiserVann();


        return;

    }


    // ==================================
    // VERIFIER PAGE PRINCIPALE
    // ==================================

    if (!pageElement) {

        return;

    }


    // ==================================
    // RETIRER STYLE PAGE VENTE
    // ==================================

    pageElement.classList.remove(
        "vente-page"
    );


    // ==================================
    // INVENTAIRE
    // ==================================

    if (page === "inventaire") {

        pageElement.innerHTML =
            inventaire();


        initialiserInventaire();


        return;

    }


    // ==================================
    // DET
    // ==================================

    if (page === "det") {

        pageElement.innerHTML =
            det();


        initialiserDet();


        return;

    }


    // ==================================
    // TRANSACTIONS
    // ==================================

    if (page === "transactions") {

        pageElement.innerHTML =
            transactions();


        initialiserTransactions();


        return;

    }


    // ==================================
    // KREDI
    // ==================================

    if (page === "kredi") {

        pageElement.innerHTML =
            kredi();


        return;

    }


    // ==================================
    // RAPPORT
    // ==================================

    if (page === "rapo") {

        pageElement.innerHTML =
            rapo();

        remplirRapoDepuisBase();


        return;

    }


    // ==================================
    // RAPPORT STOCK
    // ==================================

    if (page === "rapoStock") {

        pageElement.innerHTML =
            rapoStock();


        initialiserRapoStock();

        remplirRapoStockDepuisBase();


        return;

    }


    // ==================================
    // CONFIGURATION
    // ==================================

    if (page === "configuration") {

        pageElement.innerHTML =
            configuration();


        initialiserConfiguration();


        return;

    }

}


// ========================================
// MESSAGE ACCES REFUSE
// ========================================

function afficherMessageAcces() {

    if (!pageElement) {

        return;

    }


    pageElement.innerHTML = `

        <div
            class="
                d-flex
                justify-content-center
                align-items-center
                p-5
            "
            style="
                min-height:300px;
            "
        >

            <div
                class="
                    alert
                    alert-warning
                    text-center
                    shadow-sm
                "
                style="
                    max-width:500px;
                "
            >

                <div
                    style="
                        font-size:40px;
                        margin-bottom:10px;
                    "
                >

                    🔒

                </div>


                <h5
                    class="fw-bold"
                >

                    Accès réservé

                </h5>


                <p
                    class="mb-0"
                >

                    Cette fonctionnalité est
                    réservée à l'administrateur.

                </p>

            </div>

        </div>

    `;

}


// ========================================
// CLICK MENU
// ========================================

document.addEventListener(
    "click",
    function (event) {

        const bouton =
            event.target.closest(
                "[data-page]"
            );


        if (!bouton) {

            return;

        }


        event.preventDefault();


        const page =
            bouton.dataset.page;


        // ==================================
        // VERIFICATION MENU ADMIN
        // ==================================

        const pagesAdmin = [

            "inventaire",

            "rapo",

            "rapoStock",

            "transactions",

            "configuration"

        ];


        if (
            pagesAdmin.includes(page) &&
            !utilisateurEstAdministrateur()
        ) {

            afficherMessageAcces();


            return;

        }


        // ==================================
        // OUVRIR PAGE
        // ==================================

        afficherPage(
            page
        );

    }
);


// ========================================
// PAGE PAR DEFAUT
// ========================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        afficherPage(
            "vann"
        );

    }
);

