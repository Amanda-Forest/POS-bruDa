// ===========================================================
// VENTE / VIEWS / TABLEAU DE BORD
// ===========================================================


import {
    telechargerBackup,
    restaurerBackup,
    getStatistiquesBackup,
    formatTailleOctets,
    getDernierBackup
} from "../Donnees/backup.js";

import {
    headers
} from "../controllers/Headers.js";

import {
    getProducts,
    getTransactions,
    getClients,
    getPaiements,
    estTransactionValide
} from "../Donnees/Storage.js";

import { notify } from "../controllers/Notifications.js";

import {
    apiDisponible,
    appeler
} from "../Donnees/posApi.js";

import {
    chargerTransactionsBase
} from "../Donnees/ventesBase.js";


// ===========================================================
// CONSTANTES
// ===========================================================

const TRANSACTIONS_KEY = "softvann_transactions";
const PRODUCTS_KEY = "softvann_products";
const CLIENTS_KEY = "softvann_clients";
const PAIEMENTS_KEY = "softvann_paiements";


// ===========================================================
// REFERENCE GRAPHIQUE
// ===========================================================

let graphiqueVentesInstance = null;


// ===========================================================
// DASHBOARD PRINCIPAL
// ===========================================================

export function tableauDeBord() {

    console.log("📊 tableauDeBord() appelée");

    return {

        header: headers(),

        contenu: `

        <div class="container-fluid dashboard-softvann">

            <!-- ======================================
                 TITRE
            ======================================= -->

            <div class="dashboard-title mb-4">

                <div>

                    <h2>
                        Tableau de bord
                    </h2>

                    <p>
                        Vue générale de votre entreprise
                    </p>

                </div>

                <div class="dashboard-date">

                    <i class="bi bi-calendar3"></i>

                    <span id="dashboardDate">
                        Aujourd'hui
                    </span>

                </div>

            </div>


            <!-- ======================================
                 CARTES STATISTIQUES
            ======================================= -->

            <div class="row g-4 mb-4">

                <!-- CHIFFRE AFFAIRES -->

                <div class="col-xl-3 col-md-6">

                    <div class="dashboard-card stat-card">

                        <div>

                            <div class="stat-title">
                                CHIFFRE D'AFFAIRES
                            </div>

                            <div
                                class="stat-value text-primary"
                                id="dashChiffreAffaires"
                            >
                                0 HTG
                            </div>

                            <div class="stat-footer">

                                <span class="badge bg-success-subtle text-success">

                                    <i class="bi bi-arrow-up"></i>

                                    Total

                                </span>

                                <span>
                                    Toutes les ventes
                                </span>

                            </div>

                        </div>

                        <div class="stat-icon bg-primary">

                            <i class="bi bi-currency-dollar"></i>

                        </div>

                    </div>

                </div>


                <!-- VENTES AUJOURD'HUI -->

                <div class="col-xl-3 col-md-6">

                    <div class="dashboard-card stat-card">

                        <div>

                            <div class="stat-title">
                                VENTES AUJOURD'HUI
                            </div>

                            <div
                                class="stat-value text-success"
                                id="dashVentesAujourdHui"
                            >
                                0 HTG
                            </div>

                            <div class="stat-footer">

                                <span id="dashTransactionsJour">
                                    0 transaction
                                </span>

                            </div>

                        </div>

                        <div class="stat-icon bg-success">

                            <i class="bi bi-cart-check"></i>

                        </div>

                    </div>

                </div>


                <!-- BENEFICE -->

                <div class="col-xl-3 col-md-6">

                    <div class="dashboard-card stat-card">

                        <div>

                            <div class="stat-title">
                                BÉNÉFICE NET
                            </div>

                            <div
                                class="stat-value text-purple"
                                id="dashBenefice"
                            >
                                0 HTG
                            </div>

                            <div class="stat-footer">

                                <span>
                                    Bénéfice réel enregistré
                                </span>

                            </div>

                        </div>

                        <div class="stat-icon bg-purple">

                            <i class="bi bi-graph-up-arrow"></i>

                        </div>

                    </div>

                </div>


                <!-- PRODUITS -->

                <div class="col-xl-3 col-md-6">

                    <div class="dashboard-card stat-card">

                        <div>

                            <div class="stat-title">
                                PRODUITS EN STOCK
                            </div>

                            <div
                                class="stat-value text-warning"
                                id="dashProduitsStock"
                            >
                                0
                            </div>

                            <div class="stat-footer">

                                <span id="dashStockNormal">
                                    0 en stock normal
                                </span>

                            </div>

                        </div>

                        <div class="stat-icon bg-warning">

                            <i class="bi bi-box-seam"></i>

                        </div>

                    </div>

                </div>

            </div>


            <!-- ======================================
                 GRAPH + PRODUITS PLUS VENDUS
            ======================================= -->

            <div class="row g-4 mb-4">

                <!-- GRAPH -->

                <div class="col-xl-7">

                    <div class="dashboard-panel h-100">

                        <div class="panel-header">

                            <h5>

                                <i class="bi bi-bar-chart-fill"></i>

                                ÉVOLUTION DES VENTES

                            </h5>

                            <select
                                class="form-select form-select-sm dashboard-select"
                                id="periodeGraphique"
                            >

                                <option value="annee">
                                    Cette année
                                </option>

                                <option value="6mois">
                                    6 derniers mois
                                </option>

                                <option value="30jours">
                                    30 derniers jours
                                </option>

                            </select>

                        </div>

                        <div class="chart-container">

                            <canvas id="graphiqueVentes"></canvas>

                        </div>

                    </div>

                </div>


                <!-- PRODUITS PLUS VENDUS -->

                <div class="col-xl-5">

                    <div class="dashboard-panel h-100">

                        <div class="panel-header">

                            <h5>

                                <i class="bi bi-trophy-fill text-warning"></i>

                                PRODUITS LES PLUS VENDUS

                            </h5>

                            <span class="small text-muted">
                                Ce mois
                            </span>

                        </div>

                        <div class="table-responsive">

                            <table class="table dashboard-table">

                                <thead>

                                    <tr>

                                        <th>#</th>

                                        <th>Produit</th>

                                        <th>Quantité</th>

                                        <th>Ventes</th>

                                    </tr>

                                </thead>

                                <tbody id="listeProduitsVendus">

                                    <tr>

                                        <td
                                            colspan="4"
                                            class="text-center text-muted py-4"
                                        >
                                            Chargement...
                                        </td>

                                    </tr>

                                </tbody>

                            </table>

                        </div>

                    </div>

                </div>

            </div>


            <!-- ======================================
                 CREDIT / STOCK / BACKUP
            ======================================= -->

            <div class="row g-4 mb-4">

                <!-- CREDIT -->

                <div class="col-xl-4">

                    <div class="dashboard-panel dashboard-credit h-100">

                        <div class="panel-header">

                            <h5>

                                <span class="mini-icon purple">

                                    <i class="bi bi-people-fill"></i>

                                </span>

                                SITUATION DES CRÉDITS

                            </h5>

                        </div>

                        <div class="credit-line">

                            <span>
                                Total crédit accordé
                            </span>

                            <strong
                                class="text-purple"
                                id="dashTotalCredit"
                            >
                                0 HTG
                            </strong>

                        </div>

                        <div class="credit-line">

                            <span>
                                Montant récupéré
                            </span>

                            <strong
                                class="text-success"
                                id="dashCreditRecupere"
                            >
                                0 HTG
                            </strong>

                        </div>

                        <hr>

                        <div class="credit-line">

                            <strong>
                                Reste à récupérer
                            </strong>

                            <strong
                                class="text-danger"
                                id="dashResteCredit"
                            >
                                0 HTG
                            </strong>

                        </div>

                        <div class="credit-alert">

                            <i class="bi bi-exclamation-triangle-fill"></i>

                            <span id="dashClientsImpaye">
                                0 client avec solde impayé
                            </span>

                        </div>

                        <button
                            class="btn btn-purple w-100 mt-3"
                            id="btnVoirCreditsDashboard"
                        >

                            <i class="bi bi-eye"></i>

                            Voir les crédits

                        </button>

                    </div>

                </div>


                <!-- STOCK -->

                <div class="col-xl-4">

                    <div class="dashboard-panel h-100">

                        <div class="panel-header">

                            <h5>

                                <span class="mini-icon blue">

                                    <i class="bi bi-box-seam-fill"></i>

                                </span>

                                ÉTAT DU STOCK

                            </h5>

                        </div>

                        <div class="stock-line">

                            <div>

                                <span class="stock-dot green"></span>

                                Stock normal

                            </div>

                            <strong
                                class="text-success"
                                id="dashStockNormalNombre"
                            >
                                0 produits
                            </strong>

                        </div>

                        <div class="stock-line">

                            <div>

                                <span class="stock-dot orange"></span>

                                Stock faible

                            </div>

                            <strong
                                class="text-warning"
                                id="dashStockFaible"
                            >
                                0 produits
                            </strong>

                        </div>

                        <div class="stock-line">

                            <div>

                                <span class="stock-dot red"></span>

                                Rupture de stock

                            </div>

                            <strong
                                class="text-danger"
                                id="dashRuptureStock"
                            >
                                0 produits
                            </strong>

                        </div>

                        <button
                            class="btn btn-primary w-100 mt-4"
                            id="btnVoirInventaireDashboard"
                        >

                            <i class="bi bi-boxes"></i>

                            Voir l'inventaire

                        </button>

                    </div>

                </div>


                <!-- BACKUP -->

                <div class="col-xl-4">

                    <div class="dashboard-panel backup-panel h-100">

                        <div class="panel-header">

                            <h5>

                                <span class="mini-icon green">

                                    <i class="bi bi-shield-check"></i>

                                </span>

                                SAUVEGARDE ET RESTAURATION

                            </h5>

                        </div>

                        <div
                            class="backup-status"
                            id="dashBackupStatut"
                        >

                            <i class="bi bi-check-circle-fill"></i>

                            <strong>
                                Données protégées
                            </strong>

                        </div>

                        <div class="backup-info">

                            <span>
                                Dernière sauvegarde
                            </span>

                            <strong id="dashDernierBackup">
                                Aucune
                            </strong>

                        </div>

                        <div class="backup-info">

                            <span>
                                Taille de la sauvegarde
                            </span>

                            <strong id="dashTailleBackup">
                                0 MB
                            </strong>

                        </div>

                        <div class="backup-info">

                            <span>
                                Sauvegarde automatique
                            </span>

                            <span class="badge bg-success">
                                Activée
                            </span>

                        </div>

                        <div class="backup-buttons">

                            <button
                                class="btn btn-success"
                                id="btnBackupRapide"
                            >

                                <i class="bi bi-cloud-arrow-down"></i>

                                Créer backup

                            </button>

                            <button
                                class="btn btn-primary"
                                id="btnRestaurerRapide"
                            >

                                <i class="bi bi-arrow-counterclockwise"></i>

                                Restaurer

                            </button>

                        </div>

                    </div>

                </div>

            </div>


            <!-- ======================================
                 ACTIVITES / RESUME
            ======================================= -->

            <div class="row g-4">

                <!-- ACTIVITES -->

                <div class="col-xl-7">

                    <div class="dashboard-panel">

                        <div class="panel-header">

                            <h5>

                                <i class="bi bi-clock-history"></i>

                                ACTIVITÉS RÉCENTES

                            </h5>

                        </div>

                        <div id="listeActivites">

                            <div class="text-center text-muted py-4">

                                Aucune activité récente

                            </div>

                        </div>

                    </div>

                </div>


                <!-- RESUME -->

                <div class="col-xl-5">

                    <div class="dashboard-panel">

                        <div class="panel-header">

                            <h5>

                                <i class="bi bi-lightning-fill text-warning"></i>

                                RÉSUMÉ RAPIDE

                            </h5>

                        </div>

                        <div class="resume-grid">

                            <div class="resume-item">

                                <span>
                                    Panier moyen
                                </span>

                                <strong
                                    id="dashPanierMoyen"
                                    class="text-primary"
                                >
                                    0 HTG
                                </strong>

                            </div>

                            <div class="resume-item">

                                <span>
                                    Transactions aujourd'hui
                                </span>

                                <strong
                                    id="dashTransactionsResume"
                                    class="text-success"
                                >
                                    0
                                </strong>

                            </div>

                            <div class="resume-item">

                                <span>
                                    Nouveaux clients
                                </span>

                                <strong
                                    id="dashNouveauxClients"
                                    class="text-purple"
                                >
                                    0
                                </strong>

                            </div>

                            <div class="resume-item">

                                <span>
                                    Produits vendus
                                </span>

                                <strong
                                    id="dashProduitsVendus"
                                    class="text-warning"
                                >
                                    0
                                </strong>

                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>


        <style>

        .dashboard-softvann {
            padding:25px;
            background:#f5f7fb;
            min-height:100vh;
        }

        .dashboard-title {
            display:flex;
            justify-content:space-between;
            align-items:center;
        }

        .dashboard-title h2 {
            font-weight:700;
            margin:0;
            color:#1f2937;
            text-transform:uppercase;
            font-size:24px;
        }

        .dashboard-title p {
            margin:5px 0 0;
            color:#6b7280;
        }

        .dashboard-date {
            background:white;
            padding:10px 16px;
            border-radius:10px;
            box-shadow:0 2px 8px rgba(0,0,0,.06);
            color:#374151;
            font-size:14px;
        }

        .dashboard-card {
            background:white;
            border-radius:14px;
            padding:20px;
            min-height:155px;
            box-shadow:0 3px 12px rgba(0,0,0,.06);
            display:flex;
            justify-content:space-between;
            align-items:flex-start;
            border:1px solid #edf0f5;
        }

        .stat-title {
            font-size:13px;
            font-weight:700;
            color:#475569;
            margin-bottom:12px;
        }

        .stat-value {
            font-size:29px;
            font-weight:800;
            margin-bottom:12px;
        }

        .stat-footer {
            font-size:13px;
            color:#64748b;
            display:flex;
            gap:8px;
            align-items:center;
        }

        .stat-icon {
            width:52px;
            height:52px;
            border-radius:50%;
            display:flex;
            justify-content:center;
            align-items:center;
            color:white;
            font-size:24px;
            box-shadow:0 5px 15px rgba(0,0,0,.15);
        }

        .bg-purple {
            background:#6f42c1;
        }

        .text-purple {
            color:#6f42c1 !important;
        }

        .dashboard-panel {
            background:white;
            border-radius:14px;
            padding:20px;
            box-shadow:0 3px 12px rgba(0,0,0,.06);
            border:1px solid #edf0f5;
        }

        .panel-header {
            display:flex;
            justify-content:space-between;
            align-items:center;
            margin-bottom:20px;
        }

        .panel-header h5 {
            margin:0;
            font-size:15px;
            font-weight:700;
            color:#374151;
        }

        .dashboard-select {
            width:160px;
        }

        .chart-container {
            height:280px;
            width:100%;
            position:relative;
        }

        .chart-container canvas {
            width:100% !important;
            height:100% !important;
        }

        .dashboard-table {
            margin:0;
        }

        .dashboard-table thead {
            color:#64748b;
            font-size:13px;
        }

        .dashboard-table tbody tr {
            vertical-align:middle;
        }

        .dashboard-table td {
            padding:12px 8px;
        }

        .mini-icon {
            display:inline-flex;
            width:38px;
            height:38px;
            align-items:center;
            justify-content:center;
            border-radius:50%;
            margin-right:8px;
            color:white;
        }

        .mini-icon.purple {
            background:#6f42c1;
        }

        .mini-icon.blue {
            background:#0d6efd;
        }

        .mini-icon.green {
            background:#198754;
        }

        .credit-line {
            display:flex;
            justify-content:space-between;
            padding:10px 0;
            color:#475569;
        }

        .credit-alert {
            margin-top:15px;
            color:#d97706;
            font-size:14px;
        }

        .btn-purple {
            background:#6f42c1;
            color:white;
            border:none;
        }

        .btn-purple:hover {
            background:#59359c;
            color:white;
        }

        .stock-line {
            display:flex;
            justify-content:space-between;
            padding:15px 0;
            border-bottom:1px solid #f1f5f9;
        }

        .stock-dot {
            width:10px;
            height:10px;
            display:inline-block;
            border-radius:50%;
            margin-right:8px;
        }

        .stock-dot.green {
            background:#198754;
        }

        .stock-dot.orange {
            background:#fd7e14;
        }

        .stock-dot.red {
            background:#dc3545;
        }

        .backup-status {
            background:#e8f5ee;
            color:#198754;
            padding:12px;
            border-radius:8px;
            margin-bottom:15px;
        }

        .backup-status.warning {
            background:#fff3cd;
            color:#856404;
        }

        .backup-info {
            display:flex;
            justify-content:space-between;
            padding:8px 0;
            font-size:14px;
            color:#475569;
        }

        .backup-buttons {
            display:flex;
            gap:10px;
            margin-top:15px;
        }

        .backup-buttons button {
            flex:1;
            font-size:13px;
        }

        .activite-item {
            display:grid;
            grid-template-columns:40px 1fr auto;
            align-items:center;
            gap:12px;
            padding:12px 0;
            border-bottom:1px solid #f1f5f9;
        }

        .activite-icon {
            width:35px;
            height:35px;
            border-radius:8px;
            display:flex;
            align-items:center;
            justify-content:center;
            background:#eef4ff;
            color:#0d6efd;
        }

        .activite-title {
            font-weight:600;
            font-size:14px;
        }

        .activite-date {
            font-size:12px;
            color:#64748b;
        }

        .resume-grid {
            display:grid;
            grid-template-columns:repeat(4,1fr);
            gap:10px;
        }

        .resume-item {
            text-align:center;
            padding:15px 8px;
            border-right:1px solid #e5e7eb;
        }

        .resume-item:last-child {
            border-right:none;
        }

        .resume-item span {
            display:block;
            font-size:12px;
            color:#64748b;
            min-height:38px;
        }

        .resume-item strong {
            font-size:18px;
            font-weight:700;
        }

        @media(max-width:768px) {

            .dashboard-softvann {
                padding:15px;
            }

            .dashboard-title {
                align-items:flex-start;
                flex-direction:column;
                gap:15px;
            }

            .resume-grid {
                grid-template-columns:repeat(2,1fr);
            }

            .resume-item {
                border:1px solid #e5e7eb;
                border-radius:8px;
            }

            .backup-buttons {
                flex-direction:column;
            }

        }

        </style>

        `
    };
}


// ===========================================================
// INITIALISATION PRINCIPALE
// ===========================================================

export function initialiserTableauDeBord() {

    console.log("📊 INITIALISATION TABLEAU DE BORD");

    const dashboard =
        document.querySelector(".dashboard-softvann");

    if (!dashboard) {

        console.warn(
            "⚠️ .dashboard-softvann pa jwenn nan DOM."
        );

        return false;
    }

    console.log(
        "✅ .dashboard-softvann jwenn nan DOM"
    );


    // =======================================================
    // IMPORTANT
    // Pa sèvi ak yon boolean global pou bloke
    // nouvo dashboard lè paj la re-afiche.
    //
    // Chak nouvo .dashboard-softvann se yon nouvo DOM.
    // =======================================================

    if (
        dashboard.dataset.dashboardInitialise === "1"
    ) {

        console.log(
            "ℹ️ Dashboard sa a deja initialisé."
        );

        // Menm si li deja initialisé,
        // verifye si chart la toujou la.
        if (
            !graphiqueExiste()
        ) {

            console.log(
                "🔄 Chart pa egziste, relanse grafik la."
            );

            setTimeout(
                () => {
                    creerGraphiqueVentes();
                },
                50
            );

        }

        return true;
    }


    // Make dashboard kòm initialisé
    dashboard.dataset.dashboardInitialise = "1";


    // =======================================================
    // DATE
    // =======================================================

    afficherDateDashboard();


    // =======================================================
    // STATISTIQUES
    // =======================================================

    chargerStatistiquesDashboard();


    // =======================================================
    // ACTIONS
    // =======================================================

    initialiserActionsDashboard();


    // =======================================================
    // SELECT GRAPH
    // =======================================================

    initialiserSelectGraphique();


    // =======================================================
    // GRAPH
    // =======================================================

    console.log(
        "📈 Preparasyon pou kreye graphique..."
    );

    setTimeout(
        () => {

            creerGraphiqueVentes();

        },
        100
    );


    console.log(
        "✅ TABLEAU DE BORD INITIALIZÉ AVEC SUCCÈS"
    );

    return true;
}


// ===========================================================
// VERIFY CHART
// ===========================================================

function graphiqueExiste() {

    const canvas =
        document.querySelector(
            "#graphiqueVentes"
        );

    if (!canvas) {

        return false;
    }

    if (
        graphiqueVentesInstance
    ) {

        return true;
    }

    return false;
}


// ===========================================================
// AUTO INITIALISATION
// ===========================================================

function demarrerAutoInitialisationDashboard() {

    console.log(
        "🔎 Dashboard Auto-Init aktive..."
    );


    // =======================================================
    // Si dashboard la deja nan DOM
    // =======================================================

    const dashboardExistant =
        document.querySelector(
            ".dashboard-softvann"
        );


    if (
        dashboardExistant
    ) {

        setTimeout(
            () => {

                initialiserTableauDeBord();

            },
            0
        );

        return;
    }


    // =======================================================
    // OBSERVER
    // =======================================================

    if (
        typeof MutationObserver ===
        "undefined"
    ) {

        console.warn(
            "⚠️ MutationObserver pa disponib."
        );

        return;
    }


    const observer =
        new MutationObserver(
            () => {

                const dashboard =
                    document.querySelector(
                        ".dashboard-softvann"
                    );


                if (!dashboard) {

                    return;
                }


                console.log(
                    "👀 Dashboard detekte nan DOM"
                );


                initialiserTableauDeBord();


                observer.disconnect();

            }
        );


    if (
        document.body
    ) {

        observer.observe(

            document.body,

            {
                childList:true,
                subtree:true
            }

        );

    }

}


// ===========================================================
// DATE
// ===========================================================

function afficherDateDashboard() {

    const element =
        document.querySelector(
            "#dashboardDate"
        );

    if (!element) {

        console.warn(
            "⚠️ #dashboardDate pa jwenn."
        );

        return;
    }


    const date =
        new Date();


    element.textContent =
        date.toLocaleDateString(
            "fr-FR",
            {
                day:"2-digit",
                month:"long",
                year:"numeric"
            }
        );
}


// ===========================================================
// CHARGER TRANSACTIONS
// ===========================================================

function chargerTransactions() {

    try {

        const transactions =
            getTransactions();

        if (
            Array.isArray(transactions)
        ) {

            return transactions;
        }

    }
    catch (erreur) {

        console.warn(
            "⚠️ getTransactions() :",
            erreur
        );

    }


    try {

        return JSON.parse(
            localStorage.getItem(
                TRANSACTIONS_KEY
            ) || "[]"
        );

    }
    catch {

        return [];
    }
}


// ===========================================================
// CHARGER PRODUITS
// ===========================================================

function chargerProduits() {

    try {

        const produits =
            getProducts();

        if (
            Array.isArray(produits)
        ) {

            return produits;
        }

    }
    catch (erreur) {

        console.warn(
            "⚠️ getProducts() :",
            erreur
        );

    }


    try {

        return JSON.parse(
            localStorage.getItem(
                PRODUCTS_KEY
            ) || "[]"
        );

    }
    catch {

        return [];
    }
}


// ===========================================================
// CHARGER CLIENTS
// ===========================================================

function chargerClients() {

    try {

        const clients =
            getClients();

        if (
            Array.isArray(clients)
        ) {

            return clients;
        }

    }
    catch (erreur) {

        console.warn(
            "⚠️ getClients() :",
            erreur
        );

    }


    try {

        return JSON.parse(
            localStorage.getItem(
                CLIENTS_KEY
            ) || "[]"
        );

    }
    catch {

        return [];
    }
}


// ===========================================================
// CHARGER PAIEMENTS
// ===========================================================

function chargerPaiements() {

    try {

        const paiements =
            getPaiements();

        if (
            Array.isArray(paiements)
        ) {

            return paiements;
        }

    }
    catch (erreur) {

        console.warn(
            "⚠️ getPaiements() :",
            erreur
        );

    }


    try {

        return JSON.parse(
            localStorage.getItem(
                PAIEMENTS_KEY
            ) || "[]"
        );

    }
    catch {

        return [];
    }
}


// ===========================================================
// STATISTIQUES
// ===========================================================

function chargerStatistiquesDashboard() {

    console.log(
        "📊 Chargement statistiques dashboard..."
    );


    const transactions =
        chargerTransactions();

    const produits =
        chargerProduits();

    const clients =
        chargerClients();

    const paiements =
        chargerPaiements();


    console.log(
        "📦 Produits :",
        produits.length
    );

    console.log(
        "🧾 Transactions :",
        transactions.length
    );

    console.log(
        "👥 Clients :",
        clients.length
    );

    console.log(
        "💰 Paiements :",
        paiements.length
    );


    // =======================================================
    // VENTES
    // =======================================================
const ventes =
    transactions.filter(
        transaction => {

            // VOID pa dwe antre nan okenn kalkil finansye
            if (!estTransactionValide(transaction)) {
                return false;
            }

            const type =
                String(
                    transaction?.type ||
                    "VENTE"
                )
                .toUpperCase()
                .trim();


            const statut =
                String(
                    transaction?.statut ||
                    ""
                )
                .toUpperCase()
                .trim();


            if (
                type !== "VENTE"
            ) {

                return false;
            }


            if (
                statut.includes("ANNUL")
                ||
                statut.includes("CANCEL")
            ) {

                return false;
            }


            return true;

        }
    );


    // =======================================================
    // CHIFFRE AFFAIRES
    // =======================================================

    const chiffreAffaires =
        ventes.reduce(
            (total, transaction) => {

                return total +
                    nombre(
                        transaction.total
                    );

            },
            0
        );


    // =======================================================
    // AUJOURD'HUI
    // =======================================================

    const aujourdHui =
        new Date();


    const ventesJour =
        ventes.filter(
            transaction => {

                const date =
                    getDateTransaction(
                        transaction
                    );


                if (!date) {

                    return false;
                }


                return (
                    date.getDate()
                    ===
                    aujourdHui.getDate()
                )
                &&
                (
                    date.getMonth()
                    ===
                    aujourdHui.getMonth()
                )
                &&
                (
                    date.getFullYear()
                    ===
                    aujourdHui.getFullYear()
                );

            }
        );


    const montantJour =
        ventesJour.reduce(
            (total, transaction) => {

                return total +
                    nombre(
                        transaction.total
                    );

            },
            0
        );


    // =======================================================
    // BENEFICE
    // =======================================================

    const benefice =
        calculerBeneficeTransactions(
            ventes
        );


    // =======================================================
    // STOCK
    // =======================================================

    const produitsNormal =
        produits.filter(
            produit => {

                const stock =
                    getStockProduit(
                        produit
                    );


                const minimum =
                    getStockMinimum(
                        produit
                    );


                return stock > minimum;

            }
        );


    // =======================================================
    // AFFICHAGE CARTES
    // =======================================================

    setDashboardValue(
        "#dashChiffreAffaires",
        formatMontant(
            chiffreAffaires
        )
    );


    setDashboardValue(
        "#dashVentesAujourdHui",
        formatMontant(
            montantJour
        )
    );


    setDashboardValue(
        "#dashTransactionsJour",
        `${ventesJour.length} transaction(s)`
    );


    setDashboardValue(
        "#dashBenefice",
        formatMontant(
            benefice
        )
    );


    setDashboardValue(
        "#dashProduitsStock",
        produits.length
    );


    setDashboardValue(
        "#dashStockNormal",
        `${produitsNormal.length} en stock normal`
    );


    // =======================================================
    // STOCK
    // =======================================================

    chargerEtatStock(
        produits
    );


    // =======================================================
    // PRODUITS PLUS VENDUS
    // =======================================================

    chargerProduitsPlusVendus(
        ventes
    );


    // =======================================================
    // CREDITS
    // =======================================================

    chargerCredits(
        ventes,
        paiements,
        clients
    );


    // =======================================================
    // RESUME
    // =======================================================

    chargerResume(
        ventesJour,
        clients
    );


    // =======================================================
    // ACTIVITES
    // =======================================================

    chargerActivites(
        ventes
    );


    // =======================================================
    // BACKUP
    // =======================================================

    chargerStatutBackup();

    // =======================================================
    // CHIFFRES DE LA BASE (source de vérité)
    // Remplacent les chiffres calculés depuis l'ancien stockage.
    // =======================================================

    appliquerChiffresBase();

}


// ===========================================================
// CHIFFRES DE LA BASE LOCALE
// ===========================================================

// Mêmes tranches (et même ordre) que les étiquettes du graphique.
function tranchesGraphique(periode) {

    const maintenant = new Date();
    const a = maintenant.getFullYear();
    const m = maintenant.getMonth();
    const j = maintenant.getDate();
    const tranche = (debut, fin) => ({ debut: debut.toISOString(), fin: fin.toISOString() });

    if (periode === "annee") {
        return Array.from({ length: 12 }, (_, i) => tranche(new Date(a, i, 1), new Date(a, i + 1, 1)));
    }

    if (periode === "6mois") {
        return Array.from({ length: 6 }, (_, k) => {
            const i = 5 - k;
            return tranche(new Date(a, m - i, 1), new Date(a, m - i + 1, 1));
        });
    }

    return Array.from({ length: 30 }, (_, k) => {
        const i = 29 - k;
        return tranche(new Date(a, m, j - i), new Date(a, m, j - i + 1));
    });

}

async function mettreAJourGraphiqueDepuisBase(periode) {

    if (!apiDisponible() || !graphiqueVentesInstance) {
        return false;
    }

    const graphique = graphiqueVentesInstance;

    try {

        const series = await appeler("ventesParTranche", tranchesGraphique(periode));

        // Le graphique a pu être recréé entre-temps (changement de période).
        if (graphique !== graphiqueVentesInstance) {
            return false;
        }

        graphique.data.datasets[0].data =
            series.map(x => x.ventesCentimes / 100);

        graphique.update();

        return true;

    } catch (erreur) {

        console.warn("⚠️ Graphique (base) :", erreur.message);
        return false;

    }

}

function periodesLocales() {

    const maintenant = new Date();
    const a = maintenant.getFullYear();
    const m = maintenant.getMonth();
    const j = maintenant.getDate();

    return {
        jourDebut: new Date(a, m, j).toISOString(),
        jourFin: new Date(a, m, j + 1).toISOString(),
        moisDebut: new Date(a, m, 1).toISOString(),
        moisFin: new Date(a, m + 1, 1).toISOString()
    };

}

const enHtg =
    centimes => formatMontant(Number(centimes || 0) / 100);

const enUnites =
    milli => Number(milli || 0) / 1000;

async function appliquerChiffresBase() {

    if (!apiDisponible()) {
        return false;
    }

    let t;

    try {

        t = await appeler("tableauDeBord", periodesLocales());

    } catch (erreur) {

        // Accès refusé (caissier) ou base indisponible : on garde l'affichage existant.
        console.warn("⚠️ Tableau de bord (base) :", erreur.message);
        return false;

    }

    setDashboardValue("#dashChiffreAffaires", enHtg(t.chiffreAffairesCentimes));
    setDashboardValue("#dashBenefice", enHtg(t.beneficeCentimes));
    setDashboardValue("#dashVentesAujourdHui", enHtg(t.jour.ventesCentimes));
    setDashboardValue("#dashTransactionsJour", `${t.jour.nombreVentes} transaction(s)`);

    setDashboardValue("#dashProduitsStock", t.stock.produits);
    setDashboardValue("#dashStockNormal", `${t.stock.normal} en stock normal`);
    setDashboardValue("#dashStockNormalNombre", `${t.stock.normal} produits`);
    setDashboardValue("#dashStockFaible", `${t.stock.faible} produits`);
    setDashboardValue("#dashRuptureStock", `${t.stock.rupture} produits`);

    setDashboardValue("#dashTotalCredit", enHtg(t.credit.totalCentimes));
    setDashboardValue("#dashCreditRecupere", enHtg(t.credit.recupereCentimes));
    setDashboardValue("#dashResteCredit", enHtg(t.credit.resteCentimes));
    setDashboardValue("#dashClientsImpaye", `${t.credit.clientsAvecSolde} client(s) avec solde impayé`);

    setDashboardValue("#dashPanierMoyen", enHtg(t.jour.panierMoyenCentimes));
    setDashboardValue("#dashTransactionsResume", t.jour.nombreVentes);
    setDashboardValue("#dashNouveauxClients", t.jour.nouveauxClients);
    setDashboardValue("#dashProduitsVendus", enUnites(t.jour.quantiteVendueMilli));

    const tbody = document.querySelector("#listeProduitsVendus");

    if (tbody) {

        tbody.innerHTML =
            t.meilleursProduits.length === 0
                ? `<tr><td colspan="4" class="text-center text-muted py-4">Aucune vente ce mois</td></tr>`
                : t.meilleursProduits.map((p, i) => `
                    <tr>
                        <td><strong>${i + 1}</strong></td>
                        <td>${escapeHtml(p.nom)}</td>
                        <td>${enUnites(p.quantiteMilli)} unités</td>
                        <td class="text-success fw-bold">${enHtg(p.montantCentimes)}</td>
                    </tr>`).join("");

    }

    // Activités récentes : ventes de la base (annulées exclues).
    try {
        const ventes = (await chargerTransactionsBase()).filter(t => t.statut !== "VOID");
        chargerActivites(ventes);
    } catch (erreur) {
        console.warn("⚠️ Activités (base) :", erreur.message);
    }

    const dashboard = document.querySelector(".dashboard-softvann");
    if (dashboard) dashboard.dataset.source = "base";

    return true;

}


// ===========================================================
// SET VALUE
// ===========================================================

function setDashboardValue(
    selector,
    valeur
) {

    const element =
        document.querySelector(
            selector
        );


    if (!element) {

        console.warn(
            `⚠️ Element DOM introuvable : ${selector}`
        );

        return;
    }


    element.textContent =
        valeur;
}


// ===========================================================
// FORMAT MONTANT
// ===========================================================

function formatMontant(
    montant
) {

    return (
        nombre(montant)
            .toLocaleString(
                "fr-FR",
                {
                    minimumFractionDigits:0,
                    maximumFractionDigits:2
                }
            )
        +
        " HTG"
    );
}


// ===========================================================
// NOMBRE
// ===========================================================

function nombre(
    valeur,
    defaut = 0
) {

    const n =
        Number(
            valeur
        );


    return Number.isFinite(n)
        ? n
        : defaut;
}


// ===========================================================
// ARRONDI
// ===========================================================

function arrondir(
    valeur
) {

    return Math.round(
        (
            nombre(valeur)
            +
            Number.EPSILON
        )
        *
        100
    ) / 100;
}


// ===========================================================
// DATE TRANSACTION
// ===========================================================

function getDateTransaction(
    transaction
) {

    const valeur =
        transaction?.date
        ||
        transaction?.createdAt
        ||
        transaction?.dateCreation;


    if (!valeur) {

        return null;
    }


    const date =
        new Date(
            valeur
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return null;
    }


    return date;
}


// ===========================================================
// BENEFICE
// ===========================================================

function calculerBeneficeTransactions(
    transactions
) {

    let total = 0;


    transactions.forEach(
        transaction => {


            // Nouveau modèle
            if (
                transaction.beneficeNet !== undefined
                &&
                transaction.beneficeNet !== null
            ) {

                total +=
                    nombre(
                        transaction.beneficeNet
                    );

                return;
            }


            if (
                transaction.benefice !== undefined
                &&
                transaction.benefice !== null
            ) {

                total +=
                    nombre(
                        transaction.benefice
                    );

                return;
            }


            // Items
            if (
                !Array.isArray(
                    transaction.items
                )
            ) {

                return;
            }


            let beneficeTransaction =
                0;


            transaction.items.forEach(
                item => {


                    if (
                        item.beneficeNet !== undefined
                    ) {

                        beneficeTransaction +=
                            nombre(
                                item.beneficeNet
                            );

                        return;
                    }


                    if (
                        item.benefice !== undefined
                    ) {

                        beneficeTransaction +=
                            nombre(
                                item.benefice
                            );

                        return;
                    }


                    const prixVente =
                        nombre(
                            item.prixVente
                            ??
                            item.prixInite
                            ??
                            item.prixUnitaire
                            ??
                            item.prix
                        );


                    const prixAchat =
                        nombre(
                            item.prixAchat
                            ??
                            item.coutAchat
                        );


                    const quantite =
                        nombre(
                            item.kantite
                            ??
                            item.quantite
                        );


                    if (
                        prixAchat > 0
                    ) {

                        beneficeTransaction +=
                            (
                                prixVente -
                                prixAchat
                            )
                            *
                            quantite;

                    }

                }
            );


            // Rabais réduit le bénéfice.
            // Taks pa konsidere kòm benefis.
            const rabe =
                nombre(
                    transaction.rabe
                );


            if (
                beneficeTransaction > 0
                &&
                rabe > 0
            ) {

                beneficeTransaction -=
                    rabe;
            }


            total +=
                beneficeTransaction;

        }
    );


    return arrondir(
        total
    );
}


// ===========================================================
// STOCK
// ===========================================================

function chargerEtatStock(
    produits
) {

    let normal = 0;
    let faible = 0;
    let rupture = 0;


    produits.forEach(
        produit => {

            const stock =
                getStockProduit(
                    produit
                );


            const minimum =
                getStockMinimum(
                    produit
                );


            if (
                stock <= 0
            ) {

                rupture++;

            }
            else if (
                stock <= minimum
            ) {

                faible++;

            }
            else {

                normal++;

            }

        }
    );


    setDashboardValue(
        "#dashStockNormalNombre",
        `${normal} produits`
    );


    setDashboardValue(
        "#dashStockFaible",
        `${faible} produits`
    );


    setDashboardValue(
        "#dashRuptureStock",
        `${rupture} produits`
    );
}


// ===========================================================
// STOCK PRODUIT
// ===========================================================

function getStockProduit(
    produit
) {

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


// ===========================================================
// STOCK MINIMUM
// ===========================================================

function getStockMinimum(
    produit
) {

    return nombre(
        produit?.stockMinimum
        ??
        produit?.stockMin
        ??
        0
    );
}


// ===========================================================
// PRODUITS PLUS VENDUS
// ===========================================================

function chargerProduitsPlusVendus(
    transactions
) {

    const maintenant =
        new Date();


    const mois =
        maintenant.getMonth();


    const annee =
        maintenant.getFullYear();


    const produits =
        {};


    transactions.forEach(
        transaction => {

            const date =
                getDateTransaction(
                    transaction
                );


            if (!date) {

                return;
            }


            if (
                date.getMonth() !== mois
                ||
                date.getFullYear() !== annee
            ) {

                return;
            }


            if (
                !Array.isArray(
                    transaction.items
                )
            ) {

                return;
            }


            transaction.items.forEach(
                item => {

                    const id =
                        item.productId
                        ||
                        item.produitId
                        ||
                        item.id
                        ||
                        item.kod
                        ||
                        item.deskripsyon;


                    if (!id) {

                        return;
                    }


                    if (!produits[id]) {

                        produits[id] = {

                            nom:
                                item.deskripsyon
                                ||
                                item.description
                                ||
                                item.nom
                                ||
                                "Produit",

                            quantite:0,

                            montant:0

                        };

                    }


                    const quantite =
                        nombre(
                            item.kantite
                            ??
                            item.quantite
                        );


                    const prix =
                        nombre(
                            item.prixVente
                            ??
                            item.prixInite
                            ??
                            item.prixUnitaire
                            ??
                            item.prix
                        );


                    const montant =
                        nombre(
                            item.sousTotal
                            ??
                            item.montant
                            ??
                            (
                                prix *
                                quantite
                            )
                        );


                    produits[id].quantite +=
                        quantite;


                    produits[id].montant +=
                        montant;

                }
            );

        }
    );


    const classement =
        Object.values(
            produits
        )
        .sort(
            (a,b) =>
                b.quantite -
                a.quantite
        )
        .slice(0,5);


    const tbody =
        document.querySelector(
            "#listeProduitsVendus"
        );


    if (!tbody) {

        console.warn(
            "⚠️ #listeProduitsVendus pa jwenn."
        );

        return;
    }


    if (
        classement.length === 0
    ) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="4"
                    class="text-center text-muted py-4"
                >

                    Aucune vente ce mois

                </td>

            </tr>

        `;

        return;
    }


    tbody.innerHTML =
        classement
            .map(
                (produit,index) => `

                    <tr>

                        <td>
                            <strong>
                                ${index + 1}
                            </strong>
                        </td>

                        <td>
                            ${escapeHtml(
                                produit.nom
                            )}
                        </td>

                        <td>
                            ${produit.quantite}
                            unités
                        </td>

                        <td class="text-success fw-bold">
                            ${formatMontant(
                                produit.montant
                            )}
                        </td>

                    </tr>

                `
            )
            .join("");
}


// ===========================================================
// CREDITS
// ===========================================================

function chargerCredits(
    transactions,
    paiements,
    clients
) {

    const credits =
        transactions.filter(
            transaction => {

                const statut =
                    String(
                        transaction?.statut
                        ||
                        transaction?.paiement
                        ||
                        ""
                    )
                    .toUpperCase()
                    .trim();


                return (
                    statut === "KREDI"
                    ||
                    statut === "CREDIT"
                    ||
                    statut === "CRÉDIT"
                );

            }
        );


    const totalCredit =
        credits.reduce(
            (total,transaction) =>
                total +
                nombre(
                    transaction.total
                ),
            0
        );


    const idsCredits =
        new Set(
            credits.map(
                transaction =>
                    String(
                        transaction.id
                    )
            )
        );


    let totalPaye = 0;


    paiements.forEach(
        paiement => {

            const transactionId =
                paiement?.transactionId;


            if (
                transactionId
                &&
                idsCredits.has(
                    String(
                        transactionId
                    )
                )
            ) {

                totalPaye +=
                    nombre(
                        paiement.montant
                    );
            }

        }
    );


    // Compatibilité anciennes données
    if (
        totalPaye === 0
    ) {

        totalPaye =
            credits.reduce(
                (total,transaction) =>
                    total +
                    nombre(
                        transaction.montantPaye
                    ),
                0
            );

    }


    const reste =
        Math.max(
            0,
            totalCredit -
            totalPaye
        );


    const clientsAvecSolde =
        new Set();


    credits.forEach(
        transaction => {

            let montantPaye =
                0;


            paiements.forEach(
                paiement => {

                    if (
                        String(
                            paiement?.transactionId
                        )
                        ===
                        String(
                            transaction.id
                        )
                    ) {

                        montantPaye +=
                            nombre(
                                paiement.montant
                            );
                    }

                }
            );


            if (
                montantPaye === 0
            ) {

                montantPaye =
                    nombre(
                        transaction.montantPaye
                    );

            }


            const balance =
                Math.max(
                    0,
                    nombre(
                        transaction.total
                    ) -
                    montantPaye
                );


            if (
                balance <= 0
            ) {

                return;
            }


            const identifiant =
                transaction.clientId
                ||
                transaction.client?.id
                ||
                transaction.client?.telephone
                ||
                transaction.client?.nom;


            if (identifiant) {

                clientsAvecSolde.add(
                    String(
                        identifiant
                    )
                );

            }

        }
    );


    const nombreClientsImpaye =
        clientsAvecSolde.size;


    setDashboardValue(
        "#dashTotalCredit",
        formatMontant(
            totalCredit
        )
    );


    setDashboardValue(
        "#dashCreditRecupere",
        formatMontant(
            totalPaye
        )
    );


    setDashboardValue(
        "#dashResteCredit",
        formatMontant(
            reste
        )
    );


    setDashboardValue(
        "#dashClientsImpaye",
        `${nombreClientsImpaye} client(s) avec solde impayé`
    );
}


// ===========================================================
// RESUME
// ===========================================================

function chargerResume(
    ventesJour,
    clients
) {

    const montantJour =
        ventesJour.reduce(
            (total,transaction) =>
                total +
                nombre(
                    transaction.total
                ),
            0
        );


    const panierMoyen =
        ventesJour.length > 0
            ?
            montantJour /
            ventesJour.length
            :
            0;


    let produitsVendus = 0;


    ventesJour.forEach(
        transaction => {

            if (
                !Array.isArray(
                    transaction.items
                )
            ) {

                return;
            }


            transaction.items.forEach(
                item => {

                    produitsVendus +=
                        nombre(
                            item.kantite
                            ??
                            item.quantite
                        );

                }
            );

        }
    );


    const maintenant =
        new Date();


    const nouveauxClients =
        clients.filter(
            client => {

                const dateCreation =
                    client?.dateCreation
                    ||
                    client?.createdAt
                    ||
                    client?.date;


                if (!dateCreation) {

                    return false;
                }


                const date =
                    new Date(
                        dateCreation
                    );


                if (
                    Number.isNaN(
                        date.getTime()
                    )
                ) {

                    return false;
                }


                return (
                    date.getDate()
                    ===
                    maintenant.getDate()
                )
                &&
                (
                    date.getMonth()
                    ===
                    maintenant.getMonth()
                )
                &&
                (
                    date.getFullYear()
                    ===
                    maintenant.getFullYear()
                );

            }
        ).length;


    setDashboardValue(
        "#dashPanierMoyen",
        formatMontant(
            panierMoyen
        )
    );


    setDashboardValue(
        "#dashTransactionsResume",
        ventesJour.length
    );


    setDashboardValue(
        "#dashNouveauxClients",
        nouveauxClients
    );


    setDashboardValue(
        "#dashProduitsVendus",
        produitsVendus
    );
}


// ===========================================================
// ACTIVITES
// ===========================================================

function chargerActivites(
    transactions
) {

    const container =
        document.querySelector(
            "#listeActivites"
        );


    if (!container) {

        return;
    }


    const recentes =
        [...transactions]
        .sort(
            (a,b) => {

                const dateA =
                    getDateTransaction(a);


                const dateB =
                    getDateTransaction(b);


                return (
                    (dateB?.getTime() || 0)
                    -
                    (dateA?.getTime() || 0)
                );

            }
        )
        .slice(0,5);


    if (
        recentes.length === 0
    ) {

        container.innerHTML = `

            <div class="text-center text-muted py-4">

                Aucune activité récente

            </div>

        `;

        return;
    }


    container.innerHTML =
        recentes
            .map(
                transaction => `

                    <div class="activite-item">

                        <div class="activite-icon">

                            <i class="bi bi-cart-check"></i>

                        </div>

                        <div>

                            <div class="activite-title">

                                Vente #
                                ${escapeHtml(
                                    transaction.numero
                                    ||
                                    transaction.id
                                    ||
                                    ""
                                )}

                            </div>

                            <div class="activite-date">

                                ${formatDateHeure(
                                    transaction.date
                                )}

                            </div>

                        </div>

                        <strong class="text-success">

                            ${formatMontant(
                                transaction.total
                            )}

                        </strong>

                    </div>

                `
            )
            .join("");
}


// ===========================================================
// DATE HEURE
// ===========================================================

function formatDateHeure(
    date
) {

    if (!date) {

        return "";
    }


    const valeur =
        new Date(
            date
        );


    if (
        Number.isNaN(
            valeur.getTime()
        )
    ) {

        return "";
    }


    return valeur.toLocaleString(
        "fr-FR",
        {
            day:"2-digit",
            month:"2-digit",
            year:"numeric",
            hour:"2-digit",
            minute:"2-digit"
        }
    );
}


// ===========================================================
// BACKUP
// ===========================================================

// ===========================================================
// STATUT BACKUP
// ===========================================================

function chargerStatutBackup() {

    try {

        // ================================================
        // RECUPERER INFORMATIONS BACKUP
        // ================================================

        const dernierBackup =
            getDernierBackup();


        const statistiques =
            getStatistiquesBackup();


        // ================================================
        // DATE DERNIER BACKUP
        // ================================================

        let texteDate =
            "Aucune sauvegarde";


        if (
            dernierBackup?.date
        ) {

            texteDate =
                formatDateHeure(
                    dernierBackup.date
                );

        }
        else if (
            dernierBackup?.dateLocale
        ) {

            texteDate =
                dernierBackup.dateLocale;

        }


        setDashboardValue(
            "#dashDernierBackup",
            texteDate
        );


        // ================================================
        // TAILLE BACKUP
        // ================================================

        const taille =
            statistiques?.taille
            ??
            0;


        setDashboardValue(
            "#dashTailleBackup",
            formatTailleOctets(
                taille
            )
        );


        // ================================================
        // STATUT VISUEL
        // ================================================

        const element =
            document.querySelector(
                "#dashBackupStatut"
            );


        if (!element) {

            return;

        }


        if (dernierBackup?.date) {

            element.classList.remove(
                "warning"
            );


            element.innerHTML = `

                <i class="bi bi-check-circle-fill"></i>

                <strong>
                    Données protégées
                </strong>

            `;

        }
        else {

            element.classList.add(
                "warning"
            );


            element.innerHTML = `

                <i class="bi bi-exclamation-triangle-fill"></i>

                <strong>
                    Aucune sauvegarde récente
                </strong>

            `;

        }

    }
    catch (erreur) {

        console.error(
            "Erreur statut backup :",
            erreur
        );

    }

}

// ===========================================================
// ACTIONS
// ===========================================================

// ===========================================================
// ACTIONS DASHBOARD
// ===========================================================

function initialiserActionsDashboard() {

    // =======================================================
    // VOIR INVENTAIRE
    // =======================================================

    const btnInventaire =
        document.querySelector(
            "#btnVoirInventaireDashboard"
        );

    if (btnInventaire) {

        btnInventaire.addEventListener(
            "click",
            () => {

                const navigation =
                    document.querySelector(
                        `[data-page="inventaire"]`
                    );

                if (navigation) {

                    navigation.click();

                }
                else {

                    console.warn(
                        "⚠️ Navigation inventaire pa jwenn."
                    );

                }

            }
        );

    }


    // =======================================================
    // VOIR CREDITS
    // =======================================================

    const btnCredits =
        document.querySelector(
            "#btnVoirCreditsDashboard"
        );

    if (btnCredits) {

        btnCredits.addEventListener(
            "click",
            () => {

                /*
                 * Nou eseye jwenn paj kredi.
                 * Si pita ou ajoute yon paj kredi,
                 * bouton an ap mache otomatikman.
                 */

                const navigation =
                    document.querySelector(
                        `[data-page="credit"]`
                    )
                    ||
                    document.querySelector(
                        `[data-page="credits"]`
                    )
                    ||
                    document.querySelector(
                        `[data-page="transactions"]`
                    );

                if (navigation) {

                    navigation.click();

                }
                else {

                    console.warn(
                        "⚠️ Paj crédit pa encore configurée dans navigation."
                    );

                    // alert(
                    //     "Module de gestion des crédits bientôt disponible."
                    // );

                }

            }
        );

    }


    // =======================================================
    // CREER BACKUP
    // =======================================================

    const btnBackup =
        document.querySelector(
            "#btnBackupRapide"
        );

    if (btnBackup) {

        btnBackup.addEventListener(
            "click",
            () => {

                try {

                    const confirmation =
                        confirm(
                            "Voulez-vous créer une sauvegarde complète maintenant ?"
                        );

                    if (!confirmation) {

                        return;

                    }


                    telechargerBackup();


                    // Actualiser dashboard
                    setTimeout(
                        () => {

                            chargerStatutBackup();

                        },
                        300
                    );


                    notify.success(
                        "✅ Sauvegarde créée avec succès."
                    );

                }
                catch (erreur) {

                    console.error(
                        "Erreur création backup :",
                        erreur
                    );

                    notify.error(
                        "❌ Impossible de créer la sauvegarde."
                    );

                }

            }
        );

    }


    // =======================================================
    // RESTAURER BACKUP
    // =======================================================

    const btnRestaurer =
        document.querySelector(
            "#btnRestaurerRapide"
        );

    if (btnRestaurer) {

        btnRestaurer.addEventListener(
            "click",
            () => {

                // Création input fichier invisible

                const input =
                    document.createElement(
                        "input"
                    );

                input.type =
                    "file";

                input.accept =
                    ".json,application/json";


                input.addEventListener(
                    "change",
                    async event => {

                        const fichier =
                            event.target.files?.[0];


                        if (!fichier) {

                            return;

                        }


                        const confirmation =
                            confirm(
                                "⚠️ ATTENTION ! La restauration va remplacer les données actuelles.\n\nVoulez-vous continuer ?"
                            );


                        if (!confirmation) {

                            return;

                        }


                        try {

                            await restaurerBackup(
                                fichier
                            );


                            notify.success(
                                "✅ Sauvegarde restaurée avec succès.\n\nLa page va être rechargée."
                            );


                            window.location.reload();

                        }
                        catch (erreur) {

                            console.error(
                                "Erreur restauration :",
                                erreur
                            );

                            notify.error(
                                `❌ Erreur : ${erreur.message}`
                            );

                        }

                    }
                );


                input.click();

            }
        );

    }

}

// ===========================================================
// SELECT GRAPH
// ===========================================================

function initialiserSelectGraphique() {

    const select =
        document.querySelector(
            "#periodeGraphique"
        );


    if (!select) {

        console.warn(
            "⚠️ #periodeGraphique pa jwenn."
        );

        return;
    }


    if (
        select.dataset.graphInitialise === "1"
    ) {

        return;
    }


    select.dataset.graphInitialise = "1";


    select.addEventListener(
        "change",
        () => {

            console.log(
                "📊 Période graphique:",
                select.value
            );


            creerGraphiqueVentes();

        }
    );
}


// ===========================================================
// GRAPHIQUE
// ===========================================================

function creerGraphiqueVentes() {

    console.log(
        "📈 creerGraphiqueVentes()"
    );


    const canvas =
        document.querySelector(
            "#graphiqueVentes"
        );


    if (!canvas) {

        console.warn(
            "⚠️ #graphiqueVentes pa jwenn."
        );

        return;
    }


    console.log(
        "✅ Canvas #graphiqueVentes jwenn."
    );


    // =======================================================
    // VERIFY CHART.JS
    // =======================================================

    if (
        typeof Chart ===
        "undefined"
    ) {

        console.error(
            "❌ Chart.js pa chaje."
        );

        // Eseye ankò paske Chart.js ka chaje apre.
        setTimeout(
            () => {

                if (
                    typeof Chart !==
                    "undefined"
                ) {

                    console.log(
                        "✅ Chart.js disponib apre retry."
                    );

                    creerGraphiqueVentes();

                }
                else {

                    console.error(
                        "❌ Chart.js toujou pa disponib."
                    );

                }

            },
            500
        );

        return;
    }


    console.log(
        "✅ Chart.js disponib."
    );


    // =======================================================
    // DESTROY ANSYEN CHART
    // =======================================================

    if (
        graphiqueVentesInstance
    ) {

        try {

            graphiqueVentesInstance.destroy();

        }
        catch (erreur) {

            console.warn(
                "⚠️ Erè destroy ancien chart:",
                erreur
            );

        }


        graphiqueVentesInstance =
            null;
    }


    // =======================================================
    // TRANSACTIONS
    // =======================================================

    const transactions =
        chargerTransactions();


    console.log(
        "🧾 Transactions pou graphique:",
        transactions.length
    );


    const ventes =
        transactions.filter(
            transaction => {

                const type =
                    String(
                        transaction?.type ||
                        "VENTE"
                    )
                    .toUpperCase()
                    .trim();


                const statut =
                    String(
                        transaction?.statut ||
                        ""
                    )
                    .toUpperCase()
                    .trim();


                if (
                    type !== "VENTE"
                ) {

                    return false;
                }


                if (
                    statut.includes("ANNUL")
                    ||
                    statut.includes("CANCEL")
                ) {

                    return false;
                }


                return true;

            }
        );


    console.log(
        "💰 Ventes pou graphique:",
        ventes.length
    );


    // =======================================================
    // PERIODE
    // =======================================================

    const select =
        document.querySelector(
            "#periodeGraphique"
        );


    const periode =
        select?.value ||
        "annee";


    let labels = [];
    let data = [];


    // =======================================================
    // CETTE ANNEE
    // =======================================================

    if (
        periode === "annee"
    ) {

        const maintenant =
            new Date();


        const annee =
            maintenant.getFullYear();


        labels = [

            "Jan",
            "Fév",
            "Mar",
            "Avr",
            "Mai",
            "Juin",
            "Juil",
            "Août",
            "Sept",
            "Oct",
            "Nov",
            "Déc"

        ];


        data =
            Array(
                12
            )
            .fill(0);


        ventes.forEach(
            transaction => {

                const date =
                    getDateTransaction(
                        transaction
                    );


                if (!date) {

                    return;
                }


                if (
                    date.getFullYear()
                    !==
                    annee
                ) {

                    return;
                }


                data[
                    date.getMonth()
                ] +=
                    nombre(
                        transaction.total
                    );

            }
        );

    }


    // =======================================================
    // 6 MOIS
    // =======================================================

    else if (
        periode === "6mois"
    ) {

        const maintenant =
            new Date();


        for (
            let i = 5;
            i >= 0;
            i--
        ) {

            const date =
                new Date(
                    maintenant.getFullYear(),
                    maintenant.getMonth() - i,
                    1
                );


            labels.push(
                date.toLocaleDateString(
                    "fr-FR",
                    {
                        month:"short"
                    }
                )
            );


            let montant = 0;


            ventes.forEach(
                transaction => {

                    const d =
                        getDateTransaction(
                            transaction
                        );


                    if (!d) {

                        return;
                    }


                    if (
                        d.getMonth()
                        ===
                        date.getMonth()
                        &&
                        d.getFullYear()
                        ===
                        date.getFullYear()
                    ) {

                        montant +=
                            nombre(
                                transaction.total
                            );

                    }

                }
            );


            data.push(
                montant
            );

        }

    }


    // =======================================================
    // 30 JOURS
    // =======================================================

    else {

        const maintenant =
            new Date();


        for (
            let i = 29;
            i >= 0;
            i--
        ) {

            const date =
                new Date(
                    maintenant
                );


            date.setDate(
                date.getDate() - i
            );


            labels.push(
                `${String(
                    date.getDate()
                ).padStart(2,"0")}/${
                    String(
                        date.getMonth()+1
                    ).padStart(2,"0")
                }`
            );


            let montant = 0;


            ventes.forEach(
                transaction => {

                    const d =
                        getDateTransaction(
                            transaction
                        );


                    if (!d) {

                        return;
                    }


                    if (
                        d.getDate()
                        ===
                        date.getDate()
                        &&
                        d.getMonth()
                        ===
                        date.getMonth()
                        &&
                        d.getFullYear()
                        ===
                        date.getFullYear()
                    ) {

                        montant +=
                            nombre(
                                transaction.total
                            );

                    }

                }
            );


            data.push(
                montant
            );

        }

    }


    console.log(
        "🏷️ Labels graphique:",
        labels
    );


    console.log(
        "💵 Data graphique:",
        data
    );


    // =======================================================
    // CREATION CHART
    // =======================================================

    try {

        graphiqueVentesInstance =
            new Chart(
                canvas,
                {

                    type:"bar",

                    data: {

                        labels,

                        datasets: [

                            {

                                label:"Ventes",

                                data,

                                backgroundColor:"#0d6efd",

                                borderColor:"#0d6efd",

                                borderWidth:1,

                                borderRadius:6,

                                maxBarThickness:45

                            }

                        ]

                    },

                    options: {

                        responsive:true,

                        maintainAspectRatio:false,

                        animation: {

                            duration:500

                        },

                        plugins: {

                            legend: {

                                display:false

                            },

                            tooltip: {

                                callbacks: {

                                    label:
                                        context => {

                                            return (
                                                " "
                                                +
                                                formatMontant(
                                                    context.raw
                                                )
                                            );

                                        }

                                }

                            }

                        },

                        scales: {

                            x: {

                                grid: {

                                    display:false

                                }

                            },

                            y: {

                                beginAtZero:true,

                                ticks: {

                                    callback:
                                        value =>
                                            formatGraphique(
                                                value
                                            )

                                }

                            }

                        }

                    }

                }
            );


        console.log(
            "✅ GRAPH VENTES KREYE AVÈK SIKSÈ."
        );

        // Les montants viennent ensuite de la base (source de vérité).
        mettreAJourGraphiqueDepuisBase(periode);

    }
    catch (erreur) {

        console.error(
            "❌ ERÈ KREYE GRAPH:",
            erreur
        );

        graphiqueVentesInstance =
            null;

    }

}


// ===========================================================
// FORMAT GRAPH
// ===========================================================

function formatGraphique(
    valeur
) {

    const n =
        nombre(
            valeur
        );


    if (
        n >= 1000000
    ) {

        return (
            (n / 1000000)
                .toFixed(1)
            +
            "M"
        );
    }


    if (
        n >= 1000
    ) {

        return (
            (n / 1000)
                .toFixed(1)
            +
            "K"
        );
    }


    return String(
        n
    );
}


// ===========================================================
// ESCAPE HTML
// ===========================================================

function escapeHtml(
    valeur
) {

    return String(
        valeur ?? ""
    )
    .replace(
        /&/g,
        "&amp;"
    )
    .replace(
        /</g,
        "&lt;"
    )
    .replace(
        />/g,
        "&gt;"
    )
    .replace(
        /"/g,
        "&quot;"
    )
    .replace(
        /'/g,
        "&#039;"
    );
}


// ===========================================================
// DEMARRER AUTO INIT
// ===========================================================
//
// En ES module, sa ap kouri dèske
// TableauDeBord.js fin importé.
// ===========================================================

if (
    typeof document !== "undefined"
) {

    if (
        document.readyState ===
        "loading"
    ) {

        document.addEventListener(
            "DOMContentLoaded",
            () => {

                demarrerAutoInitialisationDashboard();

            },
            {
                once:true
            }
        );

    }
    else {

        demarrerAutoInitialisationDashboard();

    }

}