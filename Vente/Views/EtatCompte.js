// ============================================================
// EtatCompte.js
// Etat de compte d'un client ayant des transactions KREDI
// ============================================================


import {
    getTransactions,
    getPaiementsByTransaction,
    estTransactionValide
} from "../Donnees/Storage.js";

// ============================================================
// FORMAT MONTANT
// ============================================================

function formatMontant(
    montant
) {

    return `${Number(
        montant || 0
    ).toLocaleString()} HTG`;

}


// ============================================================
// FORMAT DATE
// ============================================================

function formatDate(
    date
) {

    if (!date) {

        return "-";

    }

    return new Date(
        date
    ).toLocaleString();

}


// ============================================================
// RECUPERER ETAT DE COMPTE CLIENT
// ============================================================

export function getEtatCompteClient(
    clientId
) {

    const transactions =
        getTransactions()
            .filter(estTransactionValide);

    // --------------------------------------------------------
    // Vérification ID client
    // --------------------------------------------------------

    if (
        clientId === undefined ||
        clientId === null ||
        clientId === ""
    ) {

        return {

            success: false,

            message:
                "Client ID manquant."

        };

    }


    // --------------------------------------------------------
    // Transactions du client
    // --------------------------------------------------------

    const transactionsClient =
        transactions.filter(

            transaction => {

                const idClient =
                    transaction.client?.id
                    ??
                    transaction.clientId;


                return (

                    String(
                        idClient
                    ).trim()

                    ===

                    String(
                        clientId
                    ).trim()

                );

            }

        );


    if (
        transactionsClient.length === 0
    ) {

        return {

            success: true,

            clientId,

            clientNom:
                "Client",

            transactions: [],

            paiements: [],

            resume: {

                totalCredit: 0,

                totalPaye: 0,

                balance: 0,

                nombreCredits: 0,

                nombrePaiements: 0

            }

        };

    }


    // --------------------------------------------------------
    // Nom client
    // --------------------------------------------------------

    const premiereTransaction =
        transactionsClient[0];


    const clientNom =
        premiereTransaction.client?.nom
        ||
        premiereTransaction.clientNom
        ||
        "Client";


    // --------------------------------------------------------
    // Garder uniquement les crédits
    // --------------------------------------------------------

    const credits =
        transactionsClient.filter(

            transaction => {

                const statut =
                    String(
                        transaction.statut
                        ||
                        ""
                    )
                    .trim()
                    .toUpperCase();


                return (

                    statut === "KREDI"

                    ||

                    statut === "CREDIT"

                    ||

                    statut === "CRÉDIT"

                    ||

                    Number(
                        transaction.resteAPayer
                        ||
                        0
                    ) > 0

                );

            }

        );


    // --------------------------------------------------------
    // Récupérer les paiements
    // --------------------------------------------------------

    let tousLesPaiements = [];


    credits.forEach(

        transaction => {

            const paiements =
                getPaiementsByTransaction(
                    transaction.id
                );


            tousLesPaiements =
                [
                    ...tousLesPaiements,
                    ...paiements
                ];

        }

    );


    // --------------------------------------------------------
    // Total crédit
    // --------------------------------------------------------

    const totalCredit =
        credits.reduce(

            (
                total,
                transaction
            ) => {

                return (

                    total

                    +

                    Number(
                        transaction.total
                        ||
                        0
                    )

                );

            },

            0

        );


    // --------------------------------------------------------
    // Total payé
    // --------------------------------------------------------

    const totalPaye =
        credits.reduce(

            (
                total,
                transaction
            ) => {

                return (

                    total

                    +

                    Number(
                        transaction.montantPaye
                        ||
                        0
                    )

                );

            },

            0

        );


    // --------------------------------------------------------
    // Balance
    // --------------------------------------------------------

    const balance =
        credits.reduce(

            (
                total,
                transaction
            ) => {

                return (

                    total

                    +

                    Number(
                        transaction.resteAPayer
                        ||
                        0
                    )

                );

            },

            0

        );


    // --------------------------------------------------------
    // Retourner état complet
    // --------------------------------------------------------

    return {

        success: true,

        clientId,

        clientNom,

        transactions:
            credits,

        paiements:
            tousLesPaiements,

        resume: {

            totalCredit,

            totalPaye,

            balance,

            nombreCredits:
                credits.length,

            nombrePaiements:
                tousLesPaiements.length

        }

    };

}


// ============================================================
// AFFICHER ETAT DE COMPTE
// ============================================================

export function afficherEtatCompteClient(
    clientId,
    containerId = "#etatCompteClient"
) {

    const resultat =
        getEtatCompteClient(
            clientId
        );


    if (
        !resultat.success
    ) {

        // alert(
        //     resultat.message
        // );

        return;

    }


    const container =
        document.querySelector(
            containerId
        );


    if (!container) {

        console.error(
            `Container ${containerId} pa jwenn.`
        );

        return;

    }


    const resume =
        resultat.resume;


    // ========================================================
    // RESUME
    // ========================================================

    container.innerHTML = `

        <div class="mb-3">

            <h4 class="fw-bold">

                État de compte

            </h4>

            <div>

                Client :
                <strong>

                    ${
                        resultat.clientNom
                    }

                </strong>

            </div>

        </div>


        <div class="row g-3 mb-4">


            <!-- TOTAL CREDIT -->

            <div class="col-md-3">

                <div
                    class="
                        card
                        border-primary
                        h-100
                    "
                >

                    <div
                        class="
                            card-body
                            text-center
                        "
                    >

                        <small
                            class="text-muted"
                        >

                            TOTAL CRÉDIT

                        </small>

                        <h5
                            class="fw-bold text-primary mt-2"
                        >

                            ${
                                formatMontant(
                                    resume.totalCredit
                                )
                            }

                        </h5>

                    </div>

                </div>

            </div>


            <!-- TOTAL PAYE -->

            <div class="col-md-3">

                <div
                    class="
                        card
                        border-success
                        h-100
                    "
                >

                    <div
                        class="
                            card-body
                            text-center
                        "
                    >

                        <small
                            class="text-muted"
                        >

                            TOTAL PAYÉ

                        </small>

                        <h5
                            class="
                                fw-bold
                                text-success
                                mt-2
                            "
                        >

                            ${
                                formatMontant(
                                    resume.totalPaye
                                )
                            }

                        </h5>

                    </div>

                </div>

            </div>


            <!-- BALANCE -->

            <div class="col-md-3">

                <div
                    class="
                        card
                        border-danger
                        h-100
                    "
                >

                    <div
                        class="
                            card-body
                            text-center
                        "
                    >

                        <small
                            class="text-muted"
                        >

                            BALANCE

                        </small>

                        <h5
                            class="
                                fw-bold
                                text-danger
                                mt-2
                            "
                        >

                            ${
                                formatMontant(
                                    resume.balance
                                )
                            }

                        </h5>

                    </div>

                </div>

            </div>


            <!-- NOMBRE PAIEMENTS -->

            <div class="col-md-3">

                <div
                    class="
                        card
                        border-info
                        h-100
                    "
                >

                    <div
                        class="
                            card-body
                            text-center
                        "
                    >

                        <small
                            class="text-muted"
                        >

                            VERSEMENTS

                        </small>

                        <h5
                            class="
                                fw-bold
                                text-info
                                mt-2
                            "
                        >

                            ${
                                resume.nombrePaiements
                            }

                        </h5>

                    </div>

                </div>

            </div>

        </div>


        <!-- =================================================
             TRANSACTIONS
        ================================================= -->

        <h5 class="fw-bold mt-4">

            Historique des crédits

        </h5>


        <div class="table-responsive">

            <table
                class="
                    table
                    table-bordered
                    table-hover
                "
            >

                <thead
                    class="table-light"
                >

                    <tr>

                        <th>
                            #
                        </th>

                        <th>
                            Date
                        </th>

                        <th>
                            Transaction
                        </th>

                        <th>
                            Total
                        </th>

                        <th>
                            Payé
                        </th>

                        <th>
                            Balance
                        </th>

                        <th>
                            Statut
                        </th>

                    </tr>

                </thead>


                <tbody>

                    ${
                        creditsHTML(
                            resultat.transactions
                        )
                    }

                </tbody>

            </table>

        </div>


        <!-- =================================================
             PAIEMENTS
        ================================================= -->

        <h5 class="fw-bold mt-4">

            Historique des versements

        </h5>


        <div class="table-responsive">

            <table
                class="
                    table
                    table-bordered
                    table-hover
                "
            >

                <thead
                    class="table-light"
                >

                    <tr>

                        <th>
                            #
                        </th>

                        <th>
                            Date
                        </th>

                        <th>
                            Référence
                        </th>

                        <th>
                            Transaction
                        </th>

                        <th>
                            Montant
                        </th>

                        <th>
                            Ancien solde
                        </th>

                        <th>
                            Nouveau solde
                        </th>

                    </tr>

                </thead>


                <tbody>

                    ${
                        paiementsHTML(
                            resultat.paiements
                        )
                    }

                </tbody>

            </table>

        </div>

    `;

}


// ============================================================
// HTML TRANSACTIONS
// ============================================================

function creditsHTML(
    transactions
) {

    if (
        transactions.length === 0
    ) {

        return `

            <tr>

                <td
                    colspan="7"
                    class="text-center text-muted"
                >

                    Aucun crédit trouvé.

                </td>

            </tr>

        `;

    }


    return transactions.map(

        (
            transaction,
            index
        ) => `

            <tr>

                <td>

                    ${
                        index + 1
                    }

                </td>

                <td>

                    ${
                        formatDate(
                            transaction.date
                        )
                    }

                </td>

                <td>

                    ${
                        transaction.id
                        ||
                        "-"
                    }

                </td>

                <td>

                    ${
                        formatMontant(
                            transaction.total
                        )
                    }

                </td>

                <td
                    class="
                        text-success
                        fw-bold
                    "
                >

                    ${
                        formatMontant(
                            transaction.montantPaye
                        )
                    }

                </td>

                <td
                    class="
                        text-danger
                        fw-bold
                    "
                >

                    ${
                        formatMontant(
                            transaction.resteAPayer
                        )
                    }

                </td>

                <td>

                    <span
                        class="
                            badge
                            ${
                                Number(
                                    transaction.resteAPayer
                                    ||
                                    0
                                ) > 0

                                ?

                                "bg-danger"

                                :

                                "bg-success"
                            }
                        "
                    >

                        ${
                            transaction.statut
                            ||
                            "-"
                        }

                    </span>

                </td>

            </tr>

        `

    ).join("");

}


// ============================================================
// HTML PAIEMENTS
// ============================================================

function paiementsHTML(
    paiements
) {

    if (
        paiements.length === 0
    ) {

        return `

            <tr>

                <td
                    colspan="7"
                    class="text-center text-muted"
                >

                    Aucun versement enregistré.

                </td>

            </tr>

        `;

    }


    return paiements.map(

        (
            paiement,
            index
        ) => `

            <tr>

                <td>

                    ${
                        index + 1
                    }

                </td>

                <td>

                    ${
                        formatDate(
                            paiement.date
                        )
                    }

                </td>

                <td>

                    <strong>

                        ${
                            paiement.reference
                            ||
                            "-"
                        }

                    </strong>

                </td>

                <td>

                    ${
                        paiement.transactionId
                        ||
                        "-"
                    }

                </td>

                <td
                    class="
                        text-success
                        fw-bold
                    "
                >

                    ${
                        formatMontant(
                            paiement.montant
                        )
                    }

                </td>

                <td>

                    ${
                        formatMontant(
                            paiement.ancienBalance
                        )
                    }

                </td>

                <td
                    class="
                        text-danger
                        fw-bold
                    "
                >

                    ${
                        formatMontant(
                            paiement.nouveauBalance
                        )
                    }

                </td>

            </tr>

        `

    ).join("");

}