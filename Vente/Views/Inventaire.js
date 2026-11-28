
// ==========================================
// VENTE / VIEWS / INVENTAIRE.JS
// ==========================================


import { headers } from "../controllers/Headers.js";
import { notify } from "../controllers/Notifications.js";
import { apiDisponible, appeler, versCentimes, versMilli } from "../Donnees/posApi.js";

import {
    getProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    addSyncAction,
    addStockMouvement
} from "../Donnees/Storage.js";

import {
    netwaye,
    netwayajContainer
} from "../Donnees/utils/netwayeEspas.js";


// ======================================================
// PRODUIT SELECTIONNE POUR AJOUT STOCK
// ======================================================

let produitStockSelectionne = null;


// ======================================================
// FORMAT PRIX
// ======================================================

function formatPrix(prix) {

    return new Intl.NumberFormat(
        "fr-FR",
        {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }
    ).format(
        Number(prix || 0)
    );

}


// ======================================================
// CALCUL MARGE
// ======================================================

function calculerMarge(
    prixAchat,
    prixVente
) {

    const achat =
        Number(prixAchat || 0);

    const vente =
        Number(prixVente || 0);

    return vente - achat;

}


// ======================================================
// CALCUL POURCENTAGE MARGE
// ======================================================

function calculerPourcentageMarge(
    prixAchat,
    prixVente
) {

    const achat =
        Number(prixAchat || 0);

    const vente =
        Number(prixVente || 0);

    if (achat <= 0) {

        return 0;

    }

    return (
        (
            (vente - achat)
            /
            achat
        )
        * 100
    );

}


// ======================================================
// VIEW INVENTAIRE
// ======================================================

export function inventaire() {

    netwayajContainer();
    netwaye();

    return `

        <!-- ================================= -->
        <!-- ENTETE -->
        <!-- ================================= -->

        <div class="row align-items-center mb-3">

            <div class="col-md-12">

                <h4 class="fw-bold text-danger mb-1">
                    ENVANTE
                </h4>

                <small class="text-muted">
                    Gestion des Produits et du Stock
                </small>

            </div>

        </div>


        <!-- ================================= -->
        <!-- RECHERCHE + BOUTON -->
        <!-- ================================= -->

        <div class="card shadow-sm mb-3">

            <div class="card-body">

                <div
                    class="
                        row
                        align-items-center
                        g-2
                    "
                >

                    <!-- LABEL -->

                    <div class="col-md-3">

                        <label
                            for="rechercheProduitInventaire"
                            class="
                                fw-bold
                                mb-0
                            "
                        >

                            Rechercher un produit :

                        </label>

                    </div>


                    <!-- INPUT -->

                    <div class="col-md-6">

                        <input
                            type="search"
                            id="rechercheProduitInventaire"
                            class="form-control"
                            placeholder="Rechercher par code ou description..."
                        >

                    </div>


                    <!-- BOUTON -->

                    <div class="col-md-3 text-md-end">

                        <button
                            type="button"
                            class="btn btn-danger"
                            id="btnAjouterProduit"
                        >

                            + Ajouter Produit

                        </button>

                    </div>

                </div>

            </div>

        </div>


        <!-- ================================= -->
        <!-- TABLEAU -->
        <!-- ================================= -->

        <div class="card shadow-sm">

            <div class="card-body p-0">

                <div class="table-responsive">

                    <table
                        class="
                            table
                            table-bordered
                            table-hover
                            align-middle
                            mb-0
                        "
                    >

                        <thead class="table-dark">

                            <tr>

                                <th>#</th>

                                <th>CODE</th>

                                <th>DESCRIPTION</th>

                                <th>PRIX ACHAT</th>

                                <th>PRIX VENTE</th>

                                <th>MARGE</th>

                                <th>STOCK</th>

                                <th>ÉTAT</th>

                                <th>ACTIONS</th>

                            </tr>

                        </thead>


                        <tbody id="tableInventaire">

                            ${afficherProduits()}

                        </tbody>

                    </table>

                </div>

            </div>

        </div>


        <!-- ================================= -->
        <!-- MODAL PRODUIT -->
        <!-- ================================= -->

        ${modalProduit()}


        <!-- ================================= -->
        <!-- MODAL AJOUT STOCK -->
        <!-- ================================= -->

        ${modalAjoutStock()}

    `;

}


// ======================================================
// AFFICHER PRODUITS
// ======================================================

function afficherProduits(
    recherche = ""
) {

    const products =
        getProducts();


    // ==========================================
    // AUCUN PRODUIT
    // ==========================================

    if (
        !Array.isArray(products)
        ||
        products.length === 0
    ) {

        return `

            <tr>

                <td
                    colspan="9"
                    class="
                        text-center
                        text-muted
                        py-4
                    "
                >

                    Aucun produit dans l'inventaire.

                </td>

            </tr>

        `;

    }


    // ==========================================
    // FILTRE RECHERCHE
    // ==========================================

    const texte =
        String(
            recherche || ""
        )
        .trim()
        .toLowerCase();


    let produitsFiltres =
        products;


    if (texte) {

        produitsFiltres =
            products.filter(
                produit => {

                    const kod =
                        String(
                            produit?.kod || ""
                        )
                        .toLowerCase();


                    const deskripsyon =
                        String(
                            produit?.deskripsyon || ""
                        )
                        .toLowerCase();


                    return (

                        kod.includes(texte)
                        ||
                        deskripsyon.includes(texte)

                    );

                }
            );

    }


    // ==========================================
    // AUCUN RESULTAT
    // ==========================================

    if (
        produitsFiltres.length === 0
    ) {

        return `

            <tr>

                <td
                    colspan="9"
                    class="
                        text-center
                        text-muted
                        py-4
                    "
                >

                    Aucun produit trouvé.

                </td>

            </tr>

        `;

    }


    // ==========================================
    // TABLE PRODUITS
    // ==========================================

    return produitsFiltres.map(
        (
            produit,
            index
        ) => {


            // ======================================
            // COMPATIBILITE ANCIENS PRODUITS
            // ======================================

            const prixVente =
                Number(
                    produit.prixVente
                    ??
                    produit.prixInite
                    ??
                    0
                );


            const prixAchat =
                Number(
                    produit.prixAchat
                    ??
                    0
                );


            const marge =
                calculerMarge(
                    prixAchat,
                    prixVente
                );


            const stock =
                Number(
                    produit.kantiteStok
                    ??
                    0
                );


            const stockMinimum =
                Number(
                    produit.stockMinimum
                    ??
                    0
                );


            // ======================================
            // ETAT STOCK
            // ======================================

            let etatStock =
                `
                    <span class="badge bg-success">
                        Disponible
                    </span>
                `;


            if (stock <= 0) {

                etatStock =
                    `
                        <span class="badge bg-danger">
                            Rupture
                        </span>
                    `;

            }

            else if (
                stockMinimum > 0
                &&
                stock <= stockMinimum
            ) {

                etatStock =
                    `
                        <span class="badge bg-warning text-dark">
                            Stock faible
                        </span>
                    `;

            }


            // ======================================
            // AFFICHAGE
            // ======================================

            return `

                <tr>

                    <td>

                        ${index + 1}

                    </td>


                    <!-- CODE -->

                    <td>

                        <span
                            class="
                                badge
                                bg-secondary
                            "
                        >

                            ${produit.kod}

                        </span>

                    </td>


                    <!-- DESCRIPTION -->

                    <td
                        class="fw-semibold"
                    >

                        ${produit.deskripsyon}

                    </td>


                    <!-- PRIX ACHAT -->

                    <td>

                        ${formatPrix(
                            prixAchat
                        )}

                        HTG

                    </td>


                    <!-- PRIX VENTE -->

                    <td>

                        <strong
                            class="text-success"
                        >

                            ${formatPrix(
                                prixVente
                            )}

                            HTG

                        </strong>

                    </td>


                    <!-- MARGE -->

                    <td>

                        <span
                            class="
                                badge
                                bg-info
                                text-dark
                            "
                        >

                            ${formatPrix(
                                marge
                            )}

                            HTG

                        </span>

                    </td>


                    <!-- STOCK -->

                    <td>

                        <span
                            class="
                                badge
                                ${
                                    stock <= 0
                                        ? "bg-danger"
                                        : "bg-primary"
                                }
                            "
                        >

                            ${stock}

                        </span>

                    </td>


                    <!-- ETAT -->

                    <td>

                        ${etatStock}

                    </td>


                    <!-- ACTIONS -->

                    <td>

                        <div
                            class="
                                d-flex
                                gap-1
                                flex-wrap
                            "
                        >

                            <button
                                class="
                                    btn
                                    btn-success
                                    btn-sm
                                "
                                data-action="stock"
                                data-id="${produit.id}"
                                title="Ajouter du stock"
                            >

                                + Stock

                            </button>


                            <button
                                class="
                                    btn
                                    btn-warning
                                    btn-sm
                                "
                                data-action="modifier"
                                data-id="${produit.id}"
                                title="Modifier"
                            >

                                Modifier

                            </button>


                            <button
                                class="
                                    btn
                                    btn-danger
                                    btn-sm
                                "
                                data-action="supprimer"
                                data-id="${produit.id}"
                                title="Supprimer"
                            >

                                Supprimer

                            </button>

                        </div>

                    </td>

                </tr>

            `;

        }

    ).join("");

}


// ======================================================
// MODAL PRODUIT
// ======================================================

function modalProduit() {

    return `

        <div
            class="modal fade"
            id="modalProduit"
            tabindex="-1"
        >

            <div class="modal-dialog modal-lg">

                <div class="modal-content">


                    <!-- HEADER -->

                    <div
                        class="
                            modal-header
                            bg-danger
                            text-white
                        "
                    >

                        <h5
                            class="modal-title"
                            id="titreModalProduit"
                        >

                            Ajouter Produit

                        </h5>


                        <button
                            type="button"
                            class="
                                btn-close
                                btn-close-white
                            "
                            data-bs-dismiss="modal"
                        ></button>

                    </div>


                    <!-- BODY -->

                    <div class="modal-body">

                        <form id="formProduit">


                            <!-- ID -->

                            <input
                                type="hidden"
                                id="produitId"
                            >


                            <div class="row g-3">


                                <!-- CODE -->

                                <div class="col-md-6">

                                    <label class="form-label">

                                        Code Produit

                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="kodProduit"
                                        required
                                    >

                                </div>


                                <!-- DESCRIPTION -->

                                <div class="col-md-6">

                                    <label class="form-label">

                                        Description

                                    </label>

                                    <input
                                        type="text"
                                        class="form-control"
                                        id="deskripsyonProduit"
                                        required
                                    >

                                </div>


                                <!-- PRIX ACHAT -->

                                <div class="col-md-6">

                                    <label class="form-label">

                                        Prix d'achat

                                    </label>

                                    <div class="input-group">

                                        <input
                                            type="number"
                                            class="form-control"
                                            id="prixAchatProduit"
                                            min="0"
                                            step="0.01"
                                            value="0"
                                            required
                                        >

                                        <span
                                            class="
                                                input-group-text
                                            "
                                        >

                                            HTG

                                        </span>

                                    </div>

                                </div>


                                <!-- PRIX VENTE -->

                                <div class="col-md-6">

                                    <label class="form-label">

                                        Prix de vente

                                    </label>

                                    <div class="input-group">

                                        <input
                                            type="number"
                                            class="form-control"
                                            id="prixVenteProduit"
                                            min="0"
                                            step="0.01"
                                            required
                                        >

                                        <span
                                            class="
                                                input-group-text
                                            "
                                        >

                                            HTG

                                        </span>

                                    </div>

                                </div>


                                <!-- STOCK INITIAL -->

                                <div class="col-md-6">

                                    <label class="form-label">

                                        Stock initial

                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="stockProduit"
                                        min="0"
                                        value="0"
                                        required
                                    >

                                </div>


                                <!-- STOCK MINIMUM -->

                                <div class="col-md-6">

                                    <label class="form-label">

                                        Stock minimum

                                    </label>

                                    <input
                                        type="number"
                                        class="form-control"
                                        id="stockMinimumProduit"
                                        min="0"
                                        value="0"
                                    >

                                    <small
                                        class="
                                            text-muted
                                        "
                                    >

                                        Alerte lorsque le stock atteint cette quantité.

                                    </small>

                                </div>


                                <!-- MARGE -->

                                <div class="col-md-12">

                                    <div
                                        class="
                                            card
                                            bg-light
                                            border
                                        "
                                    >

                                        <div
                                            class="
                                                card-body
                                                py-3
                                            "
                                        >

                                            <div
                                                class="
                                                    row
                                                    align-items-center
                                                "
                                            >

                                                <div
                                                    class="col-md-6"
                                                >

                                                    <strong>

                                                        Marge par unité :

                                                    </strong>

                                                    <span
                                                        id="margeProduit"
                                                        class="
                                                            text-success
                                                            fw-bold
                                                        "
                                                    >

                                                        0 HTG

                                                    </span>

                                                </div>


                                                <div
                                                    class="col-md-6"
                                                >

                                                    <strong>

                                                        Taux de marge :

                                                    </strong>

                                                    <span
                                                        id="tauxMargeProduit"
                                                        class="
                                                            text-primary
                                                            fw-bold
                                                        "
                                                    >

                                                        0 %

                                                    </span>

                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </form>

                    </div>


                    <!-- FOOTER -->

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="
                                btn
                                btn-secondary
                            "
                            data-bs-dismiss="modal"
                        >

                            Annuler

                        </button>


                        <button
                            type="button"
                            class="
                                btn
                                btn-danger
                            "
                            id="btnEnregistrerProduit"
                        >

                            Enregistrer

                        </button>

                    </div>

                </div>

            </div>

        </div>

    `;

}


// ======================================================
// MODAL AJOUT STOCK
// ======================================================

function modalAjoutStock() {

    return `

        <div
            class="modal fade"
            id="modalAjoutStock"
            tabindex="-1"
            aria-labelledby="titreModalAjoutStock"
            aria-hidden="true"
        >

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">


                    <!-- HEADER -->

                    <div
                        class="
                            modal-header
                            bg-success
                            text-white
                        "
                    >

                        <h5
                            class="modal-title"
                            id="titreModalAjoutStock"
                        >

                            Ajouter du stock

                        </h5>


                        <button
                            type="button"
                            class="
                                btn-close
                                btn-close-white
                            "
                            data-bs-dismiss="modal"
                            aria-label="Fermer"
                        ></button>

                    </div>


                    <!-- BODY -->

                    <div class="modal-body">

                        <input
                            type="hidden"
                            id="produitStockId"
                        >


                        <!-- PRODUIT -->

                        <div class="mb-3">

                            <label
                                class="
                                    form-label
                                    fw-bold
                                "
                            >

                                Produit

                            </label>

                            <input
                                type="text"
                                class="form-control"
                                id="nomProduitStock"
                                readonly
                            >

                        </div>


                        <!-- STOCK ACTUEL -->

                        <div class="mb-3">

                            <label
                                class="
                                    form-label
                                    fw-bold
                                "
                            >

                                Stock actuel

                            </label>

                            <div class="input-group">

                                <input
                                    type="text"
                                    class="
                                        form-control
                                        fw-bold
                                    "
                                    id="stockActuelProduit"
                                    readonly
                                >

                                <span
                                    class="input-group-text"
                                >

                                    unités

                                </span>

                            </div>

                        </div>


                        <!-- QUANTITE A AJOUTER -->

                        <div class="mb-3">

                            <label
                                for="quantiteAjoutStock"
                                class="
                                    form-label
                                    fw-bold
                                "
                            >

                                Quantité à ajouter

                            </label>

                            <input
                                type="number"
                                class="form-control form-control-lg"
                                id="quantiteAjoutStock"
                                min="1"
                                step="1"
                                value="1"
                                inputmode="numeric"
                                required
                            >

                            <div
                                class="
                                    form-text
                                "
                            >

                                Entrez la quantité de produits à ajouter au stock.

                            </div>

                        </div>


                        <!-- APERCU -->

                        <div
                            class="
                                alert
                                alert-info
                                mb-0
                            "
                        >

                            <strong>
                                Nouveau stock :
                            </strong>

                            <span
                                id="nouveauStockProduit"
                                class="fw-bold"
                            >

                                0

                            </span>

                        </div>

                    </div>


                    <!-- FOOTER -->

                    <div class="modal-footer">

                        <button
                            type="button"
                            class="
                                btn
                                btn-secondary
                            "
                            data-bs-dismiss="modal"
                        >

                            Annuler

                        </button>


                        <button
                            type="button"
                            class="
                                btn
                                btn-success
                            "
                            id="btnConfirmerAjoutStock"
                        >

                            <strong>
                                + Ajouter au stock
                            </strong>

                        </button>

                    </div>

                </div>

            </div>

        </div>

    `;

}


// ======================================================
// INITIALISATION
// ======================================================

export function initialiserInventaire() {

    console.log(
        "Inventaire initialisé"
    );


    // ==========================================
    // RECHERCHE
    // ==========================================

    initialiserRechercheInventaire();


    // ==========================================
    // AJOUTER PRODUIT
    // ==========================================

    const btnAjouter =
        document.querySelector(
            "#btnAjouterProduit"
        );


    if (btnAjouter) {

        btnAjouter.addEventListener(
            "click",
            ouvrirModalAjout
        );

    }


    // ==========================================
    // ENREGISTRER PRODUIT
    // ==========================================

    const btnEnregistrer =
        document.querySelector(
            "#btnEnregistrerProduit"
        );


    if (btnEnregistrer) {

        btnEnregistrer.addEventListener(
            "click",
            enregistrerProduit
        );

    }


    // ==========================================
    // ACTIONS TABLEAU
    // ==========================================

    const table =
        document.querySelector(
            "#tableInventaire"
        );


    if (table) {

        table.addEventListener(
            "click",
            gererActionProduit
        );

    }


    // ==========================================
    // AJOUT STOCK
    // ==========================================

    const btnConfirmerStock =
        document.querySelector(
            "#btnConfirmerAjoutStock"
        );


    if (btnConfirmerStock) {

        btnConfirmerStock.addEventListener(
            "click",
            confirmerAjoutStock
        );

    }


    // ==========================================
    // CALCUL MARGE EN TEMPS REEL
    // ==========================================

    initialiserCalculMarge();


    // ==========================================
    // CALCUL NOUVEAU STOCK EN TEMPS REEL
    // ==========================================

    initialiserCalculNouveauStock();

}


// ======================================================
// RECHERCHE INVENTAIRE
// ======================================================

function initialiserRechercheInventaire() {

    const input =
        document.querySelector(
            "#rechercheProduitInventaire"
        );


    if (!input) {

        console.warn(
            "Input recherche inventaire introuvable."
        );

        return;

    }


    input.addEventListener(
        "input",
        function () {

            const recherche =
                this.value
                    .trim()
                    .toLowerCase();


            rafraichirInventaire(
                recherche
            );

        }
    );

}


// ======================================================
// CALCUL MARGE TEMPS REEL
// ======================================================

function initialiserCalculMarge() {

    const inputAchat =
        document.querySelector(
            "#prixAchatProduit"
        );


    const inputVente =
        document.querySelector(
            "#prixVenteProduit"
        );


    if (
        !inputAchat
        ||
        !inputVente
    ) {

        return;

    }


    inputAchat.addEventListener(
        "input",
        mettreAJourMargeModal
    );


    inputVente.addEventListener(
        "input",
        mettreAJourMargeModal
    );

}


// ======================================================
// CALCUL NOUVEAU STOCK
// ======================================================

function initialiserCalculNouveauStock() {

    const input =
        document.querySelector(
            "#quantiteAjoutStock"
        );


    if (!input) {

        return;

    }


    input.addEventListener(
        "input",
        mettreAJourNouveauStock
    );

}


// ======================================================
// METTRE A JOUR MARGE MODAL
// ======================================================

function mettreAJourMargeModal() {

    const inputAchat =
        document.querySelector(
            "#prixAchatProduit"
        );


    const inputVente =
        document.querySelector(
            "#prixVenteProduit"
        );


    if (
        !inputAchat
        ||
        !inputVente
    ) {

        return;

    }


    const prixAchat =
        Number(
            inputAchat.value
        );


    const prixVente =
        Number(
            inputVente.value
        );


    const marge =
        calculerMarge(
            prixAchat,
            prixVente
        );


    const taux =
        calculerPourcentageMarge(
            prixAchat,
            prixVente
        );


    const margeElement =
        document.querySelector(
            "#margeProduit"
        );


    const tauxElement =
        document.querySelector(
            "#tauxMargeProduit"
        );


    if (margeElement) {

        margeElement.textContent =
            `${formatPrix(marge)} HTG`;

    }


    if (tauxElement) {

        tauxElement.textContent =
            `${taux.toFixed(2)} %`;

    }

}


// ======================================================
// METTRE A JOUR NOUVEAU STOCK
// ======================================================

function mettreAJourNouveauStock() {

    const inputQuantite =
        document.querySelector(
            "#quantiteAjoutStock"
        );


    const stockElement =
        document.querySelector(
            "#stockActuelProduit"
        );


    const nouveauStockElement =
        document.querySelector(
            "#nouveauStockProduit"
        );


    if (
        !inputQuantite
        ||
        !stockElement
        ||
        !nouveauStockElement
    ) {

        return;

    }


    const stockActuel =
        Number(
            stockElement.value || 0
        );


    const quantite =
        Number(
            inputQuantite.value || 0
        );


    const nouveauStock =
        stockActuel +
        (
            Number.isFinite(
                quantite
            )
                ? quantite
                : 0
        );


    nouveauStockElement.textContent =
        nouveauStock;

}


// ======================================================
// OUVRIR MODAL AJOUT
// ======================================================

function ouvrirModalAjout() {

    const form =
        document.querySelector(
            "#formProduit"
        );


    if (form) {

        form.reset();

    }


    document.querySelector(
        "#produitId"
    ).value = "";


    document.querySelector(
        "#prixAchatProduit"
    ).value = 0;


    document.querySelector(
        "#stockProduit"
    ).value = 0;


    document.querySelector(
        "#stockMinimumProduit"
    ).value = 0;


    document.querySelector(
        "#titreModalProduit"
    ).textContent =
        "Ajouter Produit";


    mettreAJourMargeModal();

    ouvrirBootstrapModal();

}


// ======================================================
// OUVRIR MODAL BOOTSTRAP PRODUIT
// ======================================================

function ouvrirBootstrapModal() {

    const modalElement =
        document.querySelector(
            "#modalProduit"
        );


    if (!modalElement) {

        console.error(
            "Modal produit introuvable"
        );

        return;

    }


    const modal =
        bootstrap.Modal.getOrCreateInstance(
            modalElement
        );


    modal.show();

}


// ======================================================
// OUVRIR MODAL AJOUT STOCK
// ======================================================

function ouvrirModalAjoutStock(
    produit
) {

    if (!produit) {

        console.error(
            "Produit introuvable pour ajout stock."
        );

        return;

    }


    // ==========================================
    // MEMORISER LE PRODUIT
    // ==========================================

    produitStockSelectionne =
        produit;


    // ==========================================
    // RECUPERER STOCK ACTUEL
    // ==========================================

    const stockActuel =
        Number(
            produit.kantiteStok || 0
        );


    // ==========================================
    // REMPLIR MODAL
    // ==========================================

    const idElement =
        document.querySelector(
            "#produitStockId"
        );


    const nomElement =
        document.querySelector(
            "#nomProduitStock"
        );


    const stockElement =
        document.querySelector(
            "#stockActuelProduit"
        );


    const quantiteElement =
        document.querySelector(
            "#quantiteAjoutStock"
        );


    if (idElement) {

        idElement.value =
            produit.id;

    }


    if (nomElement) {

        nomElement.value =
            produit.deskripsyon || "";

    }


    if (stockElement) {

        stockElement.value =
            stockActuel;

    }


    if (quantiteElement) {

        quantiteElement.value =
            1;

    }


    mettreAJourNouveauStock();


    // ==========================================
    // OUVRIR MODAL
    // ==========================================

    const modalElement =
        document.querySelector(
            "#modalAjoutStock"
        );


    if (!modalElement) {

        console.error(
            "Modal ajout stock introuvable."
        );

        return;

    }


    const modal =
        bootstrap.Modal.getOrCreateInstance(
            modalElement
        );


    modal.show();


    // ==========================================
    // FOCUS INPUT QUANTITE
    // ==========================================

    modalElement.addEventListener(
        "shown.bs.modal",
        function focusQuantite() {

            const input =
                document.querySelector(
                    "#quantiteAjoutStock"
                );


            if (input) {

                input.focus();

                input.select();

            }


            modalElement.removeEventListener(
                "shown.bs.modal",
                focusQuantite
            );

        }
    );

}


// ======================================================
// CONFIRMER AJOUT STOCK
// ======================================================

async function confirmerAjoutStock() {

    // ==========================================
    // VERIFIER PRODUIT
    // ==========================================

    if (!produitStockSelectionne) {

        notify.error(
            "Produit introuvable."
        );

        return;

    }


    // ==========================================
    // RECUPERER QUANTITE
    // ==========================================

    const input =
        document.querySelector(
            "#quantiteAjoutStock"
        );


    if (!input) {

        return;

    }


    const quantite =
        Number(
            input.value
        );


    // ==========================================
    // VALIDATION
    // ==========================================

    if (
        !Number.isFinite(
            quantite
        )
        ||
        quantite <= 0
    ) {

        notify.error(
            "Tanpri antre yon kantite ki pi gran pase 0."
        );

        input.focus();

        return;

    }


    // ==========================================
    // AJOUT STOCK
    // ==========================================

    const stockOk =
        await ajouterStockLocal(
            produitStockSelectionne.id,
            quantite
        );

    if (stockOk === false) {
        return;
    }


    // ==========================================
    // FERMER MODAL
    // ==========================================

    const modalElement =
        document.querySelector(
            "#modalAjoutStock"
        );


    if (modalElement) {

        const modal =
            bootstrap.Modal.getInstance(
                modalElement
            );


        if (modal) {

            modal.hide();

        }

    }


    // ==========================================
    // NETTOYER SELECTION
    // ==========================================

    produitStockSelectionne =
        null;


    // ==========================================
    // RAFRAICHIR INVENTAIRE
    // ==========================================

    rafraichirInventaire();

}


// ======================================================
// ENREGISTRER PRODUIT
// ======================================================

async function enregistrerProduit() {

    const id =
        document.querySelector(
            "#produitId"
        ).value;


    const kod =
        document.querySelector(
            "#kodProduit"
        ).value.trim();


    const deskripsyon =
        document.querySelector(
            "#deskripsyonProduit"
        ).value.trim();


    const prixAchat =
        Number(
            document.querySelector(
                "#prixAchatProduit"
            ).value
        );


    const prixVente =
        Number(
            document.querySelector(
                "#prixVenteProduit"
            ).value
        );


    const kantiteStok =
        Number(
            document.querySelector(
                "#stockProduit"
            ).value
        );


    const stockMinimum =
        Number(
            document.querySelector(
                "#stockMinimumProduit"
            ).value
        );


    // ==========================================
    // VALIDATION
    // ==========================================

    if (
        !kod
        ||
        !deskripsyon
        ||
        prixAchat < 0
        ||
        prixVente < 0
        ||
        kantiteStok < 0
        ||
        stockMinimum < 0
    ) {

        notify.info(
            "Tanpri verifye tout enfòmasyon yo."
        );

        return;

    }


    // ==========================================
    // PRIX VENTE DOIT ETRE SUPERIEUR
    // ==========================================

    if (prixVente < prixAchat) {

        const confirmer =
            confirm(
                "Prix de vente est inférieur au prix d'achat. Voulez-vous continuer ?"
            );


        if (!confirmer) {

            return;

        }

    }


    // ==========================================
    // DONNEES PRODUIT
    // ==========================================

    const donneesProduit = {

        kod,

        deskripsyon,

        prixAchat,

        prixVente,

        // IMPORTANT :
        // Compatibilité avec VANN.JS
        prixInite:
            prixVente,

        kantiteStok,

        stockMinimum

    };


    // ==========================================
    // MODIFICATION
    // ==========================================

    if (id) {

        const ok =
            await modifierProduitLocal(
                id,
                donneesProduit
            );

        if (!ok) {
            return;
        }

    }


    // ==========================================
    // AJOUT
    // ==========================================

    else {

        const produit = {

            id:
                crypto.randomUUID(),

            ...donneesProduit,

            dateCreation:
                new Date().toISOString()

        };


        const ok =
            await ajouterProduitLocal(
                produit
            );

        if (!ok) {
            return;
        }

    }


    fermerModal();

    rafraichirInventaire();

}


// ======================================================
// AJOUTER PRODUIT LOCAL
// ======================================================

async function ajouterProduitLocal(
    produit
) {

    // Base locale d'abord (droits vérifiés, stock initial tracé).
    if (apiDisponible()) {

        try {

            await appeler("enregistrerProduitInventaire", produit);

        } catch (erreur) {

            notify.error(erreur.message);

            return false;

        }

    }


    addProduct(
        produit
    );


    addSyncAction(
        "CREATE_PRODUCT",
        produit
    );


    console.log(
        "Produit ajouté localement :",
        produit
    );


    essayerSynchroniser();

    return true;

}


// ======================================================
// MODIFIER PRODUIT LOCAL
// ======================================================

async function modifierProduitLocal(
    id,
    modifications
) {

    if (apiDisponible()) {

        const avant =
            getProducts().find(
                p => p.id === id
            );

        try {

            await appeler(
                "enregistrerProduitInventaire",
                {
                    ...avant,
                    ...modifications,
                    id
                },
                {
                    ancienStockAffiche:
                        avant?.kantiteStok
                }
            );

        } catch (erreur) {

            notify.error(erreur.message);

            return false;

        }

    }


    const success =
        updateProduct(
            id,
            modifications
        );


    if (!success) {

        console.error(
            "Produit introuvable :",
            id
        );

        return false;

    }


    addSyncAction(
        "UPDATE_PRODUCT",
        {
            id,
            modifications
        }
    );


    console.log(
        "Produit modifié localement."
    );


    essayerSynchroniser();

    return true;

}


// ======================================================
// AJOUTER STOCK LOCAL
// ======================================================

async function ajouterStockLocal(
    productId,
    quantiteAjoutee
) {

    const products =
        getProducts();


    const produit =
        products.find(
            product =>
                product.id === productId
        );


    if (!produit) {

        console.error(
            "Produit introuvable"
        );

        return;

    }


    if (apiDisponible()) {

        try {

            await appeler("entreeStock", {
                produitId: produit.id,
                quantiteMilli: versMilli(quantiteAjoutee),
                coutUnitaireCentimes: versCentimes(produit.prixAchat),
                motif: "Entrée de stock (inventaire)"
            });

        } catch (erreur) {

            notify.error(erreur.message);

            return false;

        }

    }


    const ancienStock =
        Number(
            produit.kantiteStok || 0
        );


    const nouveauStock =
        ancienStock +
        quantiteAjoutee;


    // ==========================================
    // MISE A JOUR STOCK
    // ==========================================

    updateProduct(
        productId,
        {
            kantiteStok:
                nouveauStock
        }
    );


    // ==========================================
    // HISTORIQUE STOCK
    // ==========================================

    addStockMouvement({

        productId:
            produit.id,

        kod:
            produit.kod,

        deskripsyon:
            produit.deskripsyon,

        type:
            "ENTREE",

        quantite:
            quantiteAjoutee,

        ancienStock,

        nouveauStock,

        date:
            new Date().toISOString()

    });


    // ==========================================
    // SYNCHRONISATION
    // ==========================================

    addSyncAction(
        "ADD_STOCK",
        {

            productId:
                produit.id,

            quantity:
                quantiteAjoutee

        }
    );


    console.log(
        "Stock mis à jour :",
        nouveauStock
    );


    essayerSynchroniser();

}


// ======================================================
// SYNCHRONISATION
// ======================================================

function essayerSynchroniser() {

    if (!navigator.onLine) {

        console.log(
            "Offline : aksyon an rete nan queue."
        );

        return;

    }


    window.dispatchEvent(
        new CustomEvent(
            "sync-needed"
        )
    );

}


// ======================================================
// RAFRAICHIR INVENTAIRE
// ======================================================

function rafraichirInventaire(
    recherche = ""
) {

    const table =
        document.querySelector(
            "#tableInventaire"
        );


    if (!table) {

        return;

    }


    table.innerHTML =
        afficherProduits(
            recherche
        );

}


// ======================================================
// GERER ACTIONS PRODUIT
// ======================================================

function gererActionProduit(
    event
) {

    const bouton =
        event.target.closest(
            "[data-action]"
        );


    if (!bouton) {

        return;

    }


    const action =
        bouton.getAttribute(
            "data-action"
        );


    const id =
        bouton.getAttribute(
            "data-id"
        );


    const products =
        getProducts();


    const produit =
        products.find(
            p =>
                p.id === id
        );


    if (!produit) {

        console.error(
            "Produit introuvable"
        );

        return;

    }


    // ==========================================
    // AJOUT STOCK
    // ==========================================

    if (
        action === "stock"
    ) {

        ouvrirModalAjoutStock(
            produit
        );

    }


    // ==========================================
    // MODIFIER
    // ==========================================

    else if (
        action === "modifier"
    ) {

        ouvrirModification(
            produit
        );

    }


    // ==========================================
    // SUPPRIMER
    // ==========================================

    else if (
        action === "supprimer"
    ) {

        supprimerProduit(
            produit
        );

    }

}


// ======================================================
// OUVRIR MODIFICATION
// ======================================================

function ouvrirModification(
    produit
) {

    document.querySelector(
        "#produitId"
    ).value =
        produit.id;


    document.querySelector(
        "#kodProduit"
    ).value =
        produit.kod || "";


    document.querySelector(
        "#deskripsyonProduit"
    ).value =
        produit.deskripsyon || "";


    // ==========================================
    // COMPATIBILITE ANCIENS PRODUITS
    // ==========================================

    document.querySelector(
        "#prixAchatProduit"
    ).value =
        produit.prixAchat ?? 0;


    document.querySelector(
        "#prixVenteProduit"
    ).value =
        produit.prixVente
        ??
        produit.prixInite
        ??
        0;


    document.querySelector(
        "#stockProduit"
    ).value =
        produit.kantiteStok ?? 0;


    document.querySelector(
        "#stockMinimumProduit"
    ).value =
        produit.stockMinimum ?? 0;


    document.querySelector(
        "#titreModalProduit"
    ).textContent =
        "Modifier Produit";


    mettreAJourMargeModal();

    ouvrirBootstrapModal();

}


// ======================================================
// SUPPRIMER PRODUIT
// ======================================================

async function supprimerProduit(
    produit
) {

    const confirmer =
        confirm(
            `Eske ou vle retire "${produit.deskripsyon}" ?`
        );


    if (!confirmer) {

        return;

    }


    // ==========================================
    // SUPPRESSION LOCAL
    // ==========================================

    // Dans la base, un produit n'est jamais effacé : il est désactivé
    // (les ventes passées y font référence).
    if (apiDisponible()) {

        try {

            await appeler("desactiverProduit", produit.id);

        } catch (erreur) {

            notify.error(erreur.message);

            return;

        }

    }


    const success =
        deleteProduct(
            produit.id
        );


    if (!success) {

        console.error(
            "Impossible de supprimer le produit."
        );

        return;

    }


    // ==========================================
    // QUEUE SYNCHRONISATION
    // ==========================================

    addSyncAction(
        "DELETE_PRODUCT",
        {

            id:
                produit.id

        }
    );


    console.log(
        "Produit supprimé localement."
    );


    essayerSynchroniser();

    rafraichirInventaire();

}


// ======================================================
// FERMER MODAL PRODUIT
// ======================================================

function fermerModal() {

    const modalElement =
        document.querySelector(
            "#modalProduit"
        );


    if (!modalElement) {

        return;

    }


    const modal =
        bootstrap.Modal.getInstance(
            modalElement
        );


    if (modal) {

        modal.hide();

    }

}

