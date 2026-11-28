// =====================================================
// enteteBas.js
// Gestion RABE / REMISE
// =====================================================

import {
    getConfiguration
} from "../Donnees/Storage.js";


// =====================================================
// ETAT RABAIS
// =====================================================

let rabaisActuel = 0;

let typeClientActuel = "normal";


// =====================================================
// FORMAT MONEY
// =====================================================

function formatMoney(montant) {

    return Number(montant || 0)
        .toLocaleString(
            "fr-HT",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        ) + " HTG";

}


// =====================================================
// LIRE MONTANT DEPUIS ELEMENT
// =====================================================

function lireMontant(element) {

    if (!element) {

        return 0;

    }

    let valeur =
        element.textContent
            .replace("HTG", "")
            .replace(/\s/g, "")
            .trim();


    // Retire séparateurs de milliers
    // Exemple :
    // 1,500.00 -> 1500.00

    valeur =
        valeur.replace(
            /,/g,
            ""
        );


    return Number(valeur) || 0;

}


// =====================================================
// RECUPERER TOTAL VENTE
// =====================================================

function getTotalVente() {

    const totalElement =
        document.querySelector(
            ".js-total"
        );


    const total =
        lireMontant(
            totalElement
        );


    console.log(
        "TOTAL VENTE LU :",
        total
    );


    return total;

}


// =====================================================
// RECUPERER TAUX SELON TYPE CLIENT
// =====================================================

function getTauxRabais(typeClient) {

    const config =
        getConfiguration();


    if (
        !config ||
        !config.rabais
    ) {

        console.warn(
            "Configuration rabais pa jwenn."
        );

        return 0;

    }


    return Number(
        config.rabais[typeClient]
    ) || 0;

}


// =====================================================
// CALCULER RABAIS
// =====================================================

function calculerRabais() {

    const typeSelect =
        document.querySelector(
            "#typeClientRabais"
        );


    const tauxInput =
        document.querySelector(
            "#tauxRabe"
        );


    const montantElement =
        document.querySelector(
            "#montantRabeCalcule"
        );


    if (!typeSelect) {

        console.error(
            "#typeClientRabais pa jwenn."
        );

        return;

    }


    // =============================================
    // TYPE CLIENT
    // =============================================

    const typeClient =
        typeSelect.value;


    // =============================================
    // TAUX
    // =============================================

    const taux =
        getTauxRabais(
            typeClient
        );


    // =============================================
    // TOTAL
    // =============================================

    const total =
        getTotalVente();


    // =============================================
    // CALCUL
    // =============================================

    const montantRabais =
        total * taux / 100;


    // =============================================
    // SAUVEGARDE ETAT
    // =============================================

    rabaisActuel =
        montantRabais;


    typeClientActuel =
        typeClient;


    // =============================================
    // AFFICHAGE TAUX
    // =============================================

    if (tauxInput) {

        tauxInput.value =
            taux;

    }


    // =============================================
    // AFFICHAGE MONTANT
    // =============================================

    if (montantElement) {

        montantElement.textContent =
            formatMoney(
                montantRabais
            );

    }


    console.log(
        "RABAIS CALCULE :",
        {
            typeClient,
            taux,
            total,
            montantRabais
        }
    );

}


// =====================================================
// RECALCULER TOTAL
// =====================================================

function recalculerTotal() {

    const total =
        getTotalVente();


    const taxeElement =
        document.querySelector(
            ".js-taks"
        );


    const remiseElement =
        document.querySelector(
            ".js-remiz"
        );


    const rabeElement =
        document.querySelector(
            ".js-rabe"
        );


    const sousTotalElement =
        document.querySelector(
            ".js-sous-total"
        );


    const grandTotalElement =
        document.querySelector(
            ".js-grand-total"
        );


    // =============================================
    // TAXE
    // =============================================

    const taxe =
        lireMontant(
            taxeElement
        );


    // =============================================
    // REMISE
    // =============================================

    const remise =
        lireMontant(
            remiseElement
        );


    // =============================================
    // RABAIS
    // =============================================

    if (rabeElement) {

        rabeElement.textContent =
            formatMoney(
                rabaisActuel
            );

    }


    // =============================================
    // CALCUL
    // =============================================

    const sousTotal =
        total
        + taxe
        - remise;


    const grandTotal =
        Math.max(
            0,
            sousTotal - rabaisActuel
        );


    // =============================================
    // AFFICHAGE
    // =============================================

    if (sousTotalElement) {

        sousTotalElement.textContent =
            formatMoney(
                sousTotal
            );

    }


    if (grandTotalElement) {

        grandTotalElement.textContent =
            formatMoney(
                grandTotal
            );

    }


    console.log(
        "TOTAL RECALCULE :",
        {
            total,
            taxe,
            remise,
            rabaisActuel,
            sousTotal,
            grandTotal
        }
    );

}


// =====================================================
// APPLIQUER RABAIS
// =====================================================

function appliquerRabais() {

    // Recalculer une dernière fois
    // avant d'appliquer

    calculerRabais();


    // Mettre à jour les totaux

    recalculerTotal();


    // =============================================
    // FERMER MODAL
    // =============================================

    const modalElement =
        document.querySelector(
            "#modalRabe"
        );


    if (
        modalElement &&
        window.bootstrap
    ) {

        const modal =
            bootstrap.Modal.getOrCreateInstance(
                modalElement
            );


        modal.hide();

    }


    console.log(
        "RABAIS APPLIQUE :",
        {
            montant: rabaisActuel,
            typeClient: typeClientActuel
        }
    );

}


// =====================================================
// OUVRIR MODAL
// =====================================================

function ouvrirModalRabais() {

    const modalElement =
        document.querySelector(
            "#modalRabe"
        );


    if (!modalElement) {

        console.error(
            "#modalRabe pa jwenn."
        );

        return;

    }


    // Calculer rabais avant ouverture

    calculerRabais();


    // Ouvrir modal

    if (window.bootstrap) {

        const modal =
            bootstrap.Modal.getOrCreateInstance(
                modalElement
            );


        modal.show();

    } else {

        console.error(
            "Bootstrap pa chaje."
        );

    }

}


// =====================================================
// INITIALISATION
// =====================================================

function initialiserRabais() {

    const btnRabe =
        document.querySelector(
            "#btnRabe"
        );


    const typeClient =
        document.querySelector(
            "#typeClientRabais"
        );


    const btnConfirmer =
        document.querySelector(
            "#confirmerRabe"
        );


    // =============================================
    // BOUTON RABE
    // =============================================

    if (btnRabe) {

        btnRabe.addEventListener(

            "click",

            function () {

                ouvrirModalRabais();

            }

        );

    } else {

        console.error(
            "#btnRabe pa jwenn."
        );

    }


    // =============================================
    // CHANGEMENT TYPE CLIENT
    // =============================================

    if (typeClient) {

        typeClient.addEventListener(

            "change",

            function () {

                calculerRabais();

            }

        );

    } else {

        console.error(
            "#typeClientRabais pa jwenn."
        );

    }


    // =============================================
    // CONFIRMER RABE
    // =============================================

    if (btnConfirmer) {

        btnConfirmer.addEventListener(

            "click",

            function () {

                appliquerRabais();

            }

        );

    } else {

        console.error(
            "#confirmerRabe pa jwenn."
        );

    }


    console.log(
        "SYSTEME RABAIS INITIALISE."
    );

}


// =====================================================
// EXPORT
// =====================================================

export function getRabaisActuel() {

    return rabaisActuel;

}


export function getTypeClientRabais() {

    return typeClientActuel;

}


// =====================================================
// LANCEMENT
// =====================================================

document.addEventListener(

    "DOMContentLoaded",

    function () {

        initialiserRabais();

    }

);