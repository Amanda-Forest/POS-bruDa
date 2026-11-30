
// ======================================================
// RAPO STOCK
// AFFICHE SELMAN AJOUT / ANTRE STOCK
// ======================================================

import {
    getStockMouvements
} from "../Donnees/Storage.js";


// ======================================================
// FORMAT DATE
// ======================================================

function formatDate(date) {

    if (!date) {
        return "-";
    }

    return new Intl.DateTimeFormat(
        "fr-FR",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    ).format(
        new Date(date)
    );

}


// ======================================================
// RAPO
// ======================================================

export function rapo() {

    // ==============================================
    // TOUS LES MOUVEMENTS ENREGISTRES
    // ==============================================

    const tousMouvements =
        getStockMouvements() || [];


    // ==============================================
    // FILTRE
    //
    // Nou kenbe SELMAN antre stock.
    //
    // ENTREE = lè yo ajoute stock nan envantè.
    //
    // SORTIE / VENTE / REMOVE_STOCK pa antre nan rapò.
    // ==============================================

    const mouvements =
        tousMouvements.filter(
            mouvement => {

                return (
                    String(
                        mouvement.type || ""
                    ).toUpperCase()
                    ===
                    "ENTREE"
                );

            }
        );


    let lignes = "";


    // ==================================================
    // PA GEN AJOUT STOCK
    // ==================================================

    if (
        mouvements.length === 0
    ) {

        lignes = `

            <tr>

                <td
                    colspan="8"
                    class="text-center text-muted py-4"
                >

                    Aucun ajout de stock enregistré.

                </td>

            </tr>

        `;

    }


    // ==================================================
    // AJOUTS STOCK
    // ==================================================

    else {

        lignes =
            mouvements
                .slice()
                .reverse()
                .map(
                    mouvement => {

                        return `

                            <tr>

                                <!-- ID -->

                                <td>

                                    <small>

                                        ${
                                            mouvement.id
                                            || "-"
                                        }

                                    </small>

                                </td>


                                <!-- TYPE -->

                                <td>

                                    <span
                                        class="badge bg-success"
                                    >

                                        AJOUT STOCK

                                    </span>

                                </td>


                                <!-- QUANTITE -->

                                <td>

                                    <strong
                                        class="text-success"
                                    >

                                        +

                                        ${
                                            mouvement.quantite
                                            ?? 0
                                        }

                                    </strong>

                                </td>


                                <!-- DESCRIPTION -->

                                <td>

                                    ${
                                        mouvement.deskripsyon
                                        || "-"
                                    }

                                </td>


                                <!-- STOCK AVANT -->

                                <td>

                                    ${
                                        mouvement.ancienStock
                                        ?? "-"
                                    }

                                </td>


                                <!-- STOCK APRES -->

                                <td>

                                    ${
                                        mouvement.nouveauStock
                                        ?? "-"
                                    }

                                </td>


                                <!-- CODE -->

                                <td>

                                    ${
                                        mouvement.kod
                                        || "-"
                                    }

                                </td>


                                <!-- DATE -->

                                <td>

                                    ${
                                        formatDate(
                                            mouvement.date
                                        )
                                    }

                                </td>

                            </tr>

                        `;

                    }
                )
                .join("");

    }


    // ==================================================
    // HTML
    // ==================================================

    return `

        <div class="container-fluid py-3">


            <!-- ===================================== -->
            <!-- ENTETE -->
            <!-- ===================================== -->

            <div
                class="d-flex
                       justify-content-between
                       align-items-center
                       mb-3"
            >

                <div>

                    <h4
                        class="fw-bold text-success mb-1"
                    >

                        RAPO AJOUT STOCK

                    </h4>


                    <small class="text-muted">

                        Istorik tout pwodwi ki ajoute
                        nan envantè a.

                        Vant ak sòti stock yo
                        pa parèt isit la.

                    </small>

                </div>


                <div>

                    <span
                        id="compteurAjoutStock"
                        class="badge bg-success fs-6"
                    >

                        ${
                            mouvements.length
                        }

                        Ajout Stock

                    </span>

                </div>

            </div>


            <!-- ===================================== -->
            <!-- TABLEAU -->
            <!-- ===================================== -->

            <div class="card shadow-sm">

                <div class="card-body">

                    <div class="table-responsive">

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

                                    <th>
                                        ID
                                    </th>

                                    <th>
                                        TIP
                                    </th>

                                    <th>
                                        KANTITE AJOUTE
                                    </th>

                                    <th>
                                        DESKRIPSYON
                                    </th>

                                    <th>
                                        STOCK AVAN
                                    </th>

                                    <th>
                                        STOCK APRÈ
                                    </th>

                                    <th>
                                        KOD
                                    </th>

                                    <th>
                                        DAT
                                    </th>

                                </tr>

                            </thead>


                            <tbody
                                id="tableRapo"
                            >

                                ${lignes}

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

        </div>

    `;

}
