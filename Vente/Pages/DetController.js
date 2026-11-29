
import {
    getTransactions,
    getPaiementsByTransaction,
    enregistrerPaiementKredi,
    getTransactionById
} from "../Donnees/Storage.js";

import {
    apiDisponible,
    appeler,
    versCentimes
} from "../Donnees/posApi.js";

import { notify } from "../controllers/Notifications.js";

import {
    chargerTransactionsBase,
    transactionsCourantes,
    historiqueCredit
} from "../Donnees/ventesBase.js";

// ============================================================
// MODULE ENPRIMRI KREDI
// ============================================================

import {
    imprimerHistoriqueKredi
} from "../Donnees/Vann_CREDIT_RESU_CORRIGE.js";


// ============================================================
// VARIABLES
// ============================================================

let transactionSelectionnee = null;

let rechercheClient = "";


// ============================================================
// FORMAT MONTANT
// ============================================================

function formatMontant(montant) {

    return `${Number(
        montant || 0
    ).toLocaleString("fr-FR")} HTG`;

}


// ============================================================
// FORMAT DATE
// ============================================================

function formatDate(date) {

    if (!date) {
        return "-";
    }

    return new Date(date)
        .toLocaleString("fr-FR");

}


// ============================================================
// NORMALISER TEXTE
// ============================================================

function normaliserTexte(valeur) {

    return String(
        valeur || ""
    )
        .trim()
        .toLowerCase();

}


// ============================================================
// NORMALISER ID
// ============================================================

function normaliserId(valeur) {

    return String(
        valeur ?? ""
    ).trim();

}


// ============================================================
// INITIALISER DET
// ============================================================

export function initialiserDet() {

    console.log(
        "AFFICHER PAGE : det"
    );


    // ----------------------------------------------------------
    // BOUTON IMPRIME HISTORIQUE
    //
    // Nou enstale li ANVAN tout return posib.
    // ----------------------------------------------------------

    initialiserBoutonImprimerHistorique();


    // ----------------------------------------------------------
    // RECHERCHE CLIENT
    // ----------------------------------------------------------

    const input = document.querySelector(
        "#rechercheClientCredit"
    );


    rechercheClient = "";


    if (input) {

        // Evite ajoute menm listener lan plizyè fwa
        if (
            input.dataset.detRechercheInitialisee
            !==
            "true"
        ) {

            input.dataset.detRechercheInitialisee =
                "true";


            input.addEventListener(
                "input",
                function () {

                    rechercheClient =
                        normaliserTexte(
                            this.value
                        );

                    afficherDettes();

                }
            );

        }

    }


    // ----------------------------------------------------------
    // AFFICHE LIS DET
    // ----------------------------------------------------------

    afficherDettes();

    // Puis les chiffres de la base (source de vérité).
    chargerTransactionsBase()
        .then(() => afficherDettes())
        .catch(erreur => console.warn("⚠️ Dèt (base) :", erreur.message));


    // ----------------------------------------------------------
    // BOUTON CONFIRME PAIEMENT
    // ----------------------------------------------------------

    initialiserConfirmerPaiement();

}


// ============================================================
// AFFICHER DETTES
// ============================================================

function afficherDettes() {

    const table = document.querySelector(
        "#tableDet"
    );


    if (!table) {

        console.error(
            "#tableDet pa jwenn."
        );

        return;

    }


    let credits =
        transactionsCourantes().filter(
            transaction => {

                const statut =
                    normaliserTexte(
                        transaction.statut
                    ).toUpperCase();


                return (
                    statut === "KREDI"
                    ||
                    statut === "CREDIT"
                    ||
                    statut === "CRÉDIT"
                    ||
                    statut === "PAYE"
                );

            }
        );


    // ========================================================
    // FILTRE RECHERCHE
    // ========================================================

    if (rechercheClient !== "") {

        credits =
            credits.filter(
                transaction => {

                    const nom =
                        normaliserTexte(
                            transaction.client?.nom
                            ||
                            transaction.clientNom
                        );


                    const telephone =
                        normaliserTexte(
                            transaction.client?.telephone
                            ||
                            transaction.clientTelephone
                        );


                    return (
                        nom.includes(
                            rechercheClient
                        )
                        ||
                        telephone.includes(
                            rechercheClient
                        )
                    );

                }
            );

    }


    // ========================================================
    // AUCUN RESULTAT
    // ========================================================

    if (credits.length === 0) {

        table.innerHTML = `
            <tr>
                <td
                    colspan="8"
                    class="text-center text-muted py-4"
                >
                    ${
                        rechercheClient
                            ? "Aucun client trouvé."
                            : "Pa gen kliyan ki gen kredi."
                    }
                </td>
            </tr>
        `;

        return;

    }


    // ========================================================
    // TABLE
    // ========================================================

    table.innerHTML =
        credits.map(
            (
                transaction,
                index
            ) => {

                const reste =
                    Number(
                        transaction.resteAPayer
                        ?? 0
                    );


                const estSolde =
                    reste <= 0;


                const nom =
                    transaction.client?.nom
                    ||
                    transaction.clientNom
                    ||
                    "-";


                const telephone =
                    transaction.client?.telephone
                    ||
                    transaction.clientTelephone
                    ||
                    "-";


                return `
                    <tr>

                        <td>
                            ${index + 1}
                        </td>

                        <td>
                            ${nom}
                        </td>

                        <td>
                            ${telephone}
                        </td>

                        <td>
                            ${formatMontant(
                                transaction.total
                            )}
                        </td>

                        <td class="text-success fw-bold">
                            ${formatMontant(
                                transaction.montantPaye
                            )}
                        </td>

                        <td class="
                            ${
                                estSolde
                                    ? "text-success"
                                    : "text-danger"
                            }
                            fw-bold
                        ">
                            ${formatMontant(reste)}
                        </td>

                        <td>
                            ${formatDate(
                                transaction.date
                            )}

                            <br>

                            <span class="
                                badge
                                ${
                                    estSolde
                                        ? "bg-success"
                                        : "bg-warning text-dark"
                                }
                            ">
                                ${
                                    estSolde
                                        ? "PAYE"
                                        : "KREDI"
                                }
                            </span>
                        </td>

                        <td>

                            <div class="d-flex gap-2">

                                ${
                                    !estSolde
                                        ? `
                                            <button
                                                type="button"
                                                class="
                                                    btn
                                                    btn-success
                                                    btn-sm
                                                    btn-payer
                                                "
                                                data-id="${transaction.id}"
                                            >
                                                PEYE
                                            </button>
                                        `
                                        : ""
                                }

                                <button
                                    type="button"
                                    class="
                                        btn
                                        btn-info
                                        text-white
                                        btn-sm
                                        btn-voir
                                    "
                                    data-id="${transaction.id}"
                                >
                                    VOIR
                                </button>

                            </div>

                        </td>

                    </tr>
                `;

            }
        ).join("");


    // ----------------------------------------------------------
    // Boutons
    // ----------------------------------------------------------

    initialiserBoutonsPayer();

    initialiserBoutonsVoir();

}


// ============================================================
// BOUTONS PEYE
// ============================================================

function initialiserBoutonsPayer() {

    document.querySelectorAll(
        ".btn-payer"
    ).forEach(
        bouton => {

            bouton.onclick =
                function () {

                    ouvrirPaiement(
                        this.dataset.id
                    );

                };

        }
    );

}


// ============================================================
// OUVRIR PAIEMENT
// ============================================================

function ouvrirPaiement(transactionId) {

    transactionSelectionnee =
        transactionsCourantes().find(
            transaction =>
                normaliserId(
                    transaction.id
                )
                ===
                normaliserId(
                    transactionId
                )
        );


    if (!transactionSelectionnee) {

        console.warn(
            "Transaction pa jwenn:",
            transactionId
        );

        return;

    }


    const balance =
        document.querySelector(
            "#balanceActuel"
        );


    const montant =
        document.querySelector(
            "#montantVersement"
        );


    if (balance) {

        balance.value =
            formatMontant(
                transactionSelectionnee.resteAPayer
            );

    }


    if (montant) {

        montant.value = "";

    }


    const modalElement =
        document.querySelector(
            "#modalPaiement"
        );


    if (modalElement) {

        bootstrap.Modal
            .getOrCreateInstance(
                modalElement
            )
            .show();

    }

}


// ============================================================
// CONFIRMER PAIEMENT
// ============================================================

function initialiserConfirmerPaiement() {

    const bouton =
        document.querySelector(
            "#confirmerPaiement"
        );


    if (!bouton) {

        return;

    }


    // Evite double listener
    if (
        bouton.dataset.detPaiementInitialise
        ===
        "true"
    ) {

        return;

    }


    bouton.dataset.detPaiementInitialise =
        "true";


    bouton.onclick =
        async function () {

            if (!transactionSelectionnee) {

                return;

            }


            const input =
                document.querySelector(
                    "#montantVersement"
                );


            const montant =
                Number(
                    input?.value
                );


            if (
                !montant
                ||
                montant <= 0
            ) {

                return;

            }


            // ----------------------------------------
            // BASE LOCALE D'ABORD (source de vérité)
            // Le reste dû reste en crédit jusqu'au solde.
            // ----------------------------------------

            const venteId =
                getTransactionById(
                    transactionSelectionnee.id
                )?.venteId;

            if (
                apiDisponible()
                &&
                venteId
            ) {

                if (bouton.disabled) {
                    return;
                }

                bouton.disabled = true;

                try {

                    await appeler(
                        "enregistrerPaiementCredit",
                        {
                            id:
                                crypto.randomUUID(),
                            venteId,
                            mode:
                                "CASH",
                            devise:
                                "HTG",
                            montantCentimes:
                                versCentimes(montant)
                        }
                    );

                } catch (erreur) {

                    console.error(
                        "❌ PAIEMENT REFUSÉ PAR LA BASE :",
                        erreur
                    );

                    notify.error(
                        erreur.message
                    );

                    return;

                } finally {

                    bouton.disabled = false;

                }

            }


            const resultat =
                enregistrerPaiementKredi(
                    transactionSelectionnee.id,
                    montant
                );


            if (!resultat) {

                return;

            }


            bootstrap.Modal
                .getInstance(
                    document.querySelector(
                        "#modalPaiement"
                    )
                )
                ?.hide();


            transactionSelectionnee = null;


            afficherDettes();

            chargerTransactionsBase()
                .then(() => afficherDettes())
                .catch(erreur => console.warn("⚠️ Dèt (base) :", erreur.message));

        };

}


// ============================================================
// BOUTONS VOIR
// ============================================================

function initialiserBoutonsVoir() {

    document.querySelectorAll(
        ".btn-voir"
    ).forEach(
        bouton => {

            bouton.onclick =
                function () {

                    ouvrirHistorique(
                        this.dataset.id
                    );

                };

        }
    );

}


// ============================================================
// BOUTON IMPRIME HISTORIK PAIEMENT KREDI
// ============================================================
//
// Nou itilize event delegation.
// Sa vle di li mache menm si bouton an
// te kreye apre DET te fin initialisé.
//
// ============================================================

function initialiserBoutonImprimerHistorique() {

    // ----------------------------------------------------------
    // Evite enstale listener lan plizyè fwa
    // ----------------------------------------------------------

    if (
        window.__softvannHistoriquePrintInitialise
    ) {

        return;

    }


    window.__softvannHistoriquePrintInitialise =
        true;


    console.log(
        "🖨️ Listener impression historique initialisé."
    );


    document.addEventListener(
        "click",
        async function (event) {

            const bouton =
                event.target.closest(
                    "#btnImprimerHistoriquePaiement"
                );


            if (!bouton) {

                return;

            }


            event.preventDefault();


            console.log(
                "🖨️ IMPRIMER HISTORIQUE KLIKE"
            );


            // ==================================================
            // 1. VERIFYE TRANSACTION
            // ==================================================

            if (!transactionSelectionnee) {

                console.warn(
                    "❌ Pa gen transaction sélectionnée."
                );

                if (
                    typeof window.showSoftMessage
                    ===
                    "function"
                ) {

                    window.showSoftMessage(
                        "Pa gen transaction sélectionnée.",
                        "warning"
                    );

                }

                return;

            }


            // ==================================================
            // 2. REKIPERE TRANSACTION NAN STORAGE
            // ==================================================

            const id =
                normaliserId(
                    transactionSelectionnee.id
                );


            // Montants de la base si disponibles.
            const transaction =
                transactionsCourantes().find(
                    t => normaliserId(t.id) === id
                )
                ||
                getTransactionById(id);


            if (!transaction) {

                console.error(
                    "❌ Transaction pa jwenn pou impression:",
                    id
                );

                return;

            }


            // ==================================================
            // 3. REKIPERE TOUT PEMAN YO
            // ==================================================

            let paiements =
                getPaiementsByTransaction(
                    transaction.id
                );

            if (
                apiDisponible()
                &&
                transaction.venteId
            ) {

                try {

                    paiements =
                        await historiqueCredit(
                            transaction.venteId
                        );

                } catch (erreur) {

                    console.warn("⚠️ Impression (base) :", erreur.message);

                }

            }


            console.log(
                "📄 Transaction pou enprime:",
                transaction
            );


            console.log(
                "💰 Paiements pou enprime:",
                paiements
            );


            // ==================================================
            // 4. VERIFYE MODULE ENPRIME A
            // ==================================================

            if (
                typeof imprimerHistoriqueKredi
                !==
                "function"
            ) {

                console.error(
                    "❌ imprimerHistoriqueKredi pa disponib."
                );

                return;

            }


            // ==================================================
            // 5. LANSE IMPRESSION
            // ==================================================

            console.log(
                "🚀 Lancement impression historique..."
            );


            imprimerHistoriqueKredi(
                transaction,
                paiements
            );

        }
    );

}


// ============================================================
// OUVRIR HISTORIQUE
// ============================================================

async function ouvrirHistorique(
    transactionId
) {

    // ----------------------------------------------------------
    // Rekipere transaction
    // ----------------------------------------------------------

    const transaction =
        transactionsCourantes().find(
            item =>
                normaliserId(
                    item.id
                )
                ===
                normaliserId(
                    transactionId
                )
        );


    if (!transaction) {

        console.warn(
            "Transaction pa jwenn:",
            transactionId
        );

        return;

    }


    // ----------------------------------------------------------
    // ENREGISTRE TRANSACTION SELECTIONNEE
    // ----------------------------------------------------------

    transactionSelectionnee =
        transaction;


    console.log(
        "👁️ Historique ouvri pou transaction:",
        transaction
    );


    // ----------------------------------------------------------
    // REKIPERE PAIEMENTS
    // ----------------------------------------------------------

    // Base d'abord (paiements et retours qui ont baissé la dette).
    let paiements =
        getPaiementsByTransaction(
            transaction.id
        );

    if (
        apiDisponible()
        &&
        transaction.venteId
    ) {

        try {

            paiements =
                await historiqueCredit(
                    transaction.venteId
                );

        } catch (erreur) {

            console.warn("⚠️ Historique (base) :", erreur.message);

        }

    }


    // ----------------------------------------------------------
    // TABLE HISTORIQUE
    // ----------------------------------------------------------

    const table =
        document.querySelector(
            "#tableHistoriquePaiement"
        );


    // ----------------------------------------------------------
    // CLIENT
    // ----------------------------------------------------------

    const client =
        document.querySelector(
            "#historiqueClient"
        );


    // ----------------------------------------------------------
    // RESUME
    // ----------------------------------------------------------

    const resume =
        document.querySelector(
            "#resumeHistorique"
        );


    // ==========================================================
    // AFFICHER CLIENT
    // ==========================================================

    if (client) {

        client.textContent =
            transaction.client?.nom
            ||
            transaction.clientNom
            ||
            "Kliyan pa defini";

    }


    // ==========================================================
    // AFFICHER RESUME
    // ==========================================================

    if (resume) {

        resume.innerHTML = `
            <div class="col-md-4">
                <div class="border rounded p-3 text-center">
                    <small class="text-muted">
                        TOTAL DET
                    </small>

                    <h5 class="fw-bold">
                        ${formatMontant(
                            transaction.total
                        )}
                    </h5>
                </div>
            </div>

            <div class="col-md-4">
                <div class="border rounded p-3 text-center">
                    <small class="text-muted">
                        TOTAL PEYE
                    </small>

                    <h5 class="fw-bold text-success">
                        ${formatMontant(
                            transaction.montantPaye
                        )}
                    </h5>
                </div>
            </div>

            <div class="col-md-4">
                <div class="border rounded p-3 text-center">
                    <small class="text-muted">
                        BALANS AKTYÈL
                    </small>

                    <h5 class="fw-bold text-danger">
                        ${formatMontant(
                            transaction.resteAPayer
                        )}
                    </h5>
                </div>
            </div>
        `;

    }


    // ==========================================================
    // VERIFYE TABLE
    // ==========================================================

    if (!table) {

        console.warn(
            "#tableHistoriquePaiement pa jwenn."
        );

        return;

    }


    // ==========================================================
    // PA GEN PEMAN
    // ==========================================================

    if (paiements.length === 0) {

        table.innerHTML = `
            <tr>
                <td
                    colspan="5"
                    class="text-center text-muted"
                >
                    Poko gen peman ki anrejistre.
                </td>
            </tr>
        `;

    }


    // ==========================================================
    // GEN PEMAN
    // ==========================================================

    else {

        table.innerHTML =
            paiements.map(
                (
                    paiement,
                    index
                ) => `

                    <tr>

                        <td>
                            ${index + 1}
                        </td>

                        <td>
                            ${formatDate(
                                paiement.date
                            )}
                        </td>

                        <td class="text-success fw-bold">
                            ${formatMontant(
                                paiement.montant
                            )}
                            ${
                                paiement.type === "RETOUR"
                                    ? '<span class="badge bg-warning text-dark ms-1">retour</span>'
                                    : paiement.type === "REPRISE"
                                        ? '<span class="badge bg-secondary ms-1">avant mise à jour</span>'
                                        : ""
                            }
                        </td>

                        <td>
                            ${formatMontant(
                                paiement.ancienBalance
                            )}
                        </td>

                        <td class="text-danger fw-bold">
                            ${formatMontant(
                                paiement.nouveauBalance
                            )}
                        </td>

                    </tr>

                `
            ).join("");

    }


    // ==========================================================
    // OUVRI MODAL HISTORIQUE
    // ==========================================================

    const modalElement =
        document.querySelector(
            "#modalHistoriquePaiement"
        );


    if (modalElement) {

        bootstrap.Modal
            .getOrCreateInstance(
                modalElement
            )
            .show();

    }

}

