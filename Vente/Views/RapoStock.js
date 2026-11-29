import {
    getProducts
} from "../Donnees/Storage.js";

import {
    remplirRapoStockDepuisBase
} from "./RapportsBase.js";


import {
    getStockMovements
} from "../Donnees/StockMouvements.js";


// ======================================================
// FORMAT MONEY
// ======================================================

function formatMoney(
    valeur
) {

    return new Intl.NumberFormat(
        "fr-FR"
    ).format(
        Number(valeur || 0)
    );

}


// ======================================================
// FORMAT DATE
// ======================================================

function formatDate(
    date
) {

    if (!date) {

        return "-";

    }


    return new Date(
        date
    ).toLocaleString(
        "fr-FR"
    );

}


// ======================================================
// TYPE MOUVEMENT
// ======================================================

function afficherType(
    type
) {

    switch (type) {

        case "ADD_STOCK":

            return `
                <span class="badge bg-success">
                    ENTRÉE
                </span>
            `;


        case "SALE":

            return `
                <span class="badge bg-danger">
                    VENTE
                </span>
            `;


        case "RETURN":

            return `
                <span class="badge bg-primary">
                    RETOUR
                </span>
            `;


        case "ADJUSTMENT":

            return `
                <span class="badge bg-warning text-dark">
                    AJUSTEMENT
                </span>
            `;


        default:

            return `
                <span class="badge bg-secondary">
                    ${type}
                </span>
            `;

    }

}


// ======================================================
// RAPO STOCK
// ======================================================

export function rapoStock() {

    return `

        <div
            class="container-fluid py-3"
        >

            <!-- ================================= -->
            <!-- ENTETE -->
            <!-- ================================= -->

            <div
                class="d-flex
                       justify-content-between
                       align-items-center
                       mb-4"
            >

                <div>

                    <h4
                        class="fw-bold
                               text-primary
                               mb-1"
                    >
                        RAPÒ STOCK
                    </h4>

                    <small
                        class="text-muted"
                    >
                        Stock actuel ak istorik mouvman
                    </small>

                </div>


                <button
                    class="btn btn-primary"
                    id="btnActualiserRapoStock"
                >
                    Actualiser
                </button>

            </div>


            <!-- ================================= -->
            <!-- STATISTIQUES -->
            <!-- ================================= -->

            <div
                class="row g-3 mb-4"
            >

                <div class="col-md-3">

                    <div
                        class="card
                               shadow-sm
                               border-0"
                    >

                        <div
                            class="card-body"
                        >

                            <small
                                class="text-muted"
                            >
                                PRODUITS
                            </small>

                            <h3
                                class="fw-bold
                                       text-primary
                                       mb-0"
                                id="totalProduitsStock"
                            >
                                0
                            </h3>

                        </div>

                    </div>

                </div>


                <div class="col-md-3">

                    <div
                        class="card
                               shadow-sm
                               border-0"
                    >

                        <div
                            class="card-body"
                        >

                            <small
                                class="text-muted"
                            >
                                STOCK TOTAL
                            </small>

                            <h3
                                class="fw-bold
                                       text-success
                                       mb-0"
                                id="totalQuantiteStock"
                            >
                                0
                            </h3>

                        </div>

                    </div>

                </div>


                <div class="col-md-3">

                    <div
                        class="card
                               shadow-sm
                               border-0"
                    >

                        <div
                            class="card-body"
                        >

                            <small
                                class="text-muted"
                            >
                                ENTRÉES
                            </small>

                            <h3
                                class="fw-bold
                                       text-success
                                       mb-0"
                                id="totalEntreesStock"
                            >
                                0
                            </h3>

                        </div>

                    </div>

                </div>


                <div class="col-md-3">

                    <div
                        class="card
                               shadow-sm
                               border-0"
                    >

                        <div
                            class="card-body"
                        >

                            <small
                                class="text-muted"
                            >
                                SORTIES
                            </small>

                            <h3
                                class="fw-bold
                                       text-danger
                                       mb-0"
                                id="totalSortiesStock"
                            >
                                0
                            </h3>

                        </div>

                    </div>

                </div>

            </div>


            <!-- ================================= -->
            <!-- STOCK ACTUEL -->
            <!-- ================================= -->

            <div
                class="card
                       shadow-sm
                       mb-4"
            >

                <div
                    class="card-header
                           bg-primary
                           text-white
                           fw-bold"
                >
                    STOCK ACTUEL
                </div>


                <div
                    class="card-body"
                >

                    <div
                        class="table-responsive"
                    >

                        <table
                            class="table
                                   table-bordered
                                   table-hover
                                   align-middle"
                        >

                            <thead
                                class="table-dark"
                            >

                                <tr>

                                    <th>#</th>

                                    <th>CODE</th>

                                    <th>PRODUIT</th>

                                    <th>PRIX</th>

                                    <th>STOCK</th>

                                    <th>VALEUR STOCK</th>

                                </tr>

                            </thead>


                            <tbody
                                id="tableStockActuel"
                            >
                            </tbody>

                        </table>

                    </div>

                </div>

            </div>


            <!-- ================================= -->
            <!-- HISTORIQUE -->
            <!-- ================================= -->

            <div
                class="card
                       shadow-sm"
            >

                <div
                    class="card-header
                           bg-dark
                           text-white
                           fw-bold"
                >
                    HISTORIQUE DES MOUVEMENTS
                </div>


                <div
                    class="card-body"
                >

                    <div
                        class="table-responsive"
                    >

                        <table
                            class="table
                                   table-bordered
                                   table-hover
                                   align-middle"
                        >

                            <thead
                                class="table-dark"
                            >

                                <tr>

                                    <th>DATE</th>

                                    <th>CODE</th>

                                    <th>PRODUIT</th>

                                    <th>TYPE</th>

                                    <th>QUANTITÉ</th>

                                    <th>AVANT</th>

                                    <th>APRÈS</th>

                                    <th>MOTIF</th>

                                </tr>

                            </thead>


                            <tbody
                                id="tableHistoriqueStock"
                            >
                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

        </div>

    `;

}


// ======================================================
// INITIALISATION
// ======================================================

export function initialiserRapoStock() {

    afficherStockActuel();

    afficherHistoriqueStock();

    afficherStatistiques();


    const bouton =
        document.querySelector(
            "#btnActualiserRapoStock"
        );


    if (bouton) {

        bouton.addEventListener(
            "click",
            () => {

                afficherStockActuel();

                afficherHistoriqueStock();

                afficherStatistiques();

                remplirRapoStockDepuisBase();

            }
        );

    }

}


// ======================================================
// STOCK ACTUEL
// ======================================================

function afficherStockActuel() {

    const products =
        getProducts();


    const tbody =
        document.querySelector(
            "#tableStockActuel"
        );


    if (!tbody) {

        return;

    }


    if (
        !products ||
        products.length === 0
    ) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="6"
                    class="text-center
                           text-muted
                           py-4"
                >
                    Aucun produit.
                </td>

            </tr>

        `;

        return;

    }


    tbody.innerHTML =
        products
            .map(
                (produit, index) => {

                    const stock =
                        Number(
                            produit.kantiteStok || 0
                        );


                    const prix =
                        Number(
                            produit.prixInite || 0
                        );


                    const valeur =
                        stock * prix;


                    return `

                        <tr>

                            <td>
                                ${index + 1}
                            </td>

                            <td>

                                <span
                                    class="badge
                                           bg-secondary"
                                >
                                    ${produit.kod || "-"}
                                </span>

                            </td>

                            <td
                                class="fw-semibold"
                            >
                                ${produit.deskripsyon}
                            </td>

                            <td>
                                ${formatMoney(prix)}
                                HTG
                            </td>

                            <td>

                                <span
                                    class="badge
                                           ${
                                               stock <= 0
                                                   ? "bg-danger"
                                                   : "bg-primary"
                                           }"
                                >
                                    ${stock}
                                </span>

                            </td>

                            <td
                                class="fw-bold"
                            >
                                ${formatMoney(valeur)}
                                HTG
                            </td>

                        </tr>

                    `;

                }
            )
            .join("");

}


// ======================================================
// HISTORIQUE
// ======================================================

function afficherHistoriqueStock() {

    const mouvements =
        getStockMovements();


    const tbody =
        document.querySelector(
            "#tableHistoriqueStock"
        );


    if (!tbody) {

        return;

    }


    if (
        !mouvements ||
        mouvements.length === 0
    ) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="8"
                    class="text-center
                           text-muted
                           py-4"
                >
                    Aucun mouvement de stock.
                </td>

            </tr>

        `;

        return;

    }


    tbody.innerHTML =
        mouvements
            .map(
                mouvement => {

                    const quantity =
                        Number(
                            mouvement.quantity || 0
                        );


                    const classe =
                        quantity > 0
                            ? "text-success"
                            : "text-danger";


                    const signe =
                        quantity > 0
                            ? "+"
                            : "";


                    return `

                        <tr>

                            <td>
                                ${formatDate(
                                    mouvement.date
                                )}
                            </td>

                            <td>
                                ${mouvement.kod || "-"}
                            </td>

                            <td
                                class="fw-semibold"
                            >
                                ${mouvement.deskripsyon}
                            </td>

                            <td>
                                ${afficherType(
                                    mouvement.type
                                )}
                            </td>

                            <td
                                class="fw-bold ${classe}"
                            >
                                ${signe}${quantity}
                            </td>

                            <td>
                                ${mouvement.stockAvant}
                            </td>

                            <td>
                                ${mouvement.stockApres}
                            </td>

                            <td>
                                ${mouvement.motif || "-"}
                            </td>

                        </tr>

                    `;

                }
            )
            .join("");

}


// ======================================================
// STATISTIQUES
// ======================================================

function afficherStatistiques() {

    const products =
        getProducts();


    const mouvements =
        getStockMovements();


    // ==================================================
    // TOTAL PRODUITS
    // ==================================================

    const totalProduits =
        products.length;


    // ==================================================
    // STOCK TOTAL
    // ==================================================

    const totalStock =
        products.reduce(
            (
                total,
                produit
            ) => {

                return total +
                    Number(
                        produit.kantiteStok || 0
                    );

            },
            0
        );


    // ==================================================
    // ENTREES
    // ==================================================

    const totalEntrees =
        mouvements
            .filter(
                m =>
                    Number(m.quantity) > 0
            )
            .reduce(
                (
                    total,
                    m
                ) => {

                    return total +
                        Number(
                            m.quantity
                        );

                },
                0
            );


    // ==================================================
    // SORTIES
    // ==================================================

    const totalSorties =
        mouvements
            .filter(
                m =>
                    Number(m.quantity) < 0
            )
            .reduce(
                (
                    total,
                    m
                ) => {

                    return total +
                        Math.abs(
                            Number(
                                m.quantity
                            )
                        );

                },
                0
            );


    // ==================================================
    // DOM
    // ==================================================

    const produitsElement =
        document.querySelector(
            "#totalProduitsStock"
        );


    const stockElement =
        document.querySelector(
            "#totalQuantiteStock"
        );


    const entreesElement =
        document.querySelector(
            "#totalEntreesStock"
        );


    const sortiesElement =
        document.querySelector(
            "#totalSortiesStock"
        );


    if (produitsElement) {

        produitsElement.textContent =
            totalProduits;

    }


    if (stockElement) {

        stockElement.textContent =
            totalStock;

    }


    if (entreesElement) {

        entreesElement.textContent =
            totalEntrees;

    }


    if (sortiesElement) {

        sortiesElement.textContent =
            totalSorties;

    }

}