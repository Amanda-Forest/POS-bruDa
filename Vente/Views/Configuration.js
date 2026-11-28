
// ======================================================
// CONFIGURATION.JS
// KONFIGIRASYON JENERAL SOFT-VANN
//
// 1. BAREM RABÈ
// 2. ITILIZATÈ
// 3. ANTREPRIZ / RESI / FAKTI
// ======================================================


import {
    getConfiguration,
    saveTauxRabais
} from "../Donnees/Storage.js";


import {
    getComptes,
    creerCompte,
    saveComptes,
    getUtilisateurConnecte
} from "../Donnees/ComptesStorage.js";

import {
    apiDisponible,
    appeler
} from "../Donnees/posApi.js";


// ======================================================
// KEY ANTREPRIZ
// ======================================================

const ENTREPRISE_KEY =
    "softvann_entreprise";


// ======================================================
// LOGO DEFAULT
// ======================================================

const LOGO_DEFAULT =
    "/Vente/images/softinfo.png";


// ======================================================
// REKIPERE ENFÒMASYON ANTREPRIZ
// ======================================================

function getEntreprise() {

    try {

        const donnees =
            localStorage.getItem(
                ENTREPRISE_KEY
            );


        if (!donnees) {

            return {

                nom: "",
                adresse: "",
                telephone: "",
                email: "",
                logo: ""

            };

        }


        const entreprise =
            JSON.parse(
                donnees
            );


        return {

            nom:
                entreprise?.nom || "",

            adresse:
                entreprise?.adresse || "",

            telephone:
                entreprise?.telephone || "",

            email:
                entreprise?.email || "",

            logo:
                entreprise?.logo || ""

        };

    }

    catch (error) {

        console.error(
            "Erè nan lekti enfòmasyon antrepriz la :",
            error
        );


        return {

            nom: "",
            adresse: "",
            telephone: "",
            email: "",
            logo: ""

        };

    }

}


// ======================================================
// SOVE ENFÒMASYON ANTREPRIZ
// ======================================================

function saveEntreprise(
    entreprise
) {

    try {

        localStorage.setItem(

            ENTREPRISE_KEY,

            JSON.stringify(
                entreprise
            )

        );


        console.log(
            "Enfòmasyon antrepriz la sove avèk siksè."
        );


        return true;

    }

    catch (error) {

        console.error(
            "Erè pandan anrejistreman antrepriz la :",
            error
        );


        return false;

    }

}


// ======================================================
// VIEW KONFIGIRASYON
// ======================================================

export function configuration() {

    const config =
        getConfiguration();


    // ==============================================
    // VALÈ RABÈ
    // ==============================================

    const rabais =
        config?.rabais || {};


    const normal =
        Number(
            rabais.normal ?? 0
        );


    const detail =
        Number(
            rabais.detail ?? 0
        );


    const grossiste =
        Number(
            rabais.grossiste ?? 0
        );


    // ==============================================
    // ANTREPRIZ
    // ==============================================

    const entreprise =
        getEntreprise();


    // ==============================================
    // ITILIZATÈ
    // ==============================================

    const comptes =
        getComptes();


    const logoAffiche =
        entreprise.logo ||
        LOGO_DEFAULT;


    return `

        <div
            style="
                width: 90%;
                margin-left: auto;
                margin-right: auto;
            "
        >

            <div class="py-3">


                <!-- ================================= -->
                <!-- ENTÈT -->
                <!-- ================================= -->

                <div class="mb-4">

                    <h4 class="fw-bold text-danger">

                        KONFIGIRASYON

                    </h4>

                    <small class="text-muted">

                        Jere paramèt rabè, itilizatè ak
                        enfòmasyon antrepriz ou.

                    </small>

                </div>


                <!-- ================================= -->
                <!-- ONGLET -->
                <!-- ================================= -->

                <ul
                    class="nav nav-tabs mb-4"
                    id="configurationTabs"
                    role="tablist"
                >

                    <li
                        class="nav-item"
                        role="presentation"
                    >

                        <button
                            class="
                                nav-link
                                active
                                fw-semibold
                            "
                            id="tabRabais"
                            data-bs-toggle="tab"
                            data-bs-target="#paneRabais"
                            type="button"
                            role="tab"
                        >

                            BAREM RABÈ

                        </button>

                    </li>


                    <li
                        class="nav-item"
                        role="presentation"
                    >

                        <button
                            class="
                                nav-link
                                fw-semibold
                            "
                            id="tabUtilisateurs"
                            data-bs-toggle="tab"
                            data-bs-target="#paneUtilisateurs"
                            type="button"
                            role="tab"
                        >

                            ITILIZATÈ

                        </button>

                    </li>


                    <li
                        class="nav-item"
                        role="presentation"
                    >

                        <button
                            class="
                                nav-link
                                fw-semibold
                            "
                            id="tabEntreprise"
                            data-bs-toggle="tab"
                            data-bs-target="#paneEntreprise"
                            type="button"
                            role="tab"
                        >

                            ANTREPRIZ / RESI

                        </button>

                    </li>

                </ul>


                <!-- ================================= -->
                <!-- KONTNI ONGLET -->
                <!-- ================================= -->

                <div
                    class="tab-content"
                    id="configurationTabContent"
                >


                    <!-- ================================================= -->
                    <!-- BAREM RABÈ -->
                    <!-- ================================================= -->

                    <div
                        class="
                            tab-pane
                            fade
                            show
                            active
                        "
                        id="paneRabais"
                        role="tabpanel"
                    >

                        <div class="card">

                            <div
                                class="
                                    card-header
                                    bg-danger
                                    text-white
                                "
                            >

                                <strong>
                                    BAREM RABÈ
                                </strong>

                            </div>


                            <div class="card-body">

                                <div class="row g-3">


                                    <!-- KLIYAN NÒMAL -->

                                    <div class="col-md-4">

                                        <div
                                            class="
                                                border
                                                rounded
                                                p-3
                                                h-100
                                            "
                                        >

                                            <label
                                                class="
                                                    form-label
                                                    fw-semibold
                                                "
                                            >

                                                Kliyan nòmal

                                            </label>


                                            <label
                                                class="
                                                    form-label
                                                    small
                                                    text-muted
                                                "
                                            >

                                                Èske pou aplike rabè a?

                                            </label>


                                            <select
                                                class="form-select mb-3"
                                                id="activerRabaisNormal"
                                            >

                                                <option
                                                    value="oui"
                                                    ${
                                                        rabais.normalActif === true
                                                            ? "selected"
                                                            : ""
                                                    }
                                                >
                                                    Wi
                                                </option>


                                                <option
                                                    value="non"
                                                    ${
                                                        rabais.normalActif !== true
                                                            ? "selected"
                                                            : ""
                                                    }
                                                >
                                                    Non
                                                </option>

                                            </select>


                                            <label
                                                class="form-label"
                                            >

                                                Pousantaj rabè

                                            </label>


                                            <div
                                                class="input-group"
                                            >

                                                <input
                                                    type="number"
                                                    class="form-control"
                                                    id="rabaisNormal"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    value="${normal}"
                                                >

                                                <span
                                                    class="input-group-text"
                                                >
                                                    %
                                                </span>

                                            </div>

                                        </div>

                                    </div>


                                    <!-- DETAYAN -->

                                    <div class="col-md-4">

                                        <div
                                            class="
                                                border
                                                rounded
                                                p-3
                                                h-100
                                            "
                                        >

                                            <label
                                                class="
                                                    form-label
                                                    fw-semibold
                                                "
                                            >

                                                Detayan

                                            </label>


                                            <label
                                                class="
                                                    form-label
                                                    small
                                                    text-muted
                                                "
                                            >

                                                Èske pou aplike rabè a?

                                            </label>


                                            <select
                                                class="form-select mb-3"
                                                id="activerRabaisDetail"
                                            >

                                                <option
                                                    value="oui"
                                                    ${
                                                        rabais.detailActif === true
                                                            ? "selected"
                                                            : ""
                                                    }
                                                >
                                                    Wi
                                                </option>


                                                <option
                                                    value="non"
                                                    ${
                                                        rabais.detailActif !== true
                                                            ? "selected"
                                                            : ""
                                                    }
                                                >
                                                    Non
                                                </option>

                                            </select>


                                            <label
                                                class="form-label"
                                            >

                                                Pousantaj rabè

                                            </label>


                                            <div
                                                class="input-group"
                                            >

                                                <input
                                                    type="number"
                                                    class="form-control"
                                                    id="rabaisDetail"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    value="${detail}"
                                                >

                                                <span
                                                    class="input-group-text"
                                                >
                                                    %
                                                </span>

                                            </div>

                                        </div>

                                    </div>


                                    <!-- GROSIS -->

                                    <div class="col-md-4">

                                        <div
                                            class="
                                                border
                                                rounded
                                                p-3
                                                h-100
                                            "
                                        >

                                            <label
                                                class="
                                                    form-label
                                                    fw-semibold
                                                "
                                            >

                                                Grosis

                                            </label>


                                            <label
                                                class="
                                                    form-label
                                                    small
                                                    text-muted
                                                "
                                            >

                                                Èske pou aplike rabè a?

                                            </label>


                                            <select
                                                class="form-select mb-3"
                                                id="activerRabaisGrossiste"
                                            >

                                                <option
                                                    value="oui"
                                                    ${
                                                        rabais.grossisteActif === true
                                                            ? "selected"
                                                            : ""
                                                    }
                                                >
                                                    Wi
                                                </option>


                                                <option
                                                    value="non"
                                                    ${
                                                        rabais.grossisteActif !== true
                                                            ? "selected"
                                                            : ""
                                                    }
                                                >
                                                    Non
                                                </option>

                                            </select>


                                            <label
                                                class="form-label"
                                            >

                                                Pousantaj rabè

                                            </label>


                                            <div
                                                class="input-group"
                                            >

                                                <input
                                                    type="number"
                                                    class="form-control"
                                                    id="rabaisGrossiste"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    value="${grossiste}"
                                                >

                                                <span
                                                    class="input-group-text"
                                                >
                                                    %
                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>


                                <div class="mt-4">

                                    <button
                                        type="button"
                                        class="btn btn-danger"
                                        id="btnEnregistrerRabais"
                                    >

                                        💾 ANREJISTRE MODIFIKASYON

                                    </button>

                                </div>


                                <div
                                    id="messageConfiguration"
                                    class="mt-3"
                                ></div>

                            </div>

                        </div>

                    </div>


                    <!-- ================================================= -->
                    <!-- ITILIZATÈ -->
                    <!-- ================================================= -->

                    <div
                        class="tab-pane fade"
                        id="paneUtilisateurs"
                        role="tabpanel"
                    >

                        <div class="card">

                            <div
                                class="
                                    card-header
                                    bg-primary
                                    text-white
                                    d-flex
                                    justify-content-between
                                    align-items-center
                                "
                            >

                                <strong>
                                    👥 JESYON ITILIZATÈ
                                </strong>


                                <button
                                    type="button"
                                    class="
                                        btn
                                        btn-light
                                        btn-sm
                                        fw-bold
                                    "
                                    id="btnAjouterUtilisateur"
                                >

                                    + AJOUTE ITILIZATÈ

                                </button>

                            </div>


                            <div class="card-body">

                                <div
                                    id="messageUtilisateur"
                                    class="mb-3"
                                ></div>


                                <div
                                    class="table-responsive"
                                >

                                    <table
                                        class="
                                            table
                                            table-bordered
                                            table-hover
                                            align-middle
                                        "
                                    >

                                        <thead
                                            class="table-light"
                                        >

                                            <tr>

                                                <th>
                                                    NON
                                                </th>

                                                <th>
                                                    NON ITILIZATÈ
                                                </th>

                                                <th>
                                                    WÒL
                                                </th>

                                                <th>
                                                    DAT KREYASYON
                                                </th>

                                                <th
                                                    class="text-center"
                                                >
                                                    AKSYON
                                                </th>

                                            </tr>

                                        </thead>


                                        <tbody
                                            id="listeUtilisateurs"
                                        >

                                            ${
                                                genererListeUtilisateurs(
                                                    comptes
                                                )
                                            }

                                        </tbody>

                                    </table>

                                </div>


                                ${
                                    comptes.length === 0
                                        ? `
                                            <div
                                                class="
                                                    alert
                                                    alert-warning
                                                "
                                            >
                                                Pa gen okenn itilizatè
                                                ki anrejistre.
                                            </div>
                                        `
                                        : ""
                                }

                            </div>

                        </div>

                    </div>


                    <!-- ================================================= -->
                    <!-- ANTREPRIZ -->
                    <!-- ================================================= -->

                    <div
                        class="tab-pane fade"
                        id="paneEntreprise"
                        role="tabpanel"
                    >

                        <div class="card">

                            <div
                                class="
                                    card-header
                                    bg-success
                                    text-white
                                "
                            >

                                <strong>
                                    🏢 ENFÒMASYON SOU ANTREPRIZ LA
                                </strong>

                            </div>


                            <div class="card-body">

                                <div
                                    class="
                                        alert
                                        alert-info
                                    "
                                >

                                    Enfòmasyon sa yo ap parèt sou
                                    resi ak fakti kliyan yo.

                                </div>


                                <div class="row g-4">


                                    <!-- ================================= -->
                                    <!-- LOGO -->
                                    <!-- ================================= -->

                                    <div
                                        class="
                                            col-md-4
                                            text-center
                                        "
                                    >

                                        <label
                                            class="
                                                form-label
                                                fw-bold
                                            "
                                        >

                                            LOGO ANTREPRIZ LA

                                        </label>


                                        <div
                                            class="
                                                border
                                                rounded
                                                p-3
                                                mb-3
                                                bg-light
                                            "
                                            style="
                                                min-height:180px;
                                                display:flex;
                                                align-items:center;
                                                justify-content:center;
                                            "
                                        >

                                            <img
                                                id="previewLogoEntreprise"
                                                src="${escapeHtml(logoAffiche)}"
                                                alt="Logo antrepriz"
                                                style="
                                                    max-width:180px;
                                                    max-height:140px;
                                                    width:auto;
                                                    height:auto;
                                                    object-fit:contain;
                                                    display:block;
                                                "
                                                onerror="
                                                    this.onerror=null;
                                                    this.src='${LOGO_DEFAULT}';
                                                "
                                            >

                                        </div>


                                        <input
                                            type="file"
                                            id="logoEntreprise"
                                            class="form-control"
                                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                        >


                                        <small
                                            class="text-muted d-block mt-2"
                                        >

                                            Fòma aksepte :
                                            PNG, JPG, WEBP oswa SVG

                                        </small>


                                        <button
                                            type="button"
                                            id="btnRetirerLogo"
                                            class="
                                                btn
                                                btn-outline-danger
                                                btn-sm
                                                mt-2
                                            "
                                        >

                                            🗑️ RETIRE LOGO

                                        </button>

                                    </div>


                                    <!-- ================================= -->
                                    <!-- ENFÒMASYON ANTREPRIZ -->
                                    <!-- ================================= -->

                                    <div class="col-md-8">


                                        <div class="mb-3">

                                            <label
                                                for="nomEntreprise"
                                                class="form-label fw-bold"
                                            >

                                                NON ANTREPRIZ LA

                                            </label>


                                            <input
                                                type="text"
                                                id="nomEntreprise"
                                                class="form-control"
                                                placeholder="Ekri non antrepriz la"
                                                value="${escapeHtml(
                                                    entreprise.nom
                                                )}"
                                            >

                                        </div>


                                        <div class="mb-3">

                                            <label
                                                for="adresseEntreprise"
                                                class="form-label fw-bold"
                                            >

                                                ADRÈS

                                            </label>


                                            <textarea
                                                id="adresseEntreprise"
                                                class="form-control"
                                                rows="3"
                                                placeholder="Ekri adrès antrepriz la"
                                            >${escapeHtml(
                                                entreprise.adresse
                                            )}</textarea>

                                        </div>


                                        <div class="mb-3">

                                            <label
                                                for="telephoneEntreprise"
                                                class="form-label fw-bold"
                                            >

                                                TELEFÒN

                                            </label>


                                            <input
                                                type="text"
                                                id="telephoneEntreprise"
                                                class="form-control"
                                                placeholder="Egzanp : 37xx-xxxx"
                                                value="${escapeHtml(
                                                    entreprise.telephone
                                                )}"
                                            >

                                        </div>


                                        <div class="mb-3">

                                            <label
                                                for="emailEntreprise"
                                                class="form-label fw-bold"
                                            >

                                                IMÈL

                                            </label>


                                            <input
                                                type="email"
                                                id="emailEntreprise"
                                                class="form-control"
                                                placeholder="egzanp@email.com"
                                                value="${escapeHtml(
                                                    entreprise.email
                                                )}"
                                            >

                                        </div>


                                        <button
                                            type="button"
                                            id="btnEnregistrerEntreprise"
                                            class="
                                                btn
                                                btn-success
                                                fw-bold
                                            "
                                        >

                                            💾 ANREJISTRE ENFÒMASYON YO

                                        </button>


                                    </div>

                                </div>


                                <div
                                    id="messageEntreprise"
                                    class="mt-3"
                                ></div>


                            </div>

                        </div>

                    </div>


                </div>

            </div>

        </div>


        <!-- ================================================= -->
        <!-- MODAL AJOUTE ITILIZATÈ -->
        <!-- ================================================= -->

        <div
            class="modal fade"
            id="modalAjouterUtilisateur"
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
                            bg-primary
                            text-white
                        "
                    >

                        <h5 class="modal-title">
                            ➕ AJOUTE ITILIZATÈ
                        </h5>


                        <button
                            type="button"
                            class="btn-close btn-close-white"
                            data-bs-dismiss="modal"
                        ></button>

                    </div>


                    <div class="modal-body">

                        <div
                            id="messageAjoutUtilisateur"
                            class="mb-3"
                        ></div>


                        <div class="mb-3">

                            <label
                                for="nouveauNomUtilisateur"
                                class="form-label fw-bold"
                            >
                                NON KONPLÈ
                            </label>

                            <input
                                type="text"
                                id="nouveauNomUtilisateur"
                                class="form-control"
                                placeholder="Egzanp : Jean Pierre"
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                for="nouveauUsername"
                                class="form-label fw-bold"
                            >
                                NON ITILIZATÈ
                            </label>

                            <input
                                type="text"
                                id="nouveauUsername"
                                class="form-control"
                                placeholder="Egzanp : jean"
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                for="nouveauPassword"
                                class="form-label fw-bold"
                            >
                                MODPAS
                            </label>

                            <input
                                type="password"
                                id="nouveauPassword"
                                class="form-control"
                                placeholder="Antre modpas la"
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                for="nouveauRole"
                                class="form-label fw-bold"
                            >
                                WÒL
                            </label>

                            <select
                                id="nouveauRole"
                                class="form-select"
                            >

                                <option value="caissier">
                                    Kesye
                                </option>

                                <option value="administrateur">
                                    Administratè
                                </option>

                            </select>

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
                            class="btn btn-primary fw-bold"
                            id="btnConfirmerAjoutUtilisateur"
                        >
                            AJOUTE ITILIZATÈ
                        </button>

                    </div>

                </div>

            </div>

        </div>


        <!-- ================================================= -->
        <!-- MODAL CHANJE MODPAS -->
        <!-- ================================================= -->

        <div
            class="modal fade"
            id="modalChangerPassword"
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

                        <h5 class="modal-title">
                            🔑 CHANJE MODPAS
                        </h5>


                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                        ></button>

                    </div>


                    <div class="modal-body">

                        <input
                            type="hidden"
                            id="passwordUserId"
                        >


                        <div
                            id="messageChangerPassword"
                            class="mb-3"
                        ></div>


                        <div class="mb-3">

                            <label
                                class="form-label fw-bold"
                            >
                                ITILIZATÈ
                            </label>

                            <input
                                type="text"
                                id="passwordUsername"
                                class="form-control"
                                readonly
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                for="nouveauMotDePasse"
                                class="form-label fw-bold"
                            >
                                NOUVO MODPAS
                            </label>

                            <input
                                type="password"
                                id="nouveauMotDePasse"
                                class="form-control"
                                placeholder="Antre nouvo modpas la"
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                for="confirmerMotDePasse"
                                class="form-label fw-bold"
                            >
                                KONFIME MODPAS LA
                            </label>

                            <input
                                type="password"
                                id="confirmerMotDePasse"
                                class="form-control"
                                placeholder="Retape nouvo modpas la"
                            >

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
                            class="btn btn-warning fw-bold"
                            id="btnConfirmerPassword"
                        >
                            CHANJE MODPAS
                        </button>

                    </div>

                </div>

            </div>

        </div>


        <!-- ================================================= -->
        <!-- MODAL CHANJE WÒL -->
        <!-- ================================================= -->

        <div
            class="modal fade"
            id="modalChangerRole"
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
                            bg-info
                            text-white
                        "
                    >

                        <h5 class="modal-title">
                            🔄 CHANJE WÒL ITILIZATÈ
                        </h5>


                        <button
                            type="button"
                            class="btn-close btn-close-white"
                            data-bs-dismiss="modal"
                        ></button>

                    </div>


                    <div class="modal-body">

                        <input
                            type="hidden"
                            id="roleUserId"
                        >


                        <div
                            id="messageChangerRole"
                            class="mb-3"
                        ></div>


                        <div class="mb-3">

                            <label
                                class="form-label fw-bold"
                            >
                                ITILIZATÈ
                            </label>

                            <input
                                type="text"
                                id="roleUsername"
                                class="form-control"
                                readonly
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                for="nouveauRoleUtilisateur"
                                class="form-label fw-bold"
                            >
                                NOUVO WÒL
                            </label>

                            <select
                                id="nouveauRoleUtilisateur"
                                class="form-select"
                            >

                                <option value="caissier">
                                    Kesye
                                </option>

                                <option value="administrateur">
                                    Administratè
                                </option>

                            </select>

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
                            class="btn btn-info text-white fw-bold"
                            id="btnConfirmerRole"
                        >
                            CHANJE WÒL
                        </button>

                    </div>

                </div>

            </div>

        </div>

    `;

}


// ======================================================
// JENEREL LIST ITILIZATÈ
// ======================================================

function genererListeUtilisateurs(
    comptes
) {

    if (!Array.isArray(comptes)) {

        return "";

    }


    return comptes.map(

        compte => {

            const role =
                compte.role ===
                "administrateur"

                    ? "Administratè"

                    : "Kesye";


            const badge =
                compte.role ===
                "administrateur"

                    ? "bg-danger"

                    : "bg-primary";


            const date =
                compte.dateCreation
                    ? new Date(
                        compte.dateCreation
                    ).toLocaleDateString()
                    : "-";


            return `

                <tr>

                    <td>

                        <strong>
                            ${escapeHtml(
                                compte.nom
                            )}
                        </strong>

                    </td>


                    <td>

                        ${escapeHtml(
                            compte.username
                        )}

                    </td>


                    <td>

                        <span
                            class="
                                badge
                                ${badge}
                            "
                        >

                            ${role}

                        </span>

                    </td>


                    <td>

                        ${date}

                    </td>


                    <td
                        class="text-center"
                    >

                        <div
                            class="
                                d-flex
                                justify-content-center
                                flex-wrap
                                gap-1
                            "
                        >

                            <button
                                type="button"
                                class="
                                    btn
                                    btn-warning
                                    btn-sm
                                "
                                data-action="password"
                                data-id="${compte.id}"
                                title="Chanje modpas"
                            >
                                🔑
                            </button>


                            <button
                                type="button"
                                class="
                                    btn
                                    btn-info
                                    btn-sm
                                    text-white
                                "
                                data-action="role"
                                data-id="${compte.id}"
                                title="Chanje wòl"
                            >
                                🔄
                            </button>


                            <button
                                type="button"
                                class="
                                    btn
                                    btn-danger
                                    btn-sm
                                "
                                data-action="delete"
                                data-id="${compte.id}"
                                title="Siprime itilizatè"
                            >
                                🗑️
                            </button>

                        </div>

                    </td>

                </tr>

            `;

        }

    ).join("");

}


// ======================================================
// INITIALIZASYON
// ======================================================

export function initialiserConfiguration() {

    console.log(
        "Konfigirasyon inisyalize"
    );


    // ==============================================
    // RABÈ
    // ==============================================

    const boutonRabais =
        document.querySelector(
            "#btnEnregistrerRabais"
        );


    if (boutonRabais) {

        if (
            boutonRabais.dataset.configurationInit
                !==
            "true"
        ) {

            boutonRabais.dataset.configurationInit =
                "true";


            boutonRabais.addEventListener(
                "click",
                enregistrerConfiguration
            );

        }

    }


    // ==============================================
    // AJOUTE ITILIZATÈ
    // ==============================================

    const btnAjouter =
        document.querySelector(
            "#btnAjouterUtilisateur"
        );


    if (btnAjouter) {

        btnAjouter.addEventListener(
            "click",
            ouvrirModalAjouterUtilisateur
        );

    }


    const btnConfirmerAjout =
        document.querySelector(
            "#btnConfirmerAjoutUtilisateur"
        );


    if (btnConfirmerAjout) {

        btnConfirmerAjout.addEventListener(
            "click",
            ajouterUtilisateur
        );

    }


    initialiserActionsUtilisateurs();


    // ==============================================
    // MODPAS
    // ==============================================

    const btnPassword =
        document.querySelector(
            "#btnConfirmerPassword"
        );


    if (btnPassword) {

        btnPassword.addEventListener(
            "click",
            changerMotDePasse
        );

    }


    // ==============================================
    // WÒL
    // ==============================================

    const btnRole =
        document.querySelector(
            "#btnConfirmerRole"
        );


    if (btnRole) {

        btnRole.addEventListener(
            "click",
            changerRole
        );

    }


    // ==============================================
    // ANTREPRIZ
    // ==============================================

    const btnEntreprise =
        document.querySelector(
            "#btnEnregistrerEntreprise"
        );


    if (btnEntreprise) {

        btnEntreprise.addEventListener(
            "click",
            enregistrerEntreprise
        );

    }


    // ==============================================
    // PREVIEW LOGO
    // ==============================================

    const inputLogo =
        document.querySelector(
            "#logoEntreprise"
        );


    if (inputLogo) {

        inputLogo.addEventListener(
            "change",
            previewLogo
        );

    }


    // ==============================================
    // RETIRE LOGO
    // ==============================================

    const btnRetirerLogo =
        document.querySelector(
            "#btnRetirerLogo"
        );


    if (btnRetirerLogo) {

        btnRetirerLogo.addEventListener(
            "click",
            retirerLogo
        );

    }

}


// ======================================================
// PREVIEW LOGO
// ======================================================

function previewLogo(
    event
) {

    const fichier =
        event.target.files?.[0];


    if (!fichier) {

        return;

    }


    // ==============================================
    // VERIFYE FÒMA
    // ==============================================

    const formatsAksepte = [

        "image/png",
        "image/jpeg",
        "image/webp",
        "image/svg+xml"

    ];


    if (
        !formatsAksepte.includes(
            fichier.type
        )
    ) {

        afficherMessageEntreprise(
            "Fòma logo a pa aksepte. Itilize PNG, JPG, WEBP oswa SVG.",
            "danger"
        );


        event.target.value =
            "";


        return;

    }


    // ==============================================
    // LIMIT 2 MB
    // ==============================================

    if (
        fichier.size >
        2 * 1024 * 1024
    ) {

        afficherMessageEntreprise(
            "Logo a pa dwe depase 2 MB.",
            "danger"
        );


        event.target.value =
            "";


        return;

    }


    const reader =
        new FileReader();


    reader.onload =
        function(e) {

            const image =
                document.getElementById(
                    "previewLogoEntreprise"
                );


            if (!image) {

                console.error(
                    "previewLogoEntreprise pa jwenn."
                );

                return;

            }


            image.src =
                e.target.result;


            image.style.display =
                "block";


            console.log(
                "Preview logo chaje avèk siksè."
            );

        };


    reader.onerror =
        function(error) {

            console.error(
                "Erè FileReader:",
                error
            );


            afficherMessageEntreprise(
                "Nou pa kapab li logo a.",
                "danger"
            );

        };


    reader.readAsDataURL(
        fichier
    );

}


// ======================================================
// ANREJISTRE ANTREPRIZ
// ======================================================

function enregistrerEntreprise() {

    const nom =
        document.querySelector(
            "#nomEntreprise"
        )?.value.trim()
        || "";


    const adresse =
        document.querySelector(
            "#adresseEntreprise"
        )?.value.trim()
        || "";


    const telephone =
        document.querySelector(
            "#telephoneEntreprise"
        )?.value.trim()
        || "";


    const email =
        document.querySelector(
            "#emailEntreprise"
        )?.value.trim()
        || "";


    const inputLogo =
        document.querySelector(
            "#logoEntreprise"
        );


    const entrepriseActuelle =
        getEntreprise();


    // ==============================================
    // FONKSYON SOVE
    // ==============================================

    const sauvegarder =
        (
            logo
        ) => {

            const entreprise = {

                nom,

                adresse,

                telephone,

                email,

                logo:
                    logo !== undefined
                        ? logo
                        : entrepriseActuelle.logo

            };


            const succes =
                saveEntreprise(
                    entreprise
                );


            if (!succes) {

                afficherMessageEntreprise(
                    "Nou pa kapab anrejistre enfòmasyon yo.",
                    "danger"
                );

                return;

            }


            afficherMessageEntreprise(
                "Enfòmasyon antrepriz la anrejistre avèk siksè.",
                "success"
            );


            console.log(
                "Enfòmasyon antrepriz la anrejistre :",
                entreprise
            );

        };


    // ==============================================
    // NOUVO LOGO
    // ==============================================

    if (
        inputLogo &&
        inputLogo.files &&
        inputLogo.files.length > 0
    ) {

        const fichier =
            inputLogo.files[0];


        const formatsAksepte = [

            "image/png",
            "image/jpeg",
            "image/webp",
            "image/svg+xml"

        ];


        if (
            !formatsAksepte.includes(
                fichier.type
            )
        ) {

            afficherMessageEntreprise(
                "Fòma logo a pa aksepte.",
                "danger"
            );

            return;

        }


        if (
            fichier.size >
            2 * 1024 * 1024
        ) {

            afficherMessageEntreprise(
                "Logo a pa dwe depase 2 MB.",
                "danger"
            );

            return;

        }


        const reader =
            new FileReader();


        reader.onload =
            function(event) {

                sauvegarder(
                    event.target.result
                );

            };


        reader.onerror =
            function() {

                afficherMessageEntreprise(
                    "Nou pa kapab li logo a.",
                    "danger"
                );

            };


        reader.readAsDataURL(
            fichier
        );

    }

    else {

        sauvegarder(
            entrepriseActuelle.logo
        );

    }

}


// ======================================================
// RETIRE LOGO
// ======================================================

function retirerLogo() {

    const confirmer =
        confirm(
            "Èske ou sèten ou vle retire logo antrepriz la?"
        );


    if (!confirmer) {

        return;

    }


    const entreprise =
        getEntreprise();


    entreprise.logo =
        "";


    saveEntreprise(
        entreprise
    );


    const image =
        document.getElementById(
            "previewLogoEntreprise"
        );


    if (image) {

        image.src =
            LOGO_DEFAULT;

    }


    const inputLogo =
        document.getElementById(
            "logoEntreprise"
        );


    if (inputLogo) {

        inputLogo.value =
            "";

    }


    afficherMessageEntreprise(
        "Logo a retire. Logo default la ap itilize.",
        "success"
    );

}


// ======================================================
// INITIALIZE AKSYON ITILIZATÈ
// ======================================================

function initialiserActionsUtilisateurs() {

    const liste =
        document.querySelector(
            "#listeUtilisateurs"
        );


    if (!liste) return;


    if (
        liste.dataset.actionsInit === "true"
    ) {

        return;

    }


    liste.dataset.actionsInit =
        "true";


    liste.addEventListener(
        "click",
        function(event) {

            const bouton =
                event.target.closest(
                    "button[data-action]"
                );


            if (!bouton) return;


            const action =
                bouton.dataset.action;


            const id =
                bouton.dataset.id;


            if (action === "delete") {

                supprimerUtilisateur(
                    id
                );

            }


            if (action === "password") {

                ouvrirModalPassword(
                    id
                );

            }


            if (action === "role") {

                ouvrirModalRole(
                    id
                );

            }

        }
    );

}


// ======================================================
// ANREJISTRE KONFIGIRASYON RABÈ
// ======================================================

function enregistrerConfiguration() {

    const inputNormal =
        document.querySelector(
            "#rabaisNormal"
        );


    const inputDetail =
        document.querySelector(
            "#rabaisDetail"
        );


    const inputGrossiste =
        document.querySelector(
            "#rabaisGrossiste"
        );


    const selectNormal =
        document.querySelector(
            "#activerRabaisNormal"
        );


    const selectDetail =
        document.querySelector(
            "#activerRabaisDetail"
        );


    const selectGrossiste =
        document.querySelector(
            "#activerRabaisGrossiste"
        );


    if (
        !inputNormal ||
        !inputDetail ||
        !inputGrossiste ||
        !selectNormal ||
        !selectDetail ||
        !selectGrossiste
    ) {

        afficherMessage(
            "Nou pa jwenn konfigirasyon rabè a.",
            "danger"
        );

        return;

    }


    const normal =
        Number(
            inputNormal.value
        );


    const detail =
        Number(
            inputDetail.value
        );


    const grossiste =
        Number(
            inputGrossiste.value
        );


    const normalActif =
        selectNormal.value === "oui";


    const detailActif =
        selectDetail.value === "oui";


    const grossisteActif =
        selectGrossiste.value === "oui";


    if (
        !Number.isFinite(normal) ||
        !Number.isFinite(detail) ||
        !Number.isFinite(grossiste)
    ) {

        afficherMessage(
            "Tanpri antre pousantaj rabè ki valab.",
            "danger"
        );

        return;

    }


    if (
        normal < 0 ||
        normal > 100 ||

        detail < 0 ||
        detail > 100 ||

        grossiste < 0 ||
        grossiste > 100
    ) {

        afficherMessage(
            "Pousantaj rabè yo dwe ant 0% ak 100%.",
            "danger"
        );

        return;

    }


    saveTauxRabais(
        "normal",
        normal
    );


    saveTauxRabais(
        "detail",
        detail
    );


    saveTauxRabais(
        "grossiste",
        grossiste
    );


    saveTauxRabais(
        "normalActif",
        normalActif
    );


    saveTauxRabais(
        "detailActif",
        detailActif
    );


    saveTauxRabais(
        "grossisteActif",
        grossisteActif
    );


    afficherMessage(
        "Barem rabè yo anrejistre avèk siksè.",
        "success"
    );

}


// ======================================================
// AJOUTE ITILIZATÈ
// ======================================================

async function ajouterUtilisateur() {

    const nom =
        document.querySelector(
            "#nouveauNomUtilisateur"
        )?.value.trim();


    const username =
        document.querySelector(
            "#nouveauUsername"
        )?.value.trim();


    const password =
        document.querySelector(
            "#nouveauPassword"
        )?.value;


    const role =
        document.querySelector(
            "#nouveauRole"
        )?.value;


    if (
        !nom ||
        !username ||
        !password
    ) {

        afficherMessageUtilisateurModal(
            "Tanpri ranpli tout chan yo.",
            "danger"
        );

        return;

    }


    if (
        password.length <
        4
    ) {

        afficherMessageUtilisateurModal(
            "Modpas la dwe genyen omwen 4 karaktè.",
            "danger"
        );

        return;

    }


    // Base locale : compte créé avec mot de passe haché ;
    // localStorage ne garde qu'une copie SANS mot de passe pour l'affichage.
    if (apiDisponible()) {

        try {

            const id =
                await appeler("creerCompte", {
                    nom,
                    username,
                    motDePasse: password,
                    role
                });

            const comptesLocaux = getComptes();

            comptesLocaux.push({
                id,
                nom,
                username,
                role,
                dateCreation: new Date().toISOString()
            });

            saveComptes(comptesLocaux);

        } catch (erreur) {

            afficherMessageUtilisateurModal(
                erreur.message,
                "danger"
            );

            return;

        }

        fermerModal(
            "modalAjouterUtilisateur"
        );

        afficherMessageUtilisateur(
            "Itilizatè a ajoute avèk siksè.",
            "success"
        );

        rafraichirListeUtilisateurs();

        return;

    }


    const resultat =
        creerCompte({

            nom,
            username,
            password,
            role

        });


    if (!resultat.success) {

        afficherMessageUtilisateurModal(
            resultat.message,
            "danger"
        );

        return;

    }


    fermerModal(
        "modalAjouterUtilisateur"
    );


    afficherMessageUtilisateur(
        "Itilizatè a ajoute avèk siksè.",
        "success"
    );


    rafraichirListeUtilisateurs();

}


// ======================================================
// SIPRIME ITILIZATÈ
// ======================================================

async function supprimerUtilisateur(
    id
) {

    const utilisateurConnecte =
        getUtilisateurConnecte();


    const comptes =
        getComptes();


    const index =
        comptes.findIndex(
            compte =>
                compte.id === id
        );


    if (index === -1) {

        afficherMessageUtilisateur(
            "Itilizatè a pa jwenn.",
            "danger"
        );

        return;

    }


    const compte =
        comptes[index];


    if (
        utilisateurConnecte &&
        utilisateurConnecte.id ===
        compte.id
    ) {

        afficherMessageUtilisateur(
            "Ou pa ka siprime itilizatè ou menm ki konekte a.",
            "danger"
        );

        return;

    }


    if (
        compte.role ===
        "administrateur"
    ) {

        const nombreAdmin =
            comptes.filter(
                c =>
                    c.role ===
                    "administrateur"
            ).length;


        if (
            nombreAdmin <=
            1
        ) {

            afficherMessageUtilisateur(
                "Ou pa ka siprime dènye administratè a.",
                "danger"
            );

            return;

        }

    }


    const confirmer =
        confirm(
            `Èske ou sèten ou vle siprime itilizatè "${compte.nom}" ?`
        );


    if (!confirmer) {

        return;

    }


    if (apiDisponible()) {

        try {

            await appeler("desactiverCompte", id);

        } catch (erreur) {

            afficherMessageUtilisateur(
                erreur.message,
                "danger"
            );

            return;

        }

    }


    comptes.splice(
        index,
        1
    );


    saveComptes(
        comptes
    );


    afficherMessageUtilisateur(
        "Itilizatè a siprime avèk siksè.",
        "success"
    );


    rafraichirListeUtilisateurs();

}


// ======================================================
// OUVRI MODAL MODPAS
// ======================================================

function ouvrirModalPassword(
    id
) {

    const comptes =
        getComptes();


    const compte =
        comptes.find(
            c =>
                c.id === id
        );


    if (!compte) return;


    document.querySelector(
        "#passwordUserId"
    ).value =
        compte.id;


    document.querySelector(
        "#passwordUsername"
    ).value =
        compte.username;


    document.querySelector(
        "#nouveauMotDePasse"
    ).value =
        "";


    document.querySelector(
        "#confirmerMotDePasse"
    ).value =
        "";


    afficherMessageModal(
        "#messageChangerPassword",
        ""
    );


    ouvrirModal(
        "modalChangerPassword"
    );

}


// ======================================================
// CHANJE MODPAS
// ======================================================

async function changerMotDePasse() {

    const id =
        document.querySelector(
            "#passwordUserId"
        )?.value;


    const password =
        document.querySelector(
            "#nouveauMotDePasse"
        )?.value;


    const confirmation =
        document.querySelector(
            "#confirmerMotDePasse"
        )?.value;


    if (
        !password ||
        !confirmation
    ) {

        afficherMessageModal(
            "#messageChangerPassword",
            "Tanpri ranpli tout chan yo.",
            "danger"
        );

        return;

    }


    if (
        password.length <
        4
    ) {

        afficherMessageModal(
            "#messageChangerPassword",
            "Modpas la dwe genyen omwen 4 karaktè.",
            "danger"
        );

        return;

    }


    if (
        password !==
        confirmation
    ) {

        afficherMessageModal(
            "#messageChangerPassword",
            "De modpas yo pa menm.",
            "danger"
        );

        return;

    }


    const comptes =
        getComptes();


    const compte =
        comptes.find(
            c =>
                c.id === id
        );


    if (!compte) {

        afficherMessageModal(
            "#messageChangerPassword",
            "Itilizatè a pa jwenn.",
            "danger"
        );

        return;

    }


    if (apiDisponible()) {

        try {

            await appeler("reinitialiserMotDePasse", id, password);

        } catch (erreur) {

            afficherMessageModal(
                "#messageChangerPassword",
                erreur.message,
                "danger"
            );

            return;

        }

    } else {

        compte.password =
            password;

    }


    saveComptes(
        comptes
    );


    afficherMessageModal(
        "#messageChangerPassword",
        "Modpas la chanje avèk siksè.",
        "success"
    );


    setTimeout(
        () => {

            fermerModal(
                "modalChangerPassword"
            );

        },
        1000
    );

}


// ======================================================
// OUVRI MODAL WÒL
// ======================================================

function ouvrirModalRole(
    id
) {

    const comptes =
        getComptes();


    const compte =
        comptes.find(
            c =>
                c.id === id
        );


    if (!compte) return;


    document.querySelector(
        "#roleUserId"
    ).value =
        compte.id;


    document.querySelector(
        "#roleUsername"
    ).value =
        compte.username;


    document.querySelector(
        "#nouveauRoleUtilisateur"
    ).value =
        compte.role;


    afficherMessageModal(
        "#messageChangerRole",
        ""
    );


    ouvrirModal(
        "modalChangerRole"
    );

}


// ======================================================
// CHANJE WÒL
// ======================================================

async function changerRole() {

    const id =
        document.querySelector(
            "#roleUserId"
        )?.value;


    const nouveauRole =
        document.querySelector(
            "#nouveauRoleUtilisateur"
        )?.value;


    if (
        !id ||
        !nouveauRole
    ) {

        return;

    }


    const comptes =
        getComptes();


    const compte =
        comptes.find(
            c =>
                c.id === id
        );


    if (!compte) {

        afficherMessageModal(
            "#messageChangerRole",
            "Itilizatè a pa jwenn.",
            "danger"
        );

        return;

    }


    const utilisateurConnecte =
        getUtilisateurConnecte();


    if (
        utilisateurConnecte &&
        utilisateurConnecte.id === id &&

        compte.role ===
        "administrateur" &&

        nouveauRole !==
        "administrateur"
    ) {

        afficherMessageModal(
            "#messageChangerRole",
            "Ou pa ka retire pwòp privilèj administratè ou pandan ou konekte.",
            "danger"
        );

        return;

    }


    if (
        compte.role ===
        "administrateur" &&

        nouveauRole !==
        "administrateur"
    ) {

        const nombreAdmin =
            comptes.filter(
                c =>
                    c.role ===
                    "administrateur"
            ).length;


        if (
            nombreAdmin <=
            1
        ) {

            afficherMessageModal(
                "#messageChangerRole",
                "Pa posib : dwe toujou gen omwen yon administratè.",
                "danger"
            );

            return;

        }

    }


    if (apiDisponible()) {

        try {

            await appeler("changerRole", id, nouveauRole);

        } catch (erreur) {

            afficherMessageModal(
                "#messageChangerRole",
                erreur.message,
                "danger"
            );

            return;

        }

    }


    compte.role =
        nouveauRole;


    saveComptes(
        comptes
    );


    if (
        utilisateurConnecte &&
        utilisateurConnecte.id === id
    ) {

        const nouvelleSession = {

            ...utilisateurConnecte,

            role:
                nouveauRole

        };


        localStorage.setItem(

            "softvann_session",

            JSON.stringify(
                nouvelleSession
            )

        );

    }


    afficherMessageModal(
        "#messageChangerRole",
        "Wòl itilizatè a chanje avèk siksè.",
        "success"
    );


    rafraichirListeUtilisateurs();


    setTimeout(
        () => {

            fermerModal(
                "modalChangerRole"
            );

        },
        1000
    );

}


// ======================================================
// RAFRECHI LIST ITILIZATÈ
// ======================================================

function rafraichirListeUtilisateurs() {

    const liste =
        document.querySelector(
            "#listeUtilisateurs"
        );


    if (!liste) return;


    const comptes =
        getComptes();


    liste.innerHTML =
        genererListeUtilisateurs(
            comptes
        );

}


// ======================================================
// MODAL BOOTSTRAP
// ======================================================

function ouvrirModal(
    id
) {

    const element =
        document.getElementById(
            id
        );


    if (!element) return;


    if (
        typeof bootstrap !==
        "undefined"
    ) {

        const modal =
            bootstrap.Modal.getOrCreateInstance(
                element
            );


        modal.show();

    }

}


// ======================================================
// FÈMEN MODAL
// ======================================================

function fermerModal(
    id
) {

    const element =
        document.getElementById(
            id
        );


    if (!element) return;


    if (
        typeof bootstrap !==
        "undefined"
    ) {

        const modal =
            bootstrap.Modal.getInstance(
                element
            );


        if (modal) {

            modal.hide();

        }

    }

}


// ======================================================
// MESAJ RABÈ
// ======================================================

function afficherMessage(
    message,
    type
) {

    const element =
        document.querySelector(
            "#messageConfiguration"
        );


    if (!element) return;


    element.innerHTML = `

        <div
            class="alert alert-${type}"
        >
            ${escapeHtml(message)}
        </div>

    `;


    setTimeout(
        () => {

            element.innerHTML =
                "";

        },
        3000
    );

}


// ======================================================
// MESAJ ITILIZATÈ
// ======================================================

function afficherMessageUtilisateur(
    message,
    type
) {

    const element =
        document.querySelector(
            "#messageUtilisateur"
        );


    if (!element) return;


    element.innerHTML = `

        <div
            class="alert alert-${type}"
        >
            ${escapeHtml(message)}
        </div>

    `;


    setTimeout(
        () => {

            element.innerHTML =
                "";

        },
        4000
    );

}


// ======================================================
// MESAJ MODAL AJOUT ITILIZATÈ
// ======================================================

function afficherMessageUtilisateurModal(
    message,
    type
) {

    const element =
        document.querySelector(
            "#messageAjoutUtilisateur"
        );


    if (!element) return;


    element.innerHTML = `

        <div
            class="alert alert-${type}"
        >
            ${escapeHtml(message)}
        </div>

    `;

}


// ======================================================
// MESAJ MODAL JENERAL
// ======================================================

function afficherMessageModal(
    selector,
    message,
    type = "info"
) {

    const element =
        document.querySelector(
            selector
        );


    if (!element) return;


    if (!message) {

        element.innerHTML =
            "";

        return;

    }


    element.innerHTML = `

        <div
            class="alert alert-${type}"
        >
            ${escapeHtml(message)}
        </div>

    `;

}


// ======================================================
// MESAJ ANTREPRIZ
// ======================================================

function afficherMessageEntreprise(
    message,
    type
) {

    const element =
        document.querySelector(
            "#messageEntreprise"
        );


    if (!element) return;


    element.innerHTML = `

        <div
            class="alert alert-${type}"
        >
            ${escapeHtml(message)}
        </div>

    `;


    setTimeout(
        () => {

            element.innerHTML =
                "";

        },
        4000
    );

}


// ======================================================
// OUVRI MODAL AJOUT ITILIZATÈ
// ======================================================

function ouvrirModalAjouterUtilisateur() {

    const nom =
        document.querySelector(
            "#nouveauNomUtilisateur"
        );


    const username =
        document.querySelector(
            "#nouveauUsername"
        );


    const password =
        document.querySelector(
            "#nouveauPassword"
        );


    const role =
        document.querySelector(
            "#nouveauRole"
        );


    if (nom) nom.value = "";

    if (username) username.value = "";

    if (password) password.value = "";

    if (role) role.value = "caissier";


    afficherMessageUtilisateurModal(
        "",
        "info"
    );


    ouvrirModal(
        "modalAjouterUtilisateur"
    );

}


// ======================================================
// ESCAPE HTML
// ======================================================

function escapeHtml(
    valeur
) {

    if (
        valeur === null ||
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

