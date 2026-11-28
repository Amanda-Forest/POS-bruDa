
// ======================================================
// NAVIGATION.JS
// MENU SELON TYPE DE COMPTE
// VERSION RESPONSIVE
// ======================================================

import {
    getUtilisateurConnecte
} from "../Donnees/ComptesStorage.js";


// ======================================================
// NAVIGATION
// ======================================================

export function navigation() {

    const utilisateur =
        getUtilisateurConnecte();


    const role =
        utilisateur?.role
        ??
        "caissier";


    const estCaissier =
        role === "caissier";


    // ==================================================
    // CLASS MENU INACTIF
    // ==================================================

    const classeInactif =
        estCaissier
            ? "menu-inactif"
            : "";


    // ==================================================
    // MENU COMPLET
    // ==================================================

    return `

        <style>

            /* ========================================== */
            /* NAVIGATION RESPONSIVE */
            /* ========================================== */

            .navbar-nav {

                display: flex !important;

                flex-direction: row !important;

                flex-wrap: wrap !important;

                align-items: stretch;

                width: 100%;

                max-width: 100%;

                overflow: visible;

            }


            .navbar-nav .nav-item {

                flex: 0 0 auto;

                min-width: 0;

            }


            /* ========================================== */
            /* MENU BOX */
            /* ========================================== */

            .navbar-nav .menu-box {

                display: flex;

                align-items: center;

                justify-content: center;

                white-space: nowrap;

                padding: 12px 28px !important;

                min-height: 46px;

                font-size: 14px;

            }


            /* ========================================== */
            /* MENU INACTIF POUR CAISSIER */
            /* ========================================== */

            .menu-inactif {

                opacity: 0.45;

                cursor: not-allowed !important;

                filter: grayscale(70%);

            }


            .menu-inactif:hover {

                opacity: 0.45;

            }


            /* ========================================== */
            /* LAPTOP / PETIT ECRAN */
            /* ========================================== */

            @media (max-width: 1400px) {

                .navbar-nav .menu-box {

                    padding-left: 20px !important;

                    padding-right: 20px !important;

                    font-size: 13px;

                }

            }


            /* ========================================== */
            /* LAPTOP 13 POUCES ENVIRON */
            /* ========================================== */

            @media (max-width: 1200px) {

                .navbar-nav {

                    flex-wrap: wrap !important;

                }


                .navbar-nav .menu-box {

                    padding-left: 15px !important;

                    padding-right: 15px !important;

                    font-size: 12px;

                    min-height: 42px;

                }

            }


            /* ========================================== */
            /* TABLETTE */
            /* ========================================== */

            @media (max-width: 992px) {

                .navbar-nav .nav-item {

                    flex: 1 1 auto;

                }


                .navbar-nav .menu-box {

                    width: 100%;

                    padding: 10px 12px !important;

                    border-radius: 8px !important;

                    margin: 2px;

                }

            }


            /* ========================================== */
            /* MOBILE */
            /* ========================================== */

            @media (max-width: 576px) {

                .navbar-nav {

                    flex-direction: column !important;

                    width: 100%;

                }


                .navbar-nav .nav-item {

                    width: 100%;

                }


                .navbar-nav .menu-box {

                    width: 100%;

                    font-size: 14px;

                    justify-content: flex-start;

                    padding-left: 20px !important;

                    border-radius: 8px !important;

                }

            }


            /* ========================================== */
            /* EVITE HORIZONTAL SCROLL */
            /* ========================================== */

            html,
            body {

                max-width: 100%;

                overflow-x: hidden;

            }

        </style>


        <!-- ========================================== -->
        <!-- VANN -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-primary
                    fw-bold
                    text-white
                "
                href="#"
                data-page="vann"
            >

                VANN

            </a>

        </li>


        <!-- ========================================== -->
        <!-- ENVANTE -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-danger
                    fw-bold
                    text-white
                    ${classeInactif}
                "
                href="#"
                data-page="inventaire"
                data-admin-only="true"
            >

                ENVANTE

                ${
                    estCaissier
                        ? " 🔒"
                        : ""
                }

            </a>

        </li>


        <!-- ========================================== -->
        <!-- DET -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-warning
                    fw-bold
                    text-white
                "
                href="#"
                data-page="det"
            >

                DET

            </a>

        </li>


        <!-- ========================================== -->
        <!-- TABLEAU DE BORD -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-info
                    fw-bold
                    text-white
                "
                href="#"
                data-page="tableauDeBord"
            >

                TABLEAU DE BORD

            </a>

        </li>


        <!-- ========================================== -->
        <!-- RAPPORT -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-success
                    fw-bold
                    text-white
                    ${classeInactif}
                "
                href="#"
                data-page="rapo"
                data-admin-only="true"
            >

                RAPO

                ${
                    estCaissier
                        ? " 🔒"
                        : ""
                }

            </a>

        </li>


        <!-- ========================================== -->
        <!-- TRANSACTIONS -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-dark
                    fw-bold
                    text-white
                    ${classeInactif}
                "
                href="#"
                data-page="transactions"
                data-admin-only="true"
            >

                TRANSACTIONS

                ${
                    estCaissier
                        ? " 🔒"
                        : ""
                }

            </a>

        </li>


        <!-- ========================================== -->
        <!-- CONFIGURATION -->
        <!-- ========================================== -->

        <li class="nav-item">

            <a
                class="
                    nav-link
                    menu-box
                    bg-secondary
                    fw-bold
                    text-white
                    ${classeInactif}
                "
                href="#"
                data-page="configuration"
                data-admin-only="true"
            >

                CONFIGURATION

                ${
                    estCaissier
                        ? " 🔒"
                        : ""
                }

            </a>

        </li>

    `;

}

