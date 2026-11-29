// ========================================
// Views/Transactions.js
// Historique des transactions
// ========================================

import {
    voidTransaction
} from "../Donnees/transactions.js";

import {
    getUtilisateurConnecte
} from "../Donnees/ComptesStorage.js";

import {
    getTransactions
} from "../Donnees/Storage.js";

import {
    notify
} from "../controllers/Notifications.js";

import {
    apiDisponible,
    appeler
} from "../Donnees/posApi.js";

import {
    ouvrirModalRetour
} from "./RetourVente.js";


// ========================================
// FORMAT MONTANT
// ========================================

function formatMoney(
    montant
) {

    return new Intl.NumberFormat(
        "fr-FR"
    ).format(
        Number(montant) || 0
    ) + " HTG";

}


// ========================================
// FORMAT DATE
// ========================================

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


// ========================================
// BADGE STATUT
// ========================================

function getStatutBadge(
    statut
) {

    const valeur =
        String(
            statut || ""
        )
        .trim()
        .toUpperCase();


    if (
        valeur === "VOID"
    ) {

        return "bg-danger";

    }


    if (
        valeur === "KREDI"
        ||
        valeur === "CREDIT"
        ||
        valeur === "CRÉDIT"
    ) {

        return "bg-warning text-dark";

    }


    if (
        valeur === "PAYE"
        ||
        valeur === "PAYÉ"
        ||
        valeur === "PAYEE"
        ||
        valeur === "PAYÉE"
    ) {

        return "bg-success";

    }


    return "bg-secondary";

}


// ========================================
// TEXTE STATUT
// ========================================

function getStatutTexte(
    statut
) {

    const valeur =
        String(
            statut || ""
        )
        .trim()
        .toUpperCase();


    if (
        valeur === "VOID"
    ) {

        return "VOID";

    }


    if (
        valeur === "KREDI"
        ||
        valeur === "CREDIT"
        ||
        valeur === "CRÉDIT"
    ) {

        return "CRÉDIT";

    }


    if (
        valeur === "PAYE"
        ||
        valeur === "PAYÉ"
        ||
        valeur === "PAYEE"
        ||
        valeur === "PAYÉE"
    ) {

        return "PAYÉ";

    }


    return statut || "-";

}


// ========================================
// VERIFIER ADMINISTRATEUR
// ========================================

function estAdministrateur() {

    const utilisateur =
        getUtilisateurConnecte();


    return (
        utilisateur
        &&
        utilisateur.role ===
        "administrateur"
    );

}


// ======================================================
// OUVRIR MODAL VOID
// ======================================================

function ouvrirModalVoidTransaction(
    transaction
) {

    // --------------------------------------------------
    // VERIFIER ADMINISTRATEUR
    // --------------------------------------------------

    if (
        !estAdministrateur()
    ) {

        notify.error(
            "Seul l'administrateur peut VOID une transaction."
        );

        return;

    }


    // --------------------------------------------------
    // VERIFIER TRANSACTION
    // --------------------------------------------------

    if (!transaction) {

        notify.error(
            "Transaction pa jwenn."
        );

        return;

    }


    // --------------------------------------------------
    // NE PAS VOID UNE TRANSACTION DEJA VOID
    // --------------------------------------------------

    if (
        String(
            transaction.statut || ""
        )
        .trim()
        .toUpperCase()
        ===
        "VOID"
    ) {

        notify.info(
            "Cette transaction est déjà VOID."
        );

        return;

    }


    // --------------------------------------------------
    // MODAL
    // --------------------------------------------------

    const modal =
        document.querySelector(
            "#modalVoidTransaction"
        );


    if (!modal) {

        console.error(
            "Modal VOID introuvable."
        );

        notify.error(
            "Fenèt VOID la pa disponib."
        );

        return;

    }


    const inputId =
        document.querySelector(
            "#voidTransactionId"
        );


    const inputNumero =
        document.querySelector(
            "#voidNumeroTransaction"
        );


    const inputRaison =
        document.querySelector(
            "#voidRaison"
        );


    if (
        !inputId
        ||
        !inputNumero
        ||
        !inputRaison
    ) {

        console.error(
            "Éléments modal VOID introuvables."
        );

        notify.error(
            "Eleman fenèt VOID yo pa jwenn."
        );

        return;

    }


    // --------------------------------------------------
    // REMPLIR MODAL
    // --------------------------------------------------

    inputId.value =
        transaction.id;


    inputNumero.value =
        transaction.numero
        ||
        transaction.id;


    inputRaison.value =
        "";


    // --------------------------------------------------
    // AFFICHER MODAL
    // --------------------------------------------------

    if (
        typeof bootstrap === "undefined"
    ) {

        console.error(
            "Bootstrap pa disponib."
        );

        notify.error(
            "Bootstrap pa disponib."
        );

        return;

    }


    bootstrap
        .Modal
        .getOrCreateInstance(
            modal
        )
        .show();


    // --------------------------------------------------
    // FOCUS SUR RAISON
    // --------------------------------------------------

    setTimeout(
        () => {

            inputRaison.focus();

        },
        300
    );

}


// ======================================================
// CONFIRMER VOID
// ======================================================

async function confirmerVoidTransaction() {

    // --------------------------------------------------
    // VERIFIER ADMIN
    // --------------------------------------------------

    if (
        !estAdministrateur()
    ) {

        notify.error(
            "Seul l'administrateur peut VOID une transaction."
        );

        return;

    }


    const inputId =
        document.querySelector(
            "#voidTransactionId"
        );


    const inputRaison =
        document.querySelector(
            "#voidRaison"
        );


    if (
        !inputId
        ||
        !inputRaison
    ) {

        console.error(
            "Champs VOID introuvables."
        );

        return;

    }


    const transactionId =
        inputId.value;


    const raison =
        inputRaison.value.trim();


    // --------------------------------------------------
    // VERIFIER ID
    // --------------------------------------------------

    if (!transactionId) {

        notify.error(
            "Transaction ID manquant."
        );

        return;

    }


    // --------------------------------------------------
    // RAISON OBLIGATOIRE
    // --------------------------------------------------

    if (!raison) {

        notify.error(
            "Tanpri antre rezon VOID la."
        );

        inputRaison.focus();

        return;

    }


    // --------------------------------------------------
    // BASE LOCALE D'ABORD (source de vérité)
    // Si la base refuse, rien n'est modifié.
    // --------------------------------------------------

    const venteId =
        getTransactions().find(
            t => String(t.id) === String(transactionId)
        )?.venteId;

    if (
        apiDisponible()
        &&
        venteId
    ) {

        try {

            await appeler(
                "annulerVente",
                {
                    venteId,
                    motif: raison
                }
            );

        } catch (erreur) {

            console.error(
                "❌ ANNULATION REFUSÉE PAR LA BASE :",
                erreur
            );

            notify.error(
                erreur.message
            );

            return;

        }

    }

    // --------------------------------------------------
    // EXECUTER VOID
    // --------------------------------------------------

    const resultat =
        voidTransaction(
            transactionId,
            raison
        );


    // --------------------------------------------------
    // ECHEC
    // --------------------------------------------------

    if (
        !resultat
        ||
        !resultat.success
    ) {

        return;

    }


    // --------------------------------------------------
    // FERMER MODAL
    // --------------------------------------------------

    const modal =
        document.querySelector(
            "#modalVoidTransaction"
        );


    if (modal) {

        bootstrap
            .Modal
            .getOrCreateInstance(
                modal
            )
            .hide();

    }


    // --------------------------------------------------
    // RAFRAICHIR HISTORIQUE
    // --------------------------------------------------

    afficherTransactions();


}


// ========================================
// PAGE TRANSACTIONS
// ========================================

export function transactions() {

    return `

        <div class="container-fluid py-4">


            <!-- ================================ -->
            <!-- TITRE -->
            <!-- ================================ -->

            <div
                class="
                    d-flex
                    justify-content-between
                    align-items-center
                    mb-4
                "
            >

                <div>

                    <h3 class="fw-bold mb-1">

                        TRANSACTIONS

                    </h3>


                    <p class="text-muted mb-0">

                        Historique complet des ventes

                    </p>

                </div>


                <div>

                    <span
                        id="nombreTransactions"
                        class="
                            badge
                            bg-primary
                            fs-6
                        "
                    >

                        0 transaction

                    </span>

                </div>

            </div>


            <!-- ================================ -->
            <!-- RECHERCHE CLIENT -->
            <!-- ================================ -->

            <div class="card shadow-sm mb-3">

                <div class="card-body">

                    <div
                        class="
                            row
                            align-items-center
                            g-2
                        "
                    >

                        <div class="col-md-3">

                            <label
                                for="rechercheClientCredit"
                                class="
                                    fw-bold
                                    mb-0
                                "
                            >

                                Rechercher un client :

                            </label>

                        </div>


                        <div class="col-md-6">

                            <input
                                type="search"
                                id="rechercheClientCredit"
                                class="form-control"
                                placeholder="Rechercher par facture, client ou téléphone..."
                            >

                        </div>

                    </div>

                </div>

            </div>


            <!-- ================================ -->
            <!-- TABLE -->
            <!-- ================================ -->

            <div class="card shadow-sm">

                <div class="card-body">

                    <div class="table-responsive">

                        <table
                            class="
                                table
                                table-bordered
                                table-hover
                                align-middle
                            "
                        >

                            <thead class="table-dark">

                                <tr>

                                    <th>#</th>

                                    <th>FACTURE</th>

                                    <th>CLIENT</th>

                                    <th>TÉLÉPHONE</th>

                                    <th>DATE</th>

                                    <th>TOTAL</th>

                                    <th>PAYÉ</th>

                                    <th>BALANCE</th>

                                    <th>STATUT</th>

                                    <th>ACTION</th>

                                </tr>

                            </thead>


                            <tbody
                                id="tableTransactions"
                            >

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

        </div>


        <!-- ======================================== -->
        <!-- MODAL DETAILS TRANSACTION -->
        <!-- ======================================== -->

        <div
            class="modal fade"
            id="modalDetailsTransaction"
            tabindex="-1"
        >

            <div
                class="
                    modal-dialog
                    modal-xl
                    modal-dialog-centered
                "
            >

                <div class="modal-content">


                    <!-- HEADER -->

                    <div
                        class="
                            modal-header
                            bg-primary
                            text-white
                        "
                    >

                        <div>

                            <h5
                                class="
                                    modal-title
                                    fw-bold
                                "
                            >

                                DETAILS TRANSACTION

                            </h5>


                            <small
                                id="numeroTransactionModal"
                            >

                            </small>

                        </div>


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


                        <!-- INFOS CLIENT -->

                        <div
                            id="infosTransaction"
                            class="mb-4"
                        >

                        </div>


                        <!-- PRODUITS -->

                        <h6 class="fw-bold">

                            PRODUITS ACHETÉS

                        </h6>


                        <div class="table-responsive">

                            <table
                                class="
                                    table
                                    table-bordered
                                "
                            >

                                <thead
                                    class="table-light"
                                >

                                    <tr>

                                        <th>#</th>

                                        <th>PRODUIT</th>

                                        <th>QUANTITÉ</th>

                                        <th>PRIX UNITAIRE</th>

                                        <th>MONTANT</th>

                                    </tr>

                                </thead>


                                <tbody
                                    id="tableDetailsProduits"
                                >

                                </tbody>

                            </table>

                        </div>


                        <!-- RESUME -->

                        <div
                            id="resumeTransaction"
                            class="row mt-3"
                        >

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

                            FERMER

                        </button>

                    </div>


                </div>

            </div>

        </div>


        <!-- ====================================================== -->
        <!-- MODAL VOID TRANSACTION -->
        <!-- ====================================================== -->

        <div
            class="modal fade"
            id="modalVoidTransaction"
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


                    <!-- HEADER -->

                    <div
                        class="
                            modal-header
                            bg-danger
                            text-white
                        "
                    >

                        <h5 class="modal-title fw-bold">

                            ANNULER TRANSACTION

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


                        <div
                            class="
                                alert
                                alert-danger
                            "
                        >

                            <strong>
                                Attention !
                            </strong>

                            <br>

                            Cette opération va annuler
                            la transaction et restaurer
                            le stock.

                            <br><br>

                            La transaction ne sera pas
                            supprimée.

                            Elle restera dans l'historique
                            avec le statut
                            <strong>VOID</strong>.

                        </div>


                        <!-- NUMERO FACTURE -->

                        <div class="mb-3">

                            <label
                                for="voidNumeroTransaction"
                                class="
                                    form-label
                                    fw-bold
                                "
                            >

                                Transaction

                            </label>


                            <input
                                type="text"
                                id="voidNumeroTransaction"
                                class="form-control"
                                readonly
                            >

                        </div>


                        <!-- RAISON -->

                        <div class="mb-3">

                            <label
                                for="voidRaison"
                                class="
                                    form-label
                                    fw-bold
                                "
                            >

                                Raison du VOID
                                <span class="text-danger">
                                    *
                                </span>

                            </label>


                            <textarea
                                id="voidRaison"
                                class="form-control"
                                rows="3"
                                placeholder="Exemple : erreur de prix, double saisie, erreur de client..."
                            ></textarea>


                            <small class="text-muted">

                                La raison est obligatoire
                                pour assurer la traçabilité.

                            </small>

                        </div>


                        <!-- ID CACHE -->

                        <input
                            type="hidden"
                            id="voidTransactionId"
                        >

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

                            ANULER

                        </button>


                        <button
                            type="button"
                            id="confirmerVoidTransaction"
                            class="
                                btn
                                btn-danger
                                fw-bold
                            "
                        >

                            CONFIRMER VOID

                        </button>

                    </div>

                </div>

            </div>

        </div>

    `;

}


// ========================================
// INITIALISER PAGE
// ========================================

export function initialiserTransactions() {

    afficherTransactions();

    initialiserRechercheTransaction();

    initialiserActionsTransactions();

    initialiserActionVoid();

}


// ========================================
// LISTE DEPUIS LA BASE
// Montants, statuts et clients viennent de la base. L'ancienne
// transaction correspondante garde son identifiant pour les actions
// (VOIR, VOID, RETOUR). Les anciennes ventes annulées, qui ne sont pas
// dans la base, restent affichées pour l'historique.
// ========================================

let listeDepuisBase = null;
let signatureBase = "";
let rafraichissementEnCours = false;

function venteVersLigne(v, ancienne) {
    const statut =
        v.statut === "ANNULEE"
            ? "VOID"
            : v.reste_du_centimes > 0
                ? "KREDI"
                : (ancienne?.statut && ancienne.statut !== "VOID" && ancienne.statut !== "KREDI" ? ancienne.statut : "PAYEE");
    return {
        ...(ancienne || {}),
        id: ancienne?.id ?? v.id,
        venteId: v.id,
        numero: ancienne?.numero || v.numero,
        numeroBase: v.numero,
        date: v.cree_le,
        statut,
        total: v.total_centimes / 100,
        montantPaye: v.paye_centimes / 100,
        resteAPayer: v.reste_du_centimes / 100,
        retoursMontant: v.retours_centimes / 100,
        client: v.client_nom ? { ...(ancienne?.client || {}), nom: v.client_nom, telephone: v.client_telephone } : ancienne?.client,
        voidDate: v.annulee_le || ancienne?.voidDate,
        voidRaison: v.motif_annulation || ancienne?.voidRaison
    };
}

async function rafraichirDepuisBase(recherche) {
    if (rafraichissementEnCours) return;
    rafraichissementEnCours = true;
    try {
        const ventes = await appeler("listerVentes", { limite: 2000 });
        const anciennes = getTransactions();
        const parVente = new Map();
        for (const t of Array.isArray(anciennes) ? anciennes : []) {
            parVente.set(String(t.venteId || t.id), t);
        }
        const vues = new Set();
        const lignes = ventes.map(v => {
            const ancienne = parVente.get(String(v.id));
            if (ancienne) vues.add(ancienne);
            return venteVersLigne(v, ancienne);
        });
        // Anciennes transactions absentes de la base (ventes annulées avant la mise à jour).
        for (const t of Array.isArray(anciennes) ? anciennes : []) {
            if (!vues.has(t) && !t.venteId) lignes.push(t);
        }
        // Ordre d'affichage attendu par l'écran : du plus ancien au plus récent (il inverse ensuite).
        lignes.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
        const signature = JSON.stringify(lignes.map(l => [l.id, l.statut, l.total, l.montantPaye, l.resteAPayer, l.retoursMontant]));
        listeDepuisBase = lignes;
        if (signature !== signatureBase) {
            signatureBase = signature;
            rafraichissementEnCours = false;
            afficherTransactions(recherche);
            const table = document.querySelector("#tableTransactions");
            if (table) table.dataset.source = "base";
        }
    } catch (erreur) {
        console.warn("⚠️ Transactions (base) :", erreur.message);
    } finally {
        rafraichissementEnCours = false;
    }
}


// ========================================
// AFFICHER TRANSACTIONS
// ========================================

function afficherTransactions(
    recherche = ""
) {

    const table =
        document.querySelector(
            "#tableTransactions"
        );


    const compteur =
        document.querySelector(
            "#nombreTransactions"
        );


    if (!table) {

        return;

    }


    // Base locale (source de vérité) si disponible ; sinon ancien stockage.
    let liste =
        listeDepuisBase
        ??
        getTransactions();

    if (apiDisponible()) {
        rafraichirDepuisBase(recherche);
    }


    // ====================================
    // SECURITE TABLEAU
    // ====================================

    if (
        !Array.isArray(
            liste
        )
    ) {

        liste = [];

    }


    // ====================================
    // TRI : PLUS RECENT EN PREMIER
    // ====================================

    liste =
        [...liste].reverse();


    // ====================================
    // RECHERCHE
    // ====================================

    if (recherche) {

        const terme =
            recherche
            .trim()
            .toLowerCase();


        liste =
            liste.filter(
                transaction => {

                    const numero =
                        String(
                            transaction.numero || ""
                        )
                        .toLowerCase();


                    const client =
                        String(
                            transaction.client?.nom
                            ||
                            transaction.clientNom
                            ||
                            ""
                        )
                        .toLowerCase();


                    const telephone =
                        String(
                            transaction.client?.telephone
                            ||
                            transaction.clientTelephone
                            ||
                            ""
                        )
                        .toLowerCase();


                    const statut =
                        String(
                            transaction.statut || ""
                        )
                        .toLowerCase();


                    return (

                        numero.includes(
                            terme
                        )

                        ||

                        client.includes(
                            terme
                        )

                        ||

                        telephone.includes(
                            terme
                        )

                        ||

                        statut.includes(
                            terme
                        )

                    );

                }
            );

    }


    // ====================================
    // COMPTEUR
    // ====================================

    if (compteur) {

        compteur.textContent =
            `${liste.length} transaction(s)`;

    }


    // ====================================
    // AUCUNE TRANSACTION
    // ====================================

    if (liste.length === 0) {

        table.innerHTML = `

            <tr>

                <td
                    colspan="10"
                    class="
                        text-center
                        text-muted
                        py-5
                    "
                >

                    <div class="fs-3">

                        📭

                    </div>


                    <div>

                        Aucune transaction trouvée.

                    </div>

                </td>

            </tr>

        `;

        return;

    }


    // ====================================
    // VERIFIER ROLE
    // ====================================

    const estAdmin =
        estAdministrateur();


    // Retour d'articles : administrateur ou gestionnaire, ventes présentes dans la base.
    const peutFaireRetour =
        apiDisponible()
        &&
        ["administrateur", "gestionnaire"].includes(
            getUtilisateurConnecte()?.role
        );


    // ====================================
    // AFFICHAGE
    // ====================================

    table.innerHTML =
        liste.map(

            (
                transaction,
                index
            ) => {

                const total =
                    Number(
                        transaction.total || 0
                    );


                const statut =
                    String(
                        transaction.statut || ""
                    )
                    .trim()
                    .toUpperCase();


                const estVoid =
                    statut ===
                    "VOID";


                const montantPaye =
                    Number(
                        transaction.montantPaye
                        ||
                        (
                            statut === "KREDI"
                            ||
                            statut === "CREDIT"
                            ||
                            statut === "CRÉDIT"

                                ? 0

                                : total
                        )
                    );


                const balance =
                    Number(
                        transaction.resteAPayer
                        ??
                        Math.max(
                            0,
                            total - montantPaye
                        )
                    );


                // --------------------------------
                // ACTIONS
                // --------------------------------

                let actions = `

                    <button
                        type="button"
                        class="
                            btn
                            btn-primary
                            btn-sm
                            me-1
                        "
                        data-action="voir-transaction"
                        data-id="${transaction.id}"
                    >

                        VOIR

                    </button>

                `;


                // --------------------------------
                // BOUTON VOID ADMIN UNIQUEMENT
                // --------------------------------

                if (
                    estAdmin
                    &&
                    !estVoid
                ) {

                    actions += `

                        <button
                            type="button"
                            class="
                                btn
                                btn-danger
                                btn-sm
                            "
                            data-action="void-transaction"
                            data-id="${transaction.id}"
                            title="Annuler cette transaction"
                        >

                            VOID

                        </button>

                    `;

                }


                // --------------------------------
                // BOUTON RETOUR (admin / gestionnaire)
                // --------------------------------

                if (
                    peutFaireRetour
                    &&
                    !estVoid
                    &&
                    transaction.venteId
                ) {

                    actions += `
                        <button
                            type="button"
                            class="btn btn-warning btn-sm ms-1"
                            data-action="retour-transaction"
                            data-id="${transaction.id}"
                            title="Retour d'articles"
                        >
                            RETOUR
                        </button>
                    `;

                }


                // --------------------------------
                // BADGE VOID
                // --------------------------------

                const badgeVoid =
                    estVoid

                        ? `

                            <div
                                class="
                                    mt-1
                                    small
                                    text-danger
                                    fw-bold
                                "
                            >

                                Transaction annulée

                            </div>

                        `

                        : "";


                return `

                    <tr
                        class="
                            ${
                                estVoid
                                    ? "table-danger"
                                    : ""
                            }
                        "
                    >

                        <td>

                            ${index + 1}

                        </td>


                        <td>

                            <span
                                class="
                                    badge
                                    bg-secondary
                                "
                            >

                                ${
                                    transaction.numero
                                    || "-"
                                }

                            </span>

                        </td>


                        <td>

                            ${
                                transaction.client?.nom
                                ||
                                transaction.clientNom
                                ||
                                "Client comptant"
                            }

                        </td>


                        <td>

                            ${
                                transaction.client?.telephone
                                ||
                                transaction.clientTelephone
                                ||
                                "-"
                            }

                        </td>


                        <td>

                            <small>

                                ${formatDate(
                                    transaction.date
                                )}

                            </small>


                            ${
                                estVoid
                                    ? `
                                        <div class="small text-danger mt-1">
                                            VOID :
                                            ${formatDate(
                                                transaction.voidDate
                                            )}
                                        </div>
                                      `
                                    : ""
                            }

                        </td>


                        <td
                            class="
                                fw-bold
                            "
                        >

                            ${formatMoney(
                                total
                            )}

                        </td>


                        <td
                            class="
                                ${
                                    estVoid
                                        ? "text-muted"
                                        : "text-success"
                                }
                                fw-bold
                            "
                        >

                            ${formatMoney(
                                montantPaye
                            )}

                        </td>


                        <td
                            class="
                                ${
                                    estVoid
                                        ? "text-muted"
                                        :
                                        (
                                            balance > 0
                                                ? "text-danger"
                                                : "text-success"
                                        )
                                }
                                fw-bold
                            "
                        >

                            ${formatMoney(
                                balance
                            )}

                        </td>


                        <td>

                            <span
                                class="
                                    badge
                                    ${getStatutBadge(
                                        transaction.statut
                                    )}
                                "
                            >

                                ${getStatutTexte(
                                    transaction.statut
                                )}

                            </span>


                            ${badgeVoid}

                        </td>


                        <td>

                            ${actions}

                        </td>

                    </tr>

                `;

            }

        ).join("");

}


// ========================================
// RECHERCHE TRANSACTION
// ========================================

function initialiserRechercheTransaction() {

    const input =
        document.querySelector(
            "#rechercheClientCredit"
        );


    if (!input) {

        return;

    }


    input.addEventListener(

        "input",

        () => {

            afficherTransactions(
                input.value
            );

        }

    );

}


// ========================================
// ACTIONS TABLE
// ========================================

function initialiserActionsTransactions() {

    const table =
        document.querySelector(
            "#tableTransactions"
        );


    if (!table) {

        return;

    }


    table.addEventListener(

        "click",

        event => {

            const bouton =
                event.target.closest(
                    "[data-action]"
                );


            if (!bouton) {

                return;

            }


            const action =
                bouton.dataset.action;


            const id =
                bouton.dataset.id;


            // --------------------------------
            // VOIR
            // --------------------------------

            if (
                action ===
                "voir-transaction"
            ) {

                afficherDetailsTransaction(
                    id
                );

                return;

            }


            // --------------------------------
            // VOID
            // --------------------------------

            if (
                action ===
                "retour-transaction"
            ) {

                const transaction =
                    getTransactions().find(
                        item => String(item.id).trim() === String(id).trim()
                    );

                ouvrirModalRetour(
                    transaction,
                    () => afficherTransactions()
                );

                return;

            }


            if (
                action ===
                "void-transaction"
            ) {

                const transactions =
                    getTransactions();


                const transaction =
                    transactions.find(

                        item =>

                            String(
                                item.id
                            ).trim()

                            ===

                            String(
                                id
                            ).trim()

                    );


                if (!transaction) {

                    notify.error(
                        "Transaction pa jwenn."
                    );

                    return;

                }


                ouvrirModalVoidTransaction(
                    transaction
                );

            }

        }

    );

}


// ======================================================
// INITIALISER ACTION CONFIRMER VOID
// ======================================================

function initialiserActionVoid() {

    const bouton =
        document.querySelector(
            "#confirmerVoidTransaction"
        );


    if (!bouton) {

        return;

    }


    bouton.addEventListener(

        "click",

        confirmerVoidTransaction

    );

}


// ========================================
// AFFICHER DETAILS TRANSACTION
// ========================================

function afficherDetailsTransaction(
    id
) {

    const transactions =
        getTransactions();


    const transaction =
        transactions.find(

            item =>

                String(
                    item.id
                ).trim()

                ===

                String(
                    id
                ).trim()

        );


    if (!transaction) {

        notify.error(
            "Transaction pa jwenn."
        );

        return;

    }


    // ====================================
    // ELEMENTS
    // ====================================

    const numeroElement =
        document.querySelector(
            "#numeroTransactionModal"
        );


    const infos =
        document.querySelector(
            "#infosTransaction"
        );


    const tableProduits =
        document.querySelector(
            "#tableDetailsProduits"
        );


    const resume =
        document.querySelector(
            "#resumeTransaction"
        );


    // ====================================
    // NUMERO FACTURE
    // ====================================

    if (numeroElement) {

        numeroElement.textContent =
            `Facture : ${
                transaction.numero
                || "-"
            }`;

    }


    // ====================================
    // CLIENT
    // ====================================

    if (infos) {

        const statut =
            String(
                transaction.statut || ""
            )
            .trim()
            .toUpperCase();


        const blocVoid =
            statut === "VOID"

                ? `

                    <div
                        class="
                            col-12
                        "
                    >

                        <div
                            class="
                                alert
                                alert-danger
                                mb-0
                            "
                        >

                            <strong>
                                TRANSACTION VOID
                            </strong>

                            <hr>

                            <div>
                                <strong>
                                    Annulée par :
                                </strong>

                                ${
                                    transaction.voidParNom
                                    ||
                                    transaction.voidPar
                                    ||
                                    "-"
                                }

                            </div>


                            <div>

                                <strong>
                                    Date :
                                </strong>

                                ${
                                    formatDate(
                                        transaction.voidDate
                                    )
                                }

                            </div>


                            <div>

                                <strong>
                                    Raison :
                                </strong>

                                ${
                                    transaction.voidRaison
                                    ||
                                    "-"
                                }

                            </div>

                        </div>

                    </div>

                `

                : "";


        infos.innerHTML = `

            <div
                class="
                    row
                    g-3
                "
            >

                <div class="col-md-4">

                    <strong>CLIENT :</strong>

                    <br>

                    ${
                        transaction.client?.nom
                        ||
                        transaction.clientNom
                        ||
                        "Client comptant"
                    }

                </div>


                <div class="col-md-4">

                    <strong>TÉLÉPHONE :</strong>

                    <br>

                    ${
                        transaction.client?.telephone
                        ||
                        transaction.clientTelephone
                        ||
                        "-"
                    }

                </div>


                <div class="col-md-4">

                    <strong>DATE :</strong>

                    <br>

                    ${formatDate(
                        transaction.date
                    )}

                </div>


                ${blocVoid}

            </div>

        `;

    }


    // ====================================
    // PRODUITS
    // ====================================

    const items =
        Array.isArray(
            transaction.items
        )

            ? transaction.items

            : [];


    if (tableProduits) {

        if (items.length === 0) {

            tableProduits.innerHTML = `

                <tr>

                    <td
                        colspan="5"
                        class="
                            text-center
                            text-muted
                        "
                    >

                        Aucun produit.

                    </td>

                </tr>

            `;

        }

        else {

            tableProduits.innerHTML =
                items.map(

                    (
                        item,
                        index
                    ) => {

                        const quantite =
                            Number(
                                item.kantite
                                ||
                                item.quantite
                                ||
                                0
                            );


                        const prix =
                            Number(
                                item.prixUnite
                                ||
                                item.prixUnitaire
                                ||
                                item.prixVente
                                ||
                                item.prixInite
                                ||
                                item.prix
                                ||
                                0
                            );


                        const montant =
                            Number(
                                item.montant
                                ??
                                item.sousTotal
                                ??
                                quantite * prix
                            );


                        return `

                            <tr>

                                <td>

                                    ${index + 1}

                                </td>


                                <td>

                                    ${
                                        item.deskripsyon
                                        ||
                                        item.description
                                        ||
                                        item.nom
                                        ||
                                        item.name
                                        ||
                                        "-"
                                    }

                                </td>


                                <td>

                                    ${quantite}

                                </td>


                                <td>

                                    ${formatMoney(
                                        prix
                                    )}

                                </td>


                                <td
                                    class="
                                        fw-bold
                                    "
                                >

                                    ${formatMoney(
                                        montant
                                    )}

                                </td>

                            </tr>

                        `;

                    }

                ).join("");

        }

    }


    // ====================================
    // RESUME FINANCIER
    // ====================================

    if (resume) {

        const total =
            Number(
                transaction.total || 0
            );


        const paye =
            Number(
                transaction.montantPaye
                ??
                (
                    String(
                        transaction.statut
                    )
                    .toUpperCase()
                    === "KREDI"

                        ? 0

                        : total
                )
            );


        const balance =
            Number(
                transaction.resteAPayer
                ??
                Math.max(
                    0,
                    total - paye
                )
            );


        resume.innerHTML = `

            <div class="col-md-4">

                <div
                    class="
                        border
                        rounded
                        p-3
                        text-center
                    "
                >

                    <small class="text-muted">

                        TOTAL

                    </small>


                    <h5 class="fw-bold">

                        ${formatMoney(
                            total
                        )}

                    </h5>

                </div>

            </div>


            <div class="col-md-4">

                <div
                    class="
                        border
                        rounded
                        p-3
                        text-center
                    "
                >

                    <small class="text-muted">

                        DÉJÀ PAYÉ

                    </small>


                    <h5
                        class="
                            fw-bold
                            text-success
                        "
                    >

                        ${formatMoney(
                            paye
                        )}

                    </h5>

                </div>

            </div>


            <div class="col-md-4">

                <div
                    class="
                        border
                        rounded
                        p-3
                        text-center
                    "
                >

                    <small class="text-muted">

                        BALANCE

                    </small>


                    <h5
                        class="
                            fw-bold
                            ${
                                balance > 0

                                ? "text-danger"

                                : "text-success"
                            }
                        "
                    >

                        ${formatMoney(
                            balance
                        )}

                    </h5>

                </div>

            </div>

        `;

    }


    // ====================================
    // OUVRIR MODAL
    // ====================================

    const modalElement =
        document.querySelector(
            "#modalDetailsTransaction"
        );


    if (!modalElement) {

        console.error(
            "Modal details transaction pa jwenn."
        );

        return;

    }


    if (
        typeof bootstrap === "undefined"
    ) {

        console.error(
            "Bootstrap pa disponib."
        );

        return;

    }


    const modal =
        bootstrap.Modal.getOrCreateInstance(
            modalElement
        );


    modal.show();

}