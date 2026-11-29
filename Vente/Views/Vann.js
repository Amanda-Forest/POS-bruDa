
//====================================================================
// ==========================================
// VENTE / VIEWS / Vann.js
// ==========================================
import {
    notify
} from "../controllers/Notifications.js";

import {
    headers
} from "../controllers/Headers.js";

import {
    AjoutPanier
} from "../../ajoutPanier.js";



import {
    ajouterSurClik,
    initialiserBoutonAjouter,
    meteNanPanye,
    meteStatistik,
    viderPanye,
    panye,

    // TAXE
    setTauxTaks,

    // RABE
    setTauxRabe,
    setTypeRabe,
    setMontantRabe

} from "../Donnees/cart.js";

import {
    creerTransaction
} from "../Donnees/transactions.js";

import {
    getConfiguration,
    creerOuRecupererClient
} from "../Donnees/Storage.js";

import {
    apiDisponible,
    appeler,
    demandeVenteDepuisPanier,
    versCentimes
} from "../Donnees/posApi.js";


// ======================================================
// ENREGISTREMENT DANS LA BASE LOCALE (SQLite)
// La vente est d'abord enregistrée durablement dans la base.
// Si la base refuse (droits, écart de total, produit inconnu...),
// rien n'est enregistré nulle part et le message est affiché.
// ======================================================

// showSoftMessage était appelée sans être définie (erreur à l'écran crédit).
function showSoftMessage(message, type = "info") {

    const methode =
        { danger: "error", warning: "warning", success: "success" }[type]
        ||
        "info";

    (notify[methode] || notify.info).call(notify, message);

}


let venteEnCours = false;

async function enregistrerVenteDansBase(demande, afficherErreur) {

    if (!apiDisponible()) {
        return { ok: true, vente: null, alertes: [] };
    }

    if (venteEnCours) {
        return { ok: false };
    }

    venteEnCours = true;

    try {

        const resultat =
            await appeler("enregistrerVente", demande);

        for (const alerte of resultat.alertes || []) {
            notify.warning?.(
                alerte.type === "STOCK_NEGATIF"
                    ? `Stock négatif : ${alerte.nom}`
                    : `Stock faible : ${alerte.nom}`
            );
        }

        return { ok: true, vente: resultat.vente, alertes: resultat.alertes || [] };

    } catch (erreur) {

        console.error("❌ VENTE REFUSÉE PAR LA BASE :", erreur);

        afficherErreur(erreur.message);

        return { ok: false };

    } finally {

        venteEnCours = false;

    }

}


// ======================================================
// CONFIGURATION DEVIS / VENTE
// ======================================================

const CONFIG_DEVI = {

    compagnie: "SOFTINFO",

    adresse: "",

    telephone: "",

    email: "",

    logo: "/Vente/images/softinfo.png",

    devise: "HTG"

};


// ======================================================
// KEY CONFIGURATION ENTREPRISE
// ======================================================

const ENTREPRISE_KEY =
    "softvann_entreprise";


// ======================================================
// KEY TYPE RABE ACTUEL
// ======================================================

const TYPE_RABE_KEY =
    "softvann_type_rabe";


// ======================================================
// RECUPERER CONFIGURATION ENTREPRISE
// ======================================================

function getConfigurationEntreprise() {

    try {

        const donnees =
            localStorage.getItem(
                ENTREPRISE_KEY
            );

        const entreprise =
            donnees
                ? JSON.parse(donnees)
                : {};

        return {

            compagnie:
                entreprise?.nom
                ||
                CONFIG_DEVI.compagnie,

            adresse:
                entreprise?.adresse
                ||
                CONFIG_DEVI.adresse,

            telephone:
                entreprise?.telephone
                ||
                CONFIG_DEVI.telephone,

            email:
                entreprise?.email
                ||
                CONFIG_DEVI.email,

            logo:
                entreprise?.logo
                ||
                CONFIG_DEVI.logo,

            devise:
                entreprise?.devise
                ||
                CONFIG_DEVI.devise

        };

    }
    catch (error) {

        console.error(
            "Erreur lecture configuration entreprise :",
            error
        );

        return {
            ...CONFIG_DEVI
        };

    }

}


// ======================================================
// PAGE VANN
// ======================================================

export function vann() {

    return {

        header:
            headers(),

        contenu:

            AjoutPanier()

            +

            // ==========================================
            // MODAL PEYE
            // ==========================================

            `
            <div
                class="modal fade"
                id="modalPeye"
                tabindex="-1"
                aria-hidden="true"
            >

                <div
                    class="
                        modal-dialog
                        modal-dialog-centered
                    "
                >

                    <div class="modal-content">

                        <div
                            class="
                                modal-header
                                bg-success
                                text-white
                            "
                        >

                            <h5 class="modal-title fw-bold">
                                PEMAN AN ESPÈS
                            </h5>

                            <button
                                type="button"
                                class="btn-close btn-close-white"
                                data-bs-dismiss="modal"
                            ></button>

                        </div>

                        <div class="modal-body">

                            <div
                                id="messagePeye"
                                class="mb-3"
                            ></div>

                            <div
                                class="
                                    border
                                    rounded
                                    p-3
                                    mb-3
                                    text-center
                                    bg-light
                                "
                            >

                                <div class="text-muted mb-1">
                                    TOTAL POU PEYE
                                </div>

                                <div
                                    id="totalPeyeModal"
                                    class="
                                        fs-2
                                        fw-bold
                                        text-danger
                                    "
                                >
                                    0.00 HTG
                                </div>

                            </div>

                            <div class="mb-3">

                                <label
                                    for="montantKliyanBay"
                                    class="form-label fw-bold"
                                >
                                    Montan kliyan an bay
                                </label>

                                <div class="input-group input-group-lg">

                                    <span class="input-group-text">
                                        HTG
                                    </span>

                                    <input
                                        type="number"
                                        id="montantKliyanBay"
                                        class="form-control"
                                        min="0"
                                        step="0.01"
                                        placeholder="0.00"
                                    >

                                </div>

                            </div>

                            <div
                                class="
                                    border
                                    rounded
                                    p-3
                                    text-center
                                "
                            >

                                <div class="text-muted mb-1">
                                    MONNEN POU REMÈT
                                </div>

                                <div
                                    id="monnenPeyeModal"
                                    class="
                                        fs-2
                                        fw-bold
                                        text-success
                                    "
                                >
                                    0.00 HTG
                                </div>

                            </div>

                        </div>

                        <div class="modal-footer">

                            <button
                                type="button"
                                class="btn btn-secondary"
                                data-bs-dismiss="modal"
                            >
                                ANILE
                            </button>

                            <button
                                type="button"
                                id="btnConfirmerPeye"
                                class="
                                    btn
                                    btn-success
                                    fw-bold
                                "
                            >
                                ✅ KONFIME PEMAN
                            </button>

                        </div>

                    </div>

                </div>

            </div>
            `

            +

            // ==========================================
            // MODAL KREDI
            // ==========================================

            `
            <div
                class="modal fade"
                id="modalKredi"
                tabindex="-1"
                aria-hidden="true"
            >

                <div
                    class="
                        modal-dialog
                        modal-dialog-centered
                    "
                >

                    <div class="modal-content">

                        <div
                            class="
                                modal-header
                                bg-warning
                            "
                        >

                            <h5 class="modal-title fw-bold">
                                💳 VANT SOU KREDI
                            </h5>

                            <button
                                type="button"
                                class="btn-close"
                                data-bs-dismiss="modal"
                            ></button>

                        </div>

                        <div class="modal-body">

                            <div
                                class="
                                    border
                                    rounded
                                    p-3
                                    mb-3
                                    text-center
                                    bg-light
                                "
                            >

                                <div class="text-muted mb-1">
                                    TOTAL KREDI
                                </div>

                                <div
                                    id="totalKrediModal"
                                    class="
                                        fs-2
                                        fw-bold
                                        text-danger
                                    "
                                >
                                    0.00 HTG
                                </div>

                            </div>

                            <div class="mb-3">

                                <label
                                    for="nomClientKredi"
                                    class="form-label fw-bold"
                                >
                                    Non kliyan
                                </label>

                                <input
                                    type="text"
                                    id="nomClientKredi"
                                    class="form-control"
                                    placeholder="Antre non kliyan an"
                                    autocomplete="off"
                                >

                            </div>

                            <div class="mb-3">

                                <label
                                    for="telephoneClientKredi"
                                    class="form-label fw-bold"
                                >
                                    Telefòn
                                </label>

                                <input
                                    type="tel"
                                    id="telephoneClientKredi"
                                    class="form-control"
                                    placeholder="Telefòn kliyan an"
                                    autocomplete="off"
                                >

                            </div>

                            <div class="mb-3">

                                <label
                                    for="montantPayeKredi"
                                    class="form-label fw-bold"
                                >
                                    Montan kliyan peye kounye a
                                </label>

                                <div class="input-group input-group-lg">

                                    <span class="input-group-text">
                                        HTG
                                    </span>

                                    <input
                                        type="number"
                                        id="montantPayeKredi"
                                        class="form-control"
                                        min="0"
                                        step="0.01"
                                        value="0"
                                        placeholder="0.00"
                                    >

                                </div>

                                <small class="text-muted">
                                    Antre kantite kliyan an peye kounye a.
                                </small>

                            </div>

                            <div
                                class="
                                    border
                                    rounded
                                    p-3
                                    text-center
                                    bg-light
                                "
                            >

                                <div class="text-muted mb-1">
                                    RÈS KREDI
                                </div>

                                <div
                                    id="resteKrediModal"
                                    class="
                                        fs-2
                                        fw-bold
                                        text-danger
                                    "
                                >
                                    0.00 HTG
                                </div>

                            </div>

                            <div
                                id="messageKredi"
                                class="mt-3"
                            ></div>

                        </div>

                        <div class="modal-footer">

                            <button
                                type="button"
                                class="btn btn-secondary"
                                data-bs-dismiss="modal"
                            >
                                ANILE
                            </button>

                            <button
                                type="button"
                                id="confirmerKredi"
                                class="
                                    btn
                                    btn-warning
                                    fw-bold
                                "
                            >
                                💳 KONFIME KREDI
                            </button>

                        </div>

                    </div>

                </div>

            </div>
            `

            +

            // ==========================================
            // MODAL DEVI
            // ==========================================

            `
            <div
                class="modal fade"
                id="modalDevi"
                tabindex="-1"
                aria-hidden="true"
            >

                <div
                    class="
                        modal-dialog
                        modal-xl
                        modal-dialog-centered
                        modal-dialog-scrollable
                    "
                >

                    <div class="modal-content">

                        <div
                            class="
                                modal-header
                                bg-primary
                                text-white
                            "
                        >

                            <h5 class="modal-title fw-bold">
                                📄 DEVI
                            </h5>

                            <button
                                type="button"
                                class="btn-close btn-close-white"
                                data-bs-dismiss="modal"
                            ></button>

                        </div>

                        <div class="modal-body">

                            <div
                                class="
                                    border
                                    rounded
                                    p-4
                                    mb-4
                                    bg-white
                                "
                            >

                                <div class="row">

                                    <div
                                        class="
                                            col-md-6
                                            border-end
                                        "
                                    >

                                        <div
                                            class="
                                                d-flex
                                                align-items-start
                                            "
                                        >

                                            <div
                                                class="
                                                    me-3
                                                    d-flex
                                                    align-items-center
                                                    justify-content-center
                                                "
                                                style="
                                                    width:90px;
                                                    height:90px;
                                                    border:1px solid #ddd;
                                                    border-radius:8px;
                                                    overflow:hidden;
                                                "
                                            >

                                                <img
                                                    id="logoDevi"
                                                    src=""
                                                    alt="Logo"
                                                    style="
                                                        max-width:100%;
                                                        max-height:100%;
                                                        display:none;
                                                    "
                                                >

                                                <span
                                                    id="logoPlaceholderDevi"
                                                    class="
                                                        text-muted
                                                        small
                                                        text-center
                                                    "
                                                >
                                                    LOGO
                                                </span>

                                            </div>

                                            <div>

                                                <h3
                                                    id="nomCompagnieDevi"
                                                    class="fw-bold mb-2"
                                                >
                                                    SOFTINFO
                                                </h3>

                                                <div
                                                    id="adresseCompagnieDevi"
                                                    class="text-muted mb-1"
                                                >
                                                    Votre adresse
                                                </div>

                                                <div
                                                    id="telephoneCompagnieDevi"
                                                    class="text-muted mb-1"
                                                >
                                                    Tél : Votre téléphone
                                                </div>

                                                <div
                                                    id="emailCompagnieDevi"
                                                    class="text-muted"
                                                >
                                                    Email : votre@email.com
                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                    <div class="col-md-6">

                                        <div
                                            class="
                                                d-flex
                                                justify-content-between
                                                align-items-center
                                                mb-3
                                            "
                                        >

                                            <h2
                                                class="
                                                    fw-bold
                                                    text-primary
                                                    mb-0
                                                "
                                            >
                                                DEVIS
                                            </h2>

                                            <div class="text-end">

                                                <div class="fw-bold">
                                                    N° DEVI
                                                </div>

                                                <div
                                                    id="numeroDevi"
                                                    class="text-danger fw-bold"
                                                >
                                                    -
                                                </div>

                                            </div>

                                        </div>

                                        <div class="mb-2">

                                            <strong>
                                                Date :
                                            </strong>

                                            <span id="dateDevi">
                                                -
                                            </span>

                                        </div>

                                        <div class="mb-2">

                                            <label
                                                for="nomClientDevi"
                                                class="form-label fw-bold mb-1"
                                            >
                                                Nom Client
                                            </label>

                                            <input
                                                type="text"
                                                id="nomClientDevi"
                                                class="form-control"
                                                value="Client par défaut"
                                                placeholder="Nom du client"
                                            >

                                        </div>

                                        <div>

                                            <label
                                                for="adresseClientDevi"
                                                class="form-label fw-bold mb-1"
                                            >
                                                Adresse
                                            </label>

                                            <input
                                                type="text"
                                                id="adresseClientDevi"
                                                class="form-control"
                                                placeholder="Adresse du client"
                                            >

                                        </div>

                                    </div>

                                </div>

                            </div>

                            <div class="text-center mb-4">

                                <div class="text-muted">
                                    Estimation des produits et services
                                </div>

                            </div>

                            <div class="table-responsive devis-produits-scroll">

                                <table
                                    class="
                                        table
                                        table-bordered
                                        table-hover
                                        align-middle
                                    "
                                >

                                    <thead class="table-primary">

                                        <tr>

                                            <th>#</th>
                                            <th>DESKRIPSYON</th>
                                            <th>KANTITE</th>
                                            <th>PRI INITE</th>
                                            <th>MONTAN</th>

                                        </tr>

                                    </thead>

                                    <tbody id="listeProduitDevi">
                                    </tbody>

                                </table>

                            </div>

                            <div
                                class="
                                    d-flex
                                    justify-content-end
                                    mt-4
                                "
                            >

                                <div
                                    class="
                                        border
                                        rounded
                                        p-3
                                    "
                                    style="min-width:320px;"
                                >

                                    <div
                                        class="
                                            d-flex
                                            justify-content-between
                                            mb-2
                                        "
                                    >

                                        <span>
                                            Sou-total:
                                        </span>

                                        <strong id="sousTotalDevi">
                                            0.00 HTG
                                        </strong>

                                    </div>

                                    <div
                                        class="
                                            d-flex
                                            justify-content-between
                                            mb-2
                                        "
                                    >

                                        <span>
                                            Taks:
                                        </span>

                                        <strong id="taxeDevi">
                                            0.00 HTG
                                        </strong>

                                    </div>

                                    <div
                                        class="
                                            d-flex
                                            justify-content-between
                                            mb-2
                                        "
                                    >

                                        <span>
                                            Rabè:
                                        </span>

                                        <strong id="rabeDevi">
                                            0.00 HTG
                                        </strong>

                                    </div>

                                    <hr>

                                    <div
                                        class="
                                            d-flex
                                            justify-content-between
                                            fs-4
                                        "
                                    >

                                        <strong>
                                            TOTAL:
                                        </strong>

                                        <strong
                                            id="grandTotalDevi"
                                            class="text-primary"
                                        >
                                            0.00 HTG
                                        </strong>

                                    </div>

                                </div>

                            </div>

                            <div
                                class="
                                    alert
                                    alert-warning
                                    mt-4
                                    mb-0
                                "
                            >

                                <strong>
                                    ⚠️ Remak:
                                </strong>

                                Devi sa valab pou yon peryod 15 jou.

                            </div>

                        </div>

                        <div class="modal-footer">

                            <button
                                type="button"
                                class="btn btn-secondary"
                                data-bs-dismiss="modal"
                            >
                                FÈMEN
                            </button>

                            <button
                                type="button"
                                id="btnImprimeDevi"
                                class="
                                    btn
                                    btn-success
                                    fw-bold
                                "
                            >
                                IMPRIME DEVI
                            </button>

                        </div>

                    </div>

                </div>

            </div>
            `

    };

}


// ==========================================
// INITIALISER VANN
// ==========================================

export function initialiserVann() {

    console.log(
        "================================="
    );

    console.log(
        "INITIALISATION PAGE VANN"
    );

    console.log(
        "================================="
    );

    // ==========================================
    // NOUVO VANT
    // TAXE = 0
    // RABE = 0
    // ==========================================

    setTauxTaks(0);

    setTauxRabe(0);

    // Reset type rabè
    localStorage.setItem(
        TYPE_RABE_KEY,
        "normal"
    );

    // ==========================================
    // INITIALISATION
    // ==========================================

    ajouterSurClik();

    initialiserBoutonAjouter();

    meteNanPanye();

    meteStatistik();

    initialiserBoutonsVente();

    initialiserModalPeye();

    initialiserModalDevi();

    initialiserModalKredi();

    initialiserModalRabe();

    console.log(
        "PAGE VANN PRET"
    );

}


// ======================================================
// INITIALISER MODAL RABE
// ======================================================

let modalRabeActif = false;


function initialiserModalRabe() {

    if (modalRabeActif) {

        return;

    }

    const select =
        document.querySelector(
            "#typeClientRabais"
        );

    if (!select) {

        console.warn(
            "#typeClientRabais pa jwenn."
        );

        return;

    }

    select.addEventListener(
        "change",
        chargerTauxRabe
    );

    modalRabeActif = true;

    chargerTauxRabe();

}


// ======================================================
// CHARGE RABE DEPUIS CONFIGURATION
//
// NORMAL = MONTAN HTG
// DETAIL = POURCENTAJ
// GROSSISTE = POURCENTAJ
// ======================================================

function chargerTauxRabe() {

    const select =
        document.querySelector(
            "#typeClientRabais"
        );

    const tauxInput =
        document.querySelector(
            "#tauxRabe"
        );

    if (!select || !tauxInput) {

        console.warn(
            "Eleman RABE yo pa jwenn."
        );

        return;

    }

    try {

        const configuration =
            getConfiguration();

        const rabais =
            configuration?.rabais || {};

        const typeClient =
            select.value;

        const valeur =
            Number(
                rabais[typeClient] ?? 0
            );

        const valeurFinale =
            Number.isFinite(valeur)
                ? Math.max(valeur, 0)
                : 0;

        // ==========================================
        // SERE TYPE RABE AKTYÈL
        // ==========================================

        localStorage.setItem(
            TYPE_RABE_KEY,
            typeClient
        );

        tauxInput.value =
            valeurFinale;

        // ==========================================
        // CLIENT NORMAL
        // = MONTAN HTG
        // ==========================================

        if (
            typeClient === "normal"
        ) {

            tauxInput.removeAttribute(
                "max"
            );

            tauxInput.setAttribute(
                "min",
                "0"
            );

            tauxInput.setAttribute(
                "step",
                "0.01"
            );

            tauxInput.placeholder =
                "Montan rabè an HTG";

            // Chanje label si li egziste
            const label =
                document.querySelector(
                    'label[for="tauxRabe"]'
                );

            if (label) {

                label.textContent =
                    "Montan RABÈ (HTG)";

            }

        }

        // ==========================================
        // DETAIL / GROSSISTE
        // = POURCENTAJ
        // ==========================================

        else {

            tauxInput.setAttribute(
                "max",
                "100"
            );

            tauxInput.setAttribute(
                "min",
                "0"
            );

            tauxInput.setAttribute(
                "step",
                "0.01"
            );

            tauxInput.placeholder =
                "Taux rabè (%)";

            const label =
                document.querySelector(
                    'label[for="tauxRabe"]'
                );

            if (label) {

                label.textContent =
                    "Taux RABÈ (%)";

            }

        }

        // ==========================================
        // MONTAN RABE PREVIEW
        // ==========================================

        const montantElement =
            document.querySelector(
                "#montantRabeCalcule"
            );

        if (montantElement) {

            const stats =
                meteStatistik();

            const sousTotal =
                Number(
                    stats?.sousTotal || 0
                );

            let montantRabe = 0;

            if (
                typeClient === "normal"
            ) {

                // NORMAL = MONTAN DIRÈKT
                montantRabe =
                    Math.min(
                        valeurFinale,
                        sousTotal
                    );

            }
            else {

                // DETAIL / GROSSISTE = %
                montantRabe =
                    sousTotal *
                    (
                        valeurFinale / 100
                    );

            }

            montantElement.textContent =
                `${montantRabe.toFixed(2)} HTG`;

        }

        console.log(
            "✅ RABE configuration chargée :",
            {
                typeClient,
                valeur:
                    tauxInput.value,
                mode:
                    typeClient === "normal"
                        ? "MONTAN"
                        : "POUSANTAJ"
            }
        );

    }
    catch (error) {

        console.error(
            "❌ Erè pandan chajman RABE :",
            error
        );

        tauxInput.value =
            0;

        const montantElement =
            document.querySelector(
                "#montantRabeCalcule"
            );

        if (montantElement) {

            montantElement.textContent =
                "0.00 HTG";

        }

    }

}


// ======================================================
// INITIALISER MODAL PEYE
// ======================================================

let modalPeyeActif = false;


function initialiserModalPeye() {

    const input =
        document.querySelector(
            "#montantKliyanBay"
        );

    const bouton =
        document.querySelector(
            "#btnConfirmerPeye"
        );

    if (!input || !bouton) {

        console.warn(
            "Modal peman pa jwenn."
        );

        return;

    }

    if (
        input.dataset.peyeInit ===
        "true"
    ) {

        return;

    }

    input.dataset.peyeInit =
        "true";

    input.addEventListener(
        "input",
        calculerMonnen
    );

    bouton.addEventListener(
        "click",
        confirmerPeye
    );

    modalPeyeActif =
        true;

}


// ======================================================
// INITIALISER MODAL KREDI
// ======================================================

let modalKrediActif = false;


function initialiserModalKredi() {

    if (modalKrediActif) {

        return;

    }

    const input =
        document.querySelector(
            "#montantPayeKredi"
        );

    if (!input) {

        console.warn(
            "#montantPayeKredi pa jwenn."
        );

        return;

    }

    input.addEventListener(
        "input",
        calculerResteKredi
    );

    input.addEventListener(
        "change",
        calculerResteKredi
    );

    modalKrediActif =
        true;

    calculerResteKredi();

}


// ======================================================
// CALCULER RÈS KREDI
// ======================================================

function calculerResteKredi() {

    const totalElement =
        document.querySelector(
            "#totalKrediModal"
        );

    const input =
        document.querySelector(
            "#montantPayeKredi"
        );

    const resteElement =
        document.querySelector(
            "#resteKrediModal"
        );

    if (
        !input
        ||
        !resteElement
    ) {

        return;

    }

    const stats =
        meteStatistik();

    const total =
        Number(
            stats?.grandTotal || 0
        );

    const montantPaye =
        Number(
            input.value || 0
        );

    if (totalElement) {

        totalElement.textContent =
            `${total.toFixed(2)} HTG`;

    }

    if (
        !Number.isFinite(
            montantPaye
        )
        ||
        montantPaye < 0
    ) {

        resteElement.textContent =
            `${total.toFixed(2)} HTG`;

        return;

    }

    const reste =
        Math.max(
            total - montantPaye,
            0
        );

    resteElement.textContent =
        `${reste.toFixed(2)} HTG`;

}


// ======================================================
// INITIALISER MODAL DEVI
// ======================================================

let modalDeviActif = false;


function initialiserModalDevi() {

    if (modalDeviActif) {

        return;

    }

    const boutonDevi =
        document.querySelector(
            "#btnDevi"
        );

    const boutonImprime =
        document.querySelector(
            "#btnImprimeDevi"
        );

    if (!boutonDevi) {

        console.warn(
            "Bouton DEVI pa jwenn."
        );

        return;

    }

    boutonDevi.addEventListener(
        "click",
        ouvrirModalDevi
    );

    if (boutonImprime) {

        boutonImprime.addEventListener(
            "click",
            imprimerDevi
        );

    }

    modalDeviActif =
        true;

}


// ======================================================
// INITIALISER BOUTONS VENTE
// ======================================================

let boutonsVenteActifs =
    false;


function initialiserBoutonsVente() {

    if (
        boutonsVenteActifs
    ) {

        return;

    }

    boutonsVenteActifs =
        true;

    document.addEventListener(
        "click",
        function (event) {

            // ==========================================
            // APLIKE TAKS
            // ==========================================

            const btnAppliquerTaks =
                event.target.closest(
                    "#btnAppliquerTaks"
                );

            if (btnAppliquerTaks) {

                setTauxTaks(10);

                meteStatistik();

                notify.success(
                    "Taks 10% aplike sou vant lan."
                );

                return;

            }

            // ==========================================
            // RETIRE TAXE
            // ==========================================

            const btnRetireTaks =
                event.target.closest(
                    "#btnRetireTaks"
                );

            if (btnRetireTaks) {

                setTauxTaks(0);

                meteStatistik();

                notify.success(
                    "Taks retire. Taks = 0%."
                );

                return;

            }

            // ==========================================
            // RABE
            // ==========================================

            const btnRabe =
                event.target.closest(
                    "#btnRabe"
                );

            if (btnRabe) {

                ouvrirModalRabe();

                return;

            }

            // ==========================================
            // KONFIME RABE
            // ==========================================

            const confirmerRabe =
                event.target.closest(
                    "#confirmerRabe"
                );

            if (confirmerRabe) {

                appliquerRabe();

                return;

            }

            // ==========================================
            // PEYE
            // ==========================================

            const btnPeye =
                event.target.closest(
                    "#btnPeye"
                );

            if (btnPeye) {

                ouvrirModalPeye();

                return;

            }

            // ==========================================
            // DEVI
            // ==========================================

            const btnDevi =
                event.target.closest(
                    "#btnDevi"
                );

            if (btnDevi) {

                ouvrirModalDevi();

                return;

            }

            // ==========================================
            // KREDI
            // ==========================================

            const btnKredi =
                event.target.closest(
                    "#btnKredi"
                );

            if (btnKredi) {

                ouvrirModalKredi();

                return;

            }

            // ==========================================
            // KONFIME KREDI
            // ==========================================

            const confirmerKredi =
                event.target.closest(
                    "#confirmerKredi"
                );

            if (confirmerKredi) {

                traiterKredi();

                return;

            }

        }
    );

}


// ======================================================
// OUVRI MODAL PEYE
// ======================================================

function ouvrirModalPeye() {

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        notify.info(
            "Panye a vid."
        );

        return;

    }

    if (
        typeof bootstrap ===
        "undefined"
    ) {

        return;

    }

    const modal =
        document.querySelector(
            "#modalPeye"
        );

    if (!modal) {

        console.error(
            "#modalPeye pa jwenn."
        );

        return;

    }

    const stats =
        meteStatistik();

    const total =
        Number(
            stats?.grandTotal || 0
        );

    const totalElement =
        document.querySelector(
            "#totalPeyeModal"
        );

    if (totalElement) {

        totalElement.textContent =
            `${total.toFixed(2)} HTG`;

    }

    const input =
        document.querySelector(
            "#montantKliyanBay"
        );

    if (input) {

        input.value = "";

    }

    const monnen =
        document.querySelector(
            "#monnenPeyeModal"
        );

    if (monnen) {

        monnen.textContent =
            "0.00 HTG";

    }

    afficherMessagePeye(
        "",
        "info"
    );

    bootstrap.Modal
        .getOrCreateInstance(
            modal
        )
        .show();

    setTimeout(
        () => {

            input?.focus();

        },
        300
    );

}


// ======================================================
// CALCULER MONNEN
// ======================================================

function calculerMonnen() {

    const input =
        document.querySelector(
            "#montantKliyanBay"
        );

    const monnenElement =
        document.querySelector(
            "#monnenPeyeModal"
        );

    if (!input || !monnenElement) {

        return;

    }

    const stats =
        meteStatistik();

    const total =
        Number(
            stats?.grandTotal || 0
        );

    const montantBay =
        Number(
            input.value || 0
        );

    if (
        !Number.isFinite(
            montantBay
        )
        ||
        montantBay <= 0
    ) {

        monnenElement.textContent =
            "0.00 HTG";

        return;

    }

    const monnen =
        montantBay -
        total;

    if (monnen >= 0) {

        monnenElement.textContent =
            `${monnen.toFixed(2)} HTG`;

    }
    else {

        monnenElement.textContent =
            "0.00 HTG";

    }

}


// ======================================================
// CONFIRME PEYE
// ======================================================

async function confirmerPeye() {

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        afficherMessagePeye(
            "Panye a vid.",
            "danger"
        );

        return;

    }

    const stats =
        meteStatistik();

    const total =
        Number(
            stats?.grandTotal || 0
        );

    const sousTotal =
        Number(
            stats?.sousTotal || 0
        );

    const taks =
        Number(
            stats?.taks || 0
        );

    const rabe =
        Number(
            stats?.rabe || 0
        );

    if (
        !Number.isFinite(total)
        ||
        total <= 0
    ) {

        afficherMessagePeye(
            "Total vant lan pa valid.",
            "danger"
        );

        return;

    }

    const input =
        document.querySelector(
            "#montantKliyanBay"
        );

    const montantBay =
        Number(
            input?.value || 0
        );

    if (
        !Number.isFinite(
            montantBay
        )
        ||
        montantBay <= 0
    ) {

        afficherMessagePeye(
            "Tanpri antre montan kliyan an bay la.",
            "danger"
        );

        input?.focus();

        return;

    }

    if (
        montantBay < total
    ) {

        const manke =
            total -
            montantBay;

        afficherMessagePeye(
            `Montan an pa ase. Kliyan an manke ${manke.toFixed(2)}.`,
            "danger"
        );

        input?.focus();

        return;

    }

    const monnen =
        montantBay -
        total;

    const panier =
        panye.map(
            item => ({

                ...item,

                prixVente:
                    Number(
                        item.prixVente
                        ??
                        item.prixInite
                        ??
                        item.prixUnitaire
                        ??
                        item.prix
                        ??
                        0
                    ),

                prixInite:
                    Number(
                        item.prixVente
                        ??
                        item.prixInite
                        ??
                        item.prixUnitaire
                        ??
                        item.prix
                        ??
                        0
                    ),

                prixAchat:
                    Number(
                        item.prixAchat
                        ??
                        item.coutAchat
                        ??
                        0
                    )

            })
        );

    // ==================================================
    // 1. BASE LOCALE (source de vérité)
    // ==================================================

    const enregistrement =
        await enregistrerVenteDansBase(
            demandeVenteDepuisPanier(
                panier,
                {
                    rabe,
                    taxeAppliquee:
                        Number(stats?.tauxTaks || 0) > 0,
                    totalAffiche:
                        total,
                    paiements: [
                        {
                            mode: "CASH",
                            devise: "HTG",
                            montantCentimes:
                                versCentimes(montantBay)
                        }
                    ]
                }
            ),
            message =>
                afficherMessagePeye(
                    message,
                    "danger"
                )
        );

    if (!enregistrement.ok) {
        return;
    }

    // ==================================================
    // 2. ANCIEN STOCKAGE (écrans existants, en transition)
    // ==================================================

    let transaction;

    try {

        transaction =
            creerTransaction(

                panier,

                {

                    paiement:
                        "ESPECES",

                    venteId:
                        enregistrement.vente?.id
                        ||
                        null,

                    statut:
                        "PAYEE",

                    montantPaye:
                        total,

                    montantRecu:
                        montantBay,

                    monnaie:
                        monnen,

                    remise:
                        rabe,

                    sousTotal:
                        sousTotal,

                    taks:
                        taks,

                    rabe:
                        rabe

                }

            );

    }
    catch (erreur) {

        console.error(
            "❌ ERÈ TRANSACTION PEYE :",
            erreur
        );

        afficherMessagePeye(
            "Transaction an pa kapab fini.",
            "danger"
        );

        return;

    }

    if (!transaction) {

        afficherMessagePeye(
            "Transaction an pa kapab fini.",
            "danger"
        );

        return;

    }

    try {

        imprimerRecuPOS(
            transaction,
            panier,
            {

                total,

                sousTotal,

                taks,

                rabe,

                montantBay,

                monnen

            }
        );

    }
    catch (erreurImpression) {

        console.error(
            "❌ ERÈ ENPRIME RESI :",
            erreurImpression
        );

        notify.info(
            "Vant lan anrejistre, men resi a pa kapab enprime."
        );

    }

    fermerModalPeye();

    viderPanye();

    setTauxTaks(0);

    setTauxRabe(0);

    localStorage.setItem(
        TYPE_RABE_KEY,
        "normal"
    );

    meteNanPanye();

    meteStatistik();

    notify.success(
        "Vant lan anrejistre avèk siksè."
    );

    console.log(
        "✅ Vant anrejistre :",
        transaction
    );

}


// ======================================================
// IMPRIME RECU POS
// ======================================================

function imprimerRecuPOS(
    transaction,
    panier,
    paiement
) {

    if (
        !Array.isArray(panier)
        ||
        panier.length === 0
    ) {

        return;

    }

    const entreprise =
        getConfigurationEntreprise();

    const total =
        Number(
            paiement?.total
            ??
            transaction?.total
            ??
            0
        );

    const montantBay =
        Number(
            paiement?.montantBay
            ??
            transaction?.montantRecu
            ??
            0
        );

    const monnen =
        Number(
            paiement?.monnen
            ??
            transaction?.monnen
            ??
            transaction?.remiz
            ??
            0
        );

    const sousTotal =
        Number(
            paiement?.sousTotal
            ??
            transaction?.sousTotal
            ??
            total
        );

    const taks =
        Number(
            paiement?.taks
            ??
            transaction?.taks
            ??
            0
        );

    const rabe =
        Number(
            paiement?.rabe
            ??
            transaction?.rabe
            ??
            0
        );

    const numeroTransaction =
        transaction?.numero
        ||
        transaction?.id
        ||
        transaction?.transactionId
        ||
        "VENTE";

    const date =
        new Date();

    const dateTexte =
        date.toLocaleDateString(
            "fr-FR"
        );

    const heureTexte =
        date.toLocaleTimeString(
            "fr-FR",
            {
                hour: "2-digit",
                minute: "2-digit"
            }
        );

    let lignes = "";

    panier.forEach(
        item => {

            const description =
                item.deskripsyon
                ||
                item.description
                ||
                item.nom
                ||
                "Produit";

            const quantite =
                Number(
                    item.kantite
                    ??
                    item.quantite
                    ??
                    1
                );

            const prix =
                Number(
                    item.prixVente
                    ??
                    item.prixInite
                    ??
                    item.prixUnitaire
                    ??
                    item.prix
                    ??
                    0
                );

            const montant =
                quantite *
                prix;

            lignes += `

                <div class="produit">

                    <div class="nom">
                        ${escapeHtmlPeye(
                            description
                        )}
                    </div>

                    <div class="ligne-prix">

                        <span>
                            ${quantite} x ${formatMoneyPOS(prix)}
                        </span>

                        <strong>
                            ${formatMoneyPOS(montant)}
                        </strong>

                    </div>

                </div>

            `;

        }
    );

    let logoHtml = "";

    if (entreprise.logo) {

        logoHtml = `

            <div class="logo-container">

                <img
                    src="${escapeHtmlPeye(
                        entreprise.logo
                    )}"
                    alt="Logo"
                    class="logo"
                >

            </div>

        `;

    }

    const fenetre =
        window.open(
            "",
            "_blank",
            "width=400,height=700"
        );

    if (!fenetre) {

        throw new Error(
            "Fenèt enprime bloke pa navigatè a."
        );

    }

    fenetre.document.write(`

        <!DOCTYPE html>

        <html lang="fr">

        <head>

            <meta charset="UTF-8">

            <title>
                Reçu ${escapeHtmlPeye(
                    numeroTransaction
                )}
            </title>

            <style>

                @page {
                    size: 80mm auto;
                    margin: 0;
                }

                * {
                    box-sizing: border-box;
                }

                html,
                body {
                    margin: 0;
                    padding: 0;
                    width: 80mm;
                    background: #fff;
                }

                body {
                    font-family:
                        Arial,
                        Helvetica,
                        sans-serif;

                    font-size: 12px;

                    color: #000;

                    padding: 4mm;
                }

                .recu {
                    width: 100%;
                }

                .centre {
                    text-align: center;
                }

                .logo-container {
                    width: 100%;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    margin-bottom: 5px;
                }

                .logo {
                    display: block;
                    max-width: 55mm;
                    max-height: 22mm;
                    width: auto;
                    height: auto;
                    object-fit: contain;
                }

                .compagnie {
                    font-size: 20px;
                    font-weight: bold;
                    margin-bottom: 3px;
                }

                .info {
                    font-size: 11px;
                    line-height: 1.4;
                }

                .titre {
                    font-size: 16px;
                    font-weight: bold;
                    margin: 8px 0;
                }

                .ligne {
                    border-top: 1px dashed #000;
                    margin: 7px 0;
                }

                .transaction {
                    font-size: 10px;
                    line-height: 1.5;
                }

                .produit {
                    margin-bottom: 7px;
                }

                .nom {
                    font-weight: bold;
                    word-wrap: break-word;
                }

                .ligne-prix {
                    display: flex;
                    justify-content: space-between;
                    gap: 5px;
                    font-size: 11px;
                }

                .totaux {
                    margin-top: 8px;
                }

                .ligne-total {
                    display: flex;
                    justify-content: space-between;
                    margin: 4px 0;
                    gap: 8px;
                }

                .grand-total {
                    font-size: 16px;
                    font-weight: bold;
                    margin-top: 6px;
                }

                .paiement {
                    margin-top: 8px;
                    font-size: 12px;
                }

                .merci {
                    margin-top: 15px;
                    font-weight: bold;
                    font-size: 13px;
                }

                .footer {
                    margin-top: 5px;
                    font-size: 10px;
                }

                @media print {

                    html,
                    body {
                        width: 80mm;
                    }

                    body {
                        padding: 4mm;
                    }

                    * {
                        -webkit-print-color-adjust:
                            exact;

                        print-color-adjust:
                            exact;
                    }

                }

            </style>

        </head>

        <body>

            <div class="recu">

                <div class="centre">

                    ${logoHtml}

                    <div class="compagnie">

                        ${escapeHtmlPeye(
                            entreprise.compagnie
                        )}

                    </div>

                    <div class="info">

                        ${
                            entreprise.adresse
                                ?
                                escapeHtmlPeye(
                                    entreprise.adresse
                                )
                                :
                                ""
                        }

                        ${
                            entreprise.telephone
                                ?
                                `
                                    <br>
                                    Tél :
                                    ${escapeHtmlPeye(
                                        entreprise.telephone
                                    )}
                                `
                                :
                                ""
                        }

                        ${
                            entreprise.email
                                ?
                                `
                                    <br>
                                    ${escapeHtmlPeye(
                                        entreprise.email
                                    )}
                                `
                                :
                                ""
                        }

                    </div>

                    <div class="titre">
                        REÇU DE VENTE
                    </div>

                </div>

                <div class="ligne"></div>

                <div class="transaction">

                    <strong>
                        Transaction :
                    </strong>

                    ${escapeHtmlPeye(
                        numeroTransaction
                    )}

                    <br>

                    <strong>
                        Date :
                    </strong>

                    ${escapeHtmlPeye(
                        dateTexte
                    )}

                    <br>

                    <strong>
                        Heure :
                    </strong>

                    ${escapeHtmlPeye(
                        heureTexte
                    )}

                </div>

                <div class="ligne"></div>

                ${lignes}

                <div class="ligne"></div>

                <div class="totaux">

                    <div class="ligne-total">

                        <span>
                            SOUS-TOTAL
                        </span>

                        <strong>

                            ${formatMoneyPOS(
                                sousTotal
                            )}

                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}

                        </strong>

                    </div>

                    <div class="ligne-total">

                        <span>
                            TAKS
                        </span>

                        <strong>

                            ${formatMoneyPOS(
                                taks
                            )}

                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}

                        </strong>

                    </div>

                    <div class="ligne-total">

                        <span>
                            RABÈ
                        </span>

                        <strong>

                            ${formatMoneyPOS(
                                rabe
                            )}

                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}

                        </strong>

                    </div>

                    <div
                        class="
                            ligne-total
                            grand-total
                        "
                    >

                        <span>
                            TOTAL
                        </span>

                        <strong>

                            ${formatMoneyPOS(
                                total
                            )}

                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}

                        </strong>

                    </div>

                </div>

                <div class="ligne"></div>

                <div class="paiement">

                    <div class="ligne-total">

                        <span>
                            PEMAN :
                        </span>

                        <strong>
                            ESPÈS
                        </strong>

                    </div>

                    <div class="ligne-total">

                        <span>
                            KLIYAN BAY :
                        </span>

                        <strong>

                            ${formatMoneyPOS(
                                montantBay
                            )}

                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}

                        </strong>

                    </div>

                    <div class="ligne-total">

                        <span>
                            MONNEN :
                        </span>

                        <strong>

                            ${formatMoneyPOS(
                                monnen
                            )}

                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}

                        </strong>

                    </div>

                </div>

                <div class="ligne"></div>

                <div class="centre">

                    <div class="merci">
                        MÈSI PASKE W ACHTE NAN MEN NOU!
                    </div>

                    <div class="footer">
                        Resi sa se prèv peman ou.
                    </div>

                </div>

            </div>

            <script>

                window.onload = function () {

                    setTimeout(
                        function () {

                            window.focus();

                            window.print();

                        },
                        500
                    );

                };

            </script>

        </body>

        </html>

    `);

    fenetre.document.close();

}


// ======================================================
// FORMAT MONEY POS
// ======================================================

function formatMoneyPOS(
    montant
) {

    const valeur =
        Number(
            montant
        );

    if (
        !Number.isFinite(
            valeur
        )
    ) {

        return "0.00";

    }

    return valeur.toLocaleString(
        "fr-FR",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );

}


// ======================================================
// MESSAGE PEYE
// ======================================================

function afficherMessagePeye(
    message,
    type = "info"
) {

    const element =
        document.querySelector(
            "#messagePeye"
        );

    if (!element) {

        return;

    }

    if (!message) {

        element.innerHTML =
            "";

        return;

    }

    element.innerHTML = `

        <div
            class="
                alert
                alert-${type}
                mb-0
            "
        >

            ${escapeHtmlPeye(
                message
            )}

        </div>

    `;

}


// ======================================================
// ESCAPE HTML
// ======================================================

function escapeHtmlPeye(
    valeur
) {

    if (
        valeur === null
        ||
        valeur === undefined
    ) {

        return "";

    }

    return String(
        valeur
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


// ======================================================
// FÈMEN MODAL PEYE
// ======================================================

function fermerModalPeye() {

    const modal =
        document.querySelector(
            "#modalPeye"
        );

    if (!modal) {

        return;

    }

    if (
        typeof bootstrap ===
        "undefined"
    ) {

        return;

    }

    const instance =
        bootstrap.Modal
            .getInstance(
                modal
            )
        ||
        bootstrap.Modal
            .getOrCreateInstance(
                modal
            );

    instance.hide();

}


// ======================================================
// OUVRI MODAL DEVI
// ======================================================

function ouvrirModalDevi() {

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        notify.info(
            "Panye a vid. Ajoute pwodwi anvan ou kreye devis la."
        );

        return;

    }

    if (
        typeof bootstrap ===
        "undefined"
    ) {

        return;

    }

    const modal =
        document.querySelector(
            "#modalDevi"
        );

    if (!modal) {

        console.error(
            "#modalDevi pa jwenn."
        );

        return;

    }

    const numero =
        genererNumeroDevi();

    const numeroElement =
        document.querySelector(
            "#numeroDevi"
        );

    if (numeroElement) {

        numeroElement.textContent =
            numero;

    }

    const dateElement =
        document.querySelector(
            "#dateDevi"
        );

    if (dateElement) {

        dateElement.textContent =
            new Date()
                .toLocaleDateString(
                    "fr-FR"
                );

    }

    chargerInformationsCompagnie();

    const nomClient =
        document.querySelector(
            "#nomClientDevi"
        );

    const adresseClient =
        document.querySelector(
            "#adresseClientDevi"
        );

    if (nomClient) {

        nomClient.value =
            "Client par défaut";

    }

    if (adresseClient) {

        adresseClient.value =
            "";

    }

    afficherProduitsDevi();

    afficherTotauxDevi();

    bootstrap.Modal
        .getOrCreateInstance(
            modal
        )
        .show();

}


// ======================================================
// GENERER NUMERO DEVI
// ======================================================

function genererNumeroDevi() {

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

    const cle =
        "softinfo_dernier_numero_devi";

    let numero =
        Number(
            localStorage.getItem(
                cle
            )
            ||
            0
        );

    numero += 1;

    localStorage.setItem(
        cle,
        numero
    );

    return (
        "DEV-"
        +
        annee
        +
        mois
        +
        jour
        +
        "-"
        +
        String(numero)
            .padStart(
                3,
                "0"
            )
    );

}


// ======================================================
// CHARGER INFORMATIONS COMPAGNIE
// ======================================================

function chargerInformationsCompagnie() {

    const entreprise =
        getConfigurationEntreprise();

    const nom =
        document.querySelector(
            "#nomCompagnieDevi"
        );

    const adresse =
        document.querySelector(
            "#adresseCompagnieDevi"
        );

    const telephone =
        document.querySelector(
            "#telephoneCompagnieDevi"
        );

    const email =
        document.querySelector(
            "#emailCompagnieDevi"
        );

    const logo =
        document.querySelector(
            "#logoDevi"
        );

    const placeholder =
        document.querySelector(
            "#logoPlaceholderDevi"
        );

    if (nom) {

        nom.textContent =
            entreprise.compagnie;

    }

    if (adresse) {

        adresse.textContent =
            entreprise.adresse;

    }

    if (telephone) {

        telephone.textContent =
            entreprise.telephone
                ?
                "Tél : "
                +
                entreprise.telephone
                :
                "";

    }

    if (email) {

        email.textContent =
            entreprise.email
                ?
                "Email : "
                +
                entreprise.email
                :
                "";

    }

    if (
        logo
        &&
        entreprise.logo
    ) {

        logo.src =
            entreprise.logo;

        logo.style.display =
            "block";

        if (placeholder) {

            placeholder.style.display =
                "none";

        }

        logo.onerror =
            function () {

                console.warn(
                    "Impossible de charger le logo :",
                    entreprise.logo
                );

                logo.style.display =
                    "none";

                if (placeholder) {

                    placeholder.style.display =
                        "block";

                }

            };

    }
    else {

        if (logo) {

            logo.style.display =
                "none";

        }

        if (placeholder) {

            placeholder.style.display =
                "block";

        }

    }

}


// ======================================================
// AFFICHER PRODUITS DEVI
// ======================================================

function afficherProduitsDevi() {

    const tbody =
        document.querySelector(
            "#listeProduitDevi"
        );

    if (!tbody) {

        return;

    }

    tbody.innerHTML =
        "";

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        tbody.innerHTML = `

            <tr>

                <td
                    colspan="5"
                    class="text-center text-muted"
                >
                    Aucun produit dans le panier
                </td>

            </tr>

        `;

        return;

    }

    panye.forEach(
        (item, index) => {

            const quantite =
                Number(
                    item.kantite
                    ??
                    item.quantite
                    ??
                    0
                );

            const prix =
                Number(
                    item.prixVente
                    ??
                    item.prixInite
                    ??
                    item.prixUnitaire
                    ??
                    item.prix
                    ??
                    0
                );

            const montant =
                quantite *
                prix;

            const nom =
                item.deskripsyon
                ??
                item.description
                ??
                item.nom
                ??
                "Produit";

            const ligne =
                document.createElement(
                    "tr"
                );

            ligne.innerHTML = `

                <td>
                    ${index + 1}
                </td>

                <td>
                    ${escapeHtmlPeye(nom)}
                </td>

                <td class="text-center">
                    ${quantite}
                </td>

                <td class="text-end">
                    ${formatMoneyDevi(prix)}
                    ${escapeHtmlPeye(
                        getConfigurationEntreprise().devise
                    )}
                </td>

                <td class="text-end fw-bold">
                    ${formatMoneyDevi(montant)}
                    ${escapeHtmlPeye(
                        getConfigurationEntreprise().devise
                    )}
                </td>

            `;

            tbody.appendChild(
                ligne
            );

        }
    );

}


// ======================================================
// FORMAT MONNAIE DEVI
// ======================================================

function formatMoneyDevi(
    montant
) {

    const valeur =
        Number(
            montant
        );

    if (
        !Number.isFinite(
            valeur
        )
    ) {

        return "0.00";

    }

    return valeur.toLocaleString(
        "fr-FR",
        {
            minimumFractionDigits:
                2,

            maximumFractionDigits:
                2
        }
    );

}


// ======================================================
// AFFICHER TOTAUX DEVI
// ======================================================

function afficherTotauxDevi() {

    const stats =
        meteStatistik();

    const sousTotal =
        Number(
            stats?.sousTotal || 0
        );

    const taxe =
        Number(
            stats?.taks ?? 0
        );

    const rabe =
        Number(
            stats?.rabe ?? 0
        );

    const grandTotal =
        Number(
            stats?.grandTotal || 0
        );

    const entreprise =
        getConfigurationEntreprise();

    const sousTotalElement =
        document.querySelector(
            "#sousTotalDevi"
        );

    const taxeElement =
        document.querySelector(
            "#taxeDevi"
        );

    const rabeElement =
        document.querySelector(
            "#rabeDevi"
        );

    const grandTotalElement =
        document.querySelector(
            "#grandTotalDevi"
        );

    if (sousTotalElement) {

        sousTotalElement.textContent =
            `${formatMoneyDevi(
                sousTotal
            )} ${entreprise.devise}`;

    }

    if (taxeElement) {

        taxeElement.textContent =
            `${formatMoneyDevi(
                taxe
            )} ${entreprise.devise}`;

    }

    if (rabeElement) {

        rabeElement.textContent =
            `${formatMoneyDevi(
                rabe
            )} ${entreprise.devise}`;

    }

    if (grandTotalElement) {

        grandTotalElement.textContent =
            `${formatMoneyDevi(
                grandTotal
            )} ${entreprise.devise}`;

    }

}


// ======================================================
// IMPRIMER DEVIS
// ======================================================

function imprimerDevi() {

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        notify.info(
            "Panye a vid."
        );

        return;

    }

    const entreprise =
        getConfigurationEntreprise();

    const numero =
        document.querySelector(
            "#numeroDevi"
        )
        ?.textContent
        ?.trim()
        ||
        genererNumeroDevi();

    const date =
        document.querySelector(
            "#dateDevi"
        )
        ?.textContent
        ?.trim()
        ||
        new Date()
            .toLocaleDateString(
                "fr-FR"
            );

    const nomClient =
        document.querySelector(
            "#nomClientDevi"
        )
        ?.value
        ?.trim()
        ||
        "";

    const adresseClient =
        document.querySelector(
            "#adresseClientDevi"
        )
        ?.value
        ?.trim()
        ||
        "";

    const stats =
        meteStatistik();

    const sousTotal =
        Number(
            stats?.sousTotal || 0
        );

    const taxe =
        Number(
            stats?.taks ?? 0
        );

    const rabe =
        Number(
            stats?.rabe ?? 0
        );

    const grandTotal =
        Number(
            stats?.grandTotal || 0
        );

    let lignesProduits =
        "";

    panye.forEach(
        item => {

            const quantite =
                Number(
                    item.kantite
                    ??
                    item.quantite
                    ??
                    0
                );

            const prix =
                Number(
                    item.prixVente
                    ??
                    item.prixInite
                    ??
                    item.prixUnitaire
                    ??
                    item.prix
                    ??
                    0
                );

            const montant =
                quantite *
                prix;

            const description =
                item.deskripsyon
                ??
                item.nom
                ??
                item.description
                ??
                "PRODUIT";

            lignesProduits += `

                <tr>

                    <td class="qte">
                        ${quantite}
                    </td>

                    <td class="description">
                        ${escapeHtmlPeye(
                            description
                        )}
                    </td>

                    <td class="prix">

                        <span class="devise">
                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}
                        </span>

                        <span>
                            ${formatMoneyDevi(
                                prix
                            )}
                        </span>

                    </td>

                    <td class="montant">

                        <span class="devise">
                            ${escapeHtmlPeye(
                                entreprise.devise
                            )}
                        </span>

                        <strong>
                            ${formatMoneyDevi(
                                montant
                            )}
                        </strong>

                    </td>

                </tr>

            `;

        }
    );

    const logoHtml =
        entreprise.logo

            ?

            `
                <div class="logo-container">

                    <img
                        src="${escapeHtmlPeye(
                            entreprise.logo
                        )}"
                        alt="Logo entreprise"
                        class="logo"
                    >

                </div>
            `

            :

            `
                <div class="logo-container">

                    <div class="logo-text">

                        ${escapeHtmlPeye(
                            entreprise.compagnie
                        )}

                    </div>

                </div>
            `;

    const fenetre =
        window.open(
            "",
            "_blank",
            "width=1100,height=900"
        );

    if (!fenetre) {

        return;

    }

    fenetre.document.write(`

        <!DOCTYPE html>

        <html lang="fr">

        <head>

            <meta charset="UTF-8">

            <meta
                name="viewport"
                content="
                    width=device-width,
                    initial-scale=1.0
                "
            >

            <title>

                DEVIS ${escapeHtmlPeye(
                    numero
                )}

            </title>

            <style>

                * {
                    box-sizing: border-box;
                }

                @page {
                    size: A4;
                    margin: 7mm;
                }

                html,
                body {
                    margin: 0;
                    padding: 0;
                    width: 100%;
                    font-family:
                        Arial,
                        Helvetica,
                        sans-serif;
                    color: #1d2733;
                    background: white;
                }

                .document {
                    width: 100%;
                    min-height: 270mm;
                    position: relative;
                }

                .titre-devis {
                    text-align: center;
                    font-size: 28px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    margin-bottom: 15px;
                    padding-top: 5px;
                }

                .header {
                    display: grid;
                    grid-template-columns:
                        56% 44%;
                    margin-bottom: 20px;
                    min-height: 150px;
                }

                .company {
                    padding-right: 20px;
                }

                .logo-container {
                    height: 100px;
                    display: flex;
                    align-items: center;
                    margin-bottom: 15px;
                }

                .logo {
                    max-width: 290px;
                    max-height: 100px;
                    object-fit: contain;
                    object-position:
                        left center;
                }

                .logo-text {
                    font-size: 32px;
                    font-weight: bold;
                }

                .company-info {
                    font-size: 16px;
                    line-height: 1.7;
                    letter-spacing: 0.5px;
                }

                .devis-info {
                    display: grid;
                    grid-template-columns:
                        50% 50%;
                    border: 1px solid #555;
                    align-self: end;
                    min-height: 115px;
                }

                .devis-labels {
                    background: #dce7f2;
                    font-weight: bold;
                    text-align: right;
                    padding: 6px 20px;
                    border-right: 1px solid #555;
                    display: flex;
                    flex-direction: column;
                    justify-content:
                        space-around;
                    font-size: 15px;
                }

                .devis-values {
                    display: flex;
                    flex-direction: column;
                }

                .devis-values div {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    padding: 5px 14px;
                    border-bottom: 1px solid #777;
                    font-size: 15px;
                }

                .devis-values div:last-child {
                    border-bottom: none;
                }

                .numero-devis {
                    font-weight: bold;
                    font-size: 16px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    table-layout: fixed;
                }

                thead {
                    background: #d4e1ee;
                }

                th {
                    border: 1px solid #444;
                    padding: 12px 8px;
                    text-align: center;
                    font-size: 16px;
                    font-weight: bold;
                    letter-spacing: 1px;
                }

                td {
                    border: 1px solid #555;
                    padding: 10px;
                    vertical-align: top;
                    font-size: 15px;
                }

                .qte {
                    width: 12%;
                    text-align: center;
                    font-weight: bold;
                }

                .description {
                    width: 43%;
                    font-weight: bold;
                }

                .prix {
                    width: 22%;
                    text-align: right;
                }

                .montant {
                    width: 23%;
                    text-align: right;
                }

                .devise {
                    float: left;
                    font-weight: bold;
                }

                .espace-produits {
                    height: 105px;
                    border-left: 1px solid #555;
                    border-right: 1px solid #555;
                    border-bottom: 1px solid #555;
                }

                .reglements {
                    border: 1px solid #555;
                    border-top: none;
                }

                .titre-reglement {
                    text-align: center;
                    font-size: 17px;
                    font-weight: bold;
                    padding: 12px;
                    border-bottom: 1px solid #555;
                    letter-spacing: 1px;
                }

                .table-totaux {
                    display: grid;
                    grid-template-columns:
                        14% 25% 18% 20% 23%;
                }

                .total-box {
                    min-height: 70px;
                    border-right: 1px solid #555;
                    text-align: center;
                }

                .total-box:last-child {
                    border-right: none;
                }

                .total-label {
                    padding: 10px 5px;
                    font-size: 15px;
                    font-weight: bold;
                    border-bottom: 1px solid #777;
                    min-height: 35px;
                }

                .total-value {
                    padding: 10px;
                    font-size: 17px;
                    font-weight: bold;
                    display: flex;
                    justify-content:
                        space-between;
                    align-items: center;
                }

                .taxe-label {
                    background: #9ebbd6;
                }

                .sous-total-value {
                    background: #9ebbd6;
                }

                .grand-total-value {
                    background: #fff200;
                    font-size: 22px;
                }

                .signature-zone {
                    height: 170px;
                    position: relative;
                    border: 1px solid #777;
                    border-top: none;
                }

                .signature {
                    position: absolute;
                    right: 30px;
                    bottom: 30px;
                    width: 40%;
                    text-align: center;
                }

                .signature-line {
                    border-top: 1px solid #444;
                    margin-bottom: 12px;
                }

                .signature-text {
                    font-size: 16px;
                    font-weight: bold;
                    letter-spacing: 1px;
                }

                #modalDevi .modal-dialog {
                    height: calc(100vh - 40px);
                    max-height: 850px;
                    margin: 20px auto;
                }

                #modalDevi .modal-content {
                    height: 100%;
                    max-height: 100%;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }

                #modalDevi .modal-header {
                    flex-shrink: 0;
                }

                #modalDevi .modal-body {
                    flex: 1;
                    overflow-y: auto;
                    min-height: 0;
                }

                #modalDevi .modal-footer {
                    flex-shrink: 0;
                    margin-top :0;
                    background: #fff;
                    border-top: 1px solid #dee2e6;
                    z-index: 2;
                }

                #modalDevi .devis-produits-scroll {
                    max-height: 280px;
                    overflow-y: auto;
                    border: 1px solid #dee2e6;
                    border-radius: 6px;
                }

                #modalDevi .devis-produits-scroll thead th {
                    position: sticky;
                    top: 0;
                    z-index: 3;
                }

                @media print {

                    body {
                        -webkit-print-color-adjust:
                            exact;

                        print-color-adjust:
                            exact;
                    }

                }

            </style>

        </head>

        <body>

            <div class="document">

                <div class="titre-devis">
                    DEVIS
                </div>

                <div class="header">

                    <div class="company">

                        ${logoHtml}

                        <div class="company-info">

                            ${escapeHtmlPeye(
                                entreprise.adresse
                            )}

                            <br>

                            <strong>
                                Tel:
                            </strong>

                            ${escapeHtmlPeye(
                                entreprise.telephone
                            )}

                            <br>

                            <strong>
                                email :
                            </strong>

                            ${escapeHtmlPeye(
                                entreprise.email
                            )}

                        </div>

                    </div>

                    <div class="devis-info">

                        <div class="devis-labels">

                            <div>
                                # DEVIS
                            </div>

                            <div>
                                Date
                            </div>

                            <div>
                                Nom Client
                            </div>

                            <div>
                                Adresse
                            </div>

                        </div>

                        <div class="devis-values">

                            <div class="numero-devis">

                                ${escapeHtmlPeye(
                                    numero
                                )}

                            </div>

                            <div>

                                ${escapeHtmlPeye(
                                    date
                                )}

                            </div>

                            <div>

                                ${escapeHtmlPeye(
                                    nomClient
                                )}

                            </div>

                            <div>

                                ${escapeHtmlPeye(
                                    adresseClient
                                )}

                            </div>

                        </div>

                    </div>

                </div>

                <table>

                    <thead>

                        <tr>

                            <th style="width:12%;">
                                QTE
                            </th>

                            <th style="width:43%;">
                                DESCRIPTION
                            </th>

                            <th style="width:22%;">
                                PRIX UNITAIRE
                            </th>

                            <th style="width:23%;">
                                MONTANT
                            </th>

                        </tr>

                    </thead>

                    <tbody>

                        ${lignesProduits}

                    </tbody>

                </table>

                <div class="espace-produits">
                </div>

                <div class="reglements">

                    <div class="titre-reglement">
                        REGLEMENTS
                    </div>

                    <div class="table-totaux">

                        <div class="total-box">

                            <div
                                class="
                                    total-label
                                    taxe-label
                                "
                            >
                                TAXE
                            </div>

                            <div class="total-value">

                                <span>
                                    ${escapeHtmlPeye(
                                        entreprise.devise
                                    )}
                                </span>

                                <span>
                                    ${formatMoneyDevi(
                                        taxe
                                    )}
                                </span>

                            </div>

                        </div>

                        <div class="total-box">

                            <div class="total-label">
                                SOUS TOTAL
                            </div>

                            <div
                                class="
                                    total-value
                                    sous-total-value
                                "
                            >

                                <span>
                                    ${escapeHtmlPeye(
                                        entreprise.devise
                                    )}
                                </span>

                                <span>
                                    ${formatMoneyDevi(
                                        sousTotal
                                    )}
                                </span>

                            </div>

                        </div>

                        <div class="total-box">

                            <div class="total-label">
                                RABAIS
                            </div>

                            <div class="total-value">

                                <span>
                                    ${escapeHtmlPeye(
                                        entreprise.devise
                                    )}
                                </span>

                                <span>
                                    ${formatMoneyDevi(
                                        rabe
                                    )}
                                </span>

                            </div>

                        </div>

                        <div class="total-box">

                            <div class="total-label">
                                VERSEMENT
                            </div>

                            <div class="total-value">

                                <span>
                                    ${escapeHtmlPeye(
                                        entreprise.devise
                                    )}
                                </span>

                                <span>
                                    -
                                </span>

                            </div>

                        </div>

                        <div class="total-box">

                            <div class="total-label">
                                TOTAL
                            </div>

                            <div
                                class="
                                    total-value
                                    grand-total-value
                                "
                            >

                                <span>
                                    ${escapeHtmlPeye(
                                        entreprise.devise
                                    )}
                                </span>

                                <span>
                                    ${formatMoneyDevi(
                                        grandTotal
                                    )}
                                </span>

                            </div>

                        </div>

                    </div>

                </div>

                <div class="signature-zone">

                    <div class="signature">

                        <div class="signature-line">
                        </div>

                        <div class="signature-text">
                            SIGNATURE AUTORISEE
                        </div>

                    </div>

                </div>

            </div>

            <script>

                window.onload =
                    function () {

                        setTimeout(
                            function () {

                                window.focus();

                                window.print();

                            },
                            500
                        );

                    };

            </script>

        </body>

        </html>

    `);

    fenetre.document.close();

}


// ======================================================
// OUVRI MODAL RABE
// ======================================================

function ouvrirModalRabe() {

    const modal =
        document.querySelector(
            "#modalRabe"
        );

    if (!modal) {

        console.error(
            "#modalRabe pa jwenn."
        );

        return;

    }

    if (
        typeof bootstrap ===
        "undefined"
    ) {

        return;

    }

    chargerTauxRabe();

    bootstrap.Modal
        .getOrCreateInstance(
            modal
        )
        .show();

}


// ======================================================
// APLIKE RABE
//
// NORMAL = MONTAN HTG
// DETAIL/GROSSISTE = %
// ======================================================

// ======================================================
// APLIKE RABE
// ======================================================

function appliquerRabe() {

    const select =
        document.querySelector(
            "#typeClientRabais"
        );

    const input =
        document.querySelector(
            "#tauxRabe"
        );

    if (!select || !input) {

        console.error(
            "❌ Eleman RABE yo pa jwenn."
        );

        return;
    }


    const typeClient =
        select.value;


    const valeur =
        Number(
            input.value || 0
        );


    // ==================================================
    // VALIDASYON JENERAL
    // ==================================================

    if (
        !Number.isFinite(valeur)
        ||
        valeur < 0
    ) {

        notify.error(
            "Valè RABÈ a pa valid."
        );

        return;
    }


    // ==================================================
    // VERIFYE PANIER
    // ==================================================

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        notify.error(
            "Panye a vid."
        );

        return;
    }


    // ==================================================
    // CLIENT SPÉCIAL
    // MONTAN AN HTG
    // ==================================================

    if (
        typeClient ===
        "clientSpecial"
    ) {

        const statsAvant =
            meteStatistik();


        // Montan RABÈ a pa dwe pi gran
        // pase sous-total la.

        if (
            valeur >
            statsAvant.sousTotal
        ) {

            notify.error(
                "Montan RABÈ a pa kapab pi gran pase total vant lan."
            );

            return;
        }


        setTypeRabe(
            "CLIENT_SPECIAL"
        );

        setMontantRabe(
            valeur
        );


        const stats =
            meteStatistik();


        // Fèmen modal la

        const modalElement =
            document.querySelector(
                "#modalRabe"
            );

        if (
            modalElement
            &&
            typeof bootstrap !==
            "undefined"
        ) {

            const modal =
                bootstrap.Modal
                    .getInstance(
                        modalElement
                    )
                ||
                bootstrap.Modal
                    .getOrCreateInstance(
                        modalElement
                    );

            modal.hide();
        }


        notify.success(
            `RABÈ CLIENT SPÉCIAL ${formatMoney(valeur)} HTG aplike sou vant lan.`
        );


        console.log(
            "✅ RABÈ CLIENT SPÉCIAL :",
            {
                typeClient,
                montant: valeur,
                statistiques: stats
            }
        );


        return;
    }


    // ==================================================
    // NORMAL / DETAIL / GROSSISTE
    // YO SE POUCENTAJ
    // ==================================================

    if (
        valeur > 100
    ) {

        notify.error(
            "Taux RABÈ a pa kapab depase 100%."
        );

        return;
    }


    setTauxRabe(
        valeur
    );


    const stats =
        meteStatistik();


    // ==================================================
    // FÈMEN MODAL
    // ==================================================

    const modalElement =
        document.querySelector(
            "#modalRabe"
        );

    if (
        modalElement
        &&
        typeof bootstrap !==
        "undefined"
    ) {

        const modal =
            bootstrap.Modal
                .getInstance(
                    modalElement
                )
            ||
            bootstrap.Modal
                .getOrCreateInstance(
                    modalElement
                );

        modal.hide();
    }


    notify.success(
        `RABÈ ${valeur}% aplike sou vant lan.`
    );


    console.log(
        "✅ RABÈ APLIKE :",
        {
            typeClient,
            taux: valeur,
            statistiques: stats
        }
    );
}

// ======================================================
// OUVRI MODAL KREDI
// ======================================================

function ouvrirModalKredi() {

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        return;

    }

    const modal =
        document.querySelector(
            "#modalKredi"
        );

    if (!modal) {

        return;

    }

    if (
        typeof bootstrap ===
        "undefined"
    ) {

        return;

    }

    const stats =
        meteStatistik();

    const total =
        Number(
            stats?.grandTotal || 0
        );

    const totalElement =
        document.querySelector(
            "#totalKrediModal"
        );

    if (totalElement) {

        totalElement.textContent =
            `${total.toFixed(2)} HTG`;

    }

    const montantInput =
        document.querySelector(
            "#montantPayeKredi"
        );

    if (montantInput) {

        montantInput.value =
            "0";

    }

    const resteElement =
        document.querySelector(
            "#resteKrediModal"
        );

    if (resteElement) {

        resteElement.textContent =
            `${total.toFixed(2)} HTG`;

    }

    const nomInput =
        document.querySelector(
            "#nomClientKredi"
        );

    const telephoneInput =
        document.querySelector(
            "#telephoneClientKredi"
        );

    if (nomInput) {

        nomInput.value =
            "";

    }

    if (telephoneInput) {

        telephoneInput.value =
            "";

    }

    const message =
        document.querySelector(
            "#messageKredi"
        );

    if (message) {

        message.innerHTML =
            "";

    }

    bootstrap.Modal
        .getOrCreateInstance(
            modal
        )
        .show();

    setTimeout(
        () => {

            nomInput?.focus();

        },
        300
    );

}


// ======================================================
// FÈMEN MODAL KREDI
// ======================================================

function fermerModalKredi() {

    const modal =
        document.querySelector(
            "#modalKredi"
        );

    if (!modal) {

        console.warn(
            "#modalKredi pa jwenn pou fèmen."
        );

        return;

    }

    if (
        typeof bootstrap ===
        "undefined"
    ) {

        console.warn(
            "Bootstrap pa chaje."
        );

        return;

    }

    const instance =
        bootstrap.Modal
            .getInstance(
                modal
            )
        ||
        bootstrap.Modal
            .getOrCreateInstance(
                modal
            );

    instance.hide();

}


// ======================================================
// TRAITER VENTE KREDI
// ======================================================

async function traiterKredi() {

    if (
        !Array.isArray(panye)
        ||
        panye.length === 0
    ) {

        showSoftMessage(
            "Panye a vid.",
            "warning"
        );

        return;

    }

    const stats =
        meteStatistik();

    const total =
        Number(
            stats?.grandTotal || 0
        );

    const sousTotal =
        Number(
            stats?.sousTotal || 0
        );

    const taks =
        Number(
            stats?.taks || 0
        );

    const rabe =
        Number(
            stats?.rabe || 0
        );

    if (
        !Number.isFinite(total)
        ||
        total <= 0
    ) {

        showSoftMessage(
            "Total vant lan pa valid.",
            "danger"
        );

        return;

    }

    const nomInput =
        document.querySelector(
            "#nomClientKredi"
        );

    const telephoneInput =
        document.querySelector(
            "#telephoneClientKredi"
        );

    const montantInput =
        document.querySelector(
            "#montantPayeKredi"
        );

    const nom =
        nomInput?.value
            ?.trim()
        ||
        "";

    const telephone =
        telephoneInput?.value
            ?.trim()
        ||
        "";

    const montantPaye =
        Number(
            montantInput?.value
            ||
            0
        );

    if (!nom) {

        showSoftMessage(
            "Antre non kliyan an.",
            "warning"
        );

        nomInput?.focus();

        return;

    }

    if (
        !Number.isFinite(
            montantPaye
        )
        ||
        montantPaye < 0
    ) {

        showSoftMessage(
            "Montan peye a pa valid.",
            "danger"
        );

        montantInput?.focus();

        return;

    }

    if (
        montantPaye > total
    ) {

        showSoftMessage(
            "Montan peye a pa kapab depase total kredi a.",
            "warning"
        );

        montantInput?.focus();

        return;

    }

    const resteKredi =
        Math.max(
            0,
            total - montantPaye
        );

    const panier =
        panye.map(
            item => ({

                ...item,

                prixVente:
                    Number(
                        item.prixVente
                        ??
                        item.prixInite
                        ??
                        item.prixUnitaire
                        ??
                        item.prix
                        ??
                        0
                    ),

                prixInite:
                    Number(
                        item.prixVente
                        ??
                        item.prixInite
                        ??
                        item.prixUnitaire
                        ??
                        item.prix
                        ??
                        0
                    ),

                prixAchat:
                    Number(
                        item.prixAchat
                        ??
                        item.coutAchat
                        ??
                        0
                    )

            })
        );

    // ==================================================
    // 1. BASE LOCALE (source de vérité)
    // ==================================================

    const clientKredi =
        creerOuRecupererClient({
            nom,
            telephone
        });

    const enregistrementKredi =
        await enregistrerVenteDansBase(
            demandeVenteDepuisPanier(
                panier,
                {
                    rabe,
                    // Client créé ou retrouvé dans la base, dans la même opération que la vente.
                    client: {
                        id:
                            clientKredi?.id,
                        nom,
                        telephone
                    },
                    taxeAppliquee:
                        Number(stats?.tauxTaks || 0) > 0,
                    totalAffiche:
                        total,
                    paiements:
                        montantPaye > 0
                            ? [
                                {
                                    mode: "CASH",
                                    devise: "HTG",
                                    montantCentimes:
                                        versCentimes(montantPaye)
                                }
                            ]
                            : []
                }
            ),
            message =>
                showSoftMessage(
                    message,
                    "danger"
                )
        );

    if (!enregistrementKredi.ok) {
        return;
    }

    // ==================================================
    // 2. ANCIEN STOCKAGE (écrans existants, en transition)
    // ==================================================

    let transaction;

    try {

        transaction =
            creerTransaction(

                panier,

                {

                    paiement:
                        "KREDI",

                    venteId:
                        enregistrementKredi.vente?.id
                        ||
                        null,

                    statut:
                        "KREDI",

                    client: {

                        nom:
                            nom,

                        telephone:
                            telephone

                    },

                    montantPaye:
                        montantPaye,

                    montantRecu:
                        montantPaye,

                    resteKredi:
                        resteKredi,

                    resteAPayer:
                        resteKredi,

                    remiz:
                        0,

                    sousTotal:
                        sousTotal,

                    taks:
                        taks,

                    rabe:
                        rabe

                }

            );

    }
    catch (erreur) {

        console.error(
            "❌ ERÈ TRANSACTION KREDI :",
            erreur
        );

        showSoftMessage(
            "Transaction kredi a pa kapab fini.",
            "danger"
        );

        return;

    }

    if (!transaction) {

        showSoftMessage(
            "Transaction kredi a pa kapab fini.",
            "danger"
        );

        return;

    }

    try {

        imprimerRecuPOS(

            transaction,

            panier,

            {

                total:
                    total,

                sousTotal:
                    sousTotal,

                taks:
                    taks,

                rabe:
                    rabe,

                montantBay:
                    montantPaye,

                monnen:
                    0,

                typePaiement:
                    "KREDI",

                clientNom:
                    nom,

                clientTelephone:
                    telephone,

                resteKredi:
                    resteKredi,

                resteAPayer:
                    resteKredi

            }

        );

    }
    catch (erreurImpression) {

        console.error(
            "❌ ERÈ ENPRIME RESI KREDI :",
            erreurImpression
        );

        showSoftMessage(
            "Kredi a anrejistre, men resi a pa kapab enprime.",
            "warning"
        );

    }

    fermerModalKredi();

    if (nomInput) {

        nomInput.value =
            "";

    }

    if (telephoneInput) {

        telephoneInput.value =
            "";

    }

    if (montantInput) {

        montantInput.value =
            "0";

    }

    const resteElement =
        document.querySelector(
            "#resteKrediModal"
        );

    if (resteElement) {

        resteElement.textContent =
            "0.00 HTG";

    }

    viderPanye();

    setTauxTaks(0);

    setTauxRabe(0);

    localStorage.setItem(
        TYPE_RABE_KEY,
        "normal"
    );

    meteNanPanye();

    meteStatistik();

    showSoftMessage(
        `Kredi anrejistre avèk siksè. Rès kredi : ${resteKredi.toFixed(2)} HTG`,
        "success"
    );

    console.log(
        "✅ Kredi anrejistre :",
        transaction
    );

}