// ========================================
// Views/det.js
// Page DET - Kliyan ki dwe
// ========================================

import {
    netwaye
} from "../Donnees/utils/netwayeEspas.js";


// ========================================
// PAGE DET
// ========================================

export function det() {

    netwaye();


    return `

        <div class="container-fluid">

            <div class="card shadow-sm">


                <!-- ===================================== -->
                <!-- HEADER -->
                <!-- ===================================== -->

                <div
                    class="
                        card-header
                        d-flex
                        justify-content-between
                        align-items-center mb-3
                    "
                >

                    <div>

                        <h4 class="fw-bold mb-0">

                            DET

                        </h4>


                        <small>

                            LIS KLIYAN KI GEN DÈT

                        </small>

                    </div>

                </div>


                <!-- ===================================== -->
                <!-- BODY -->
                <!-- ===================================== -->

                <div class="card-body">


                    <!-- ===================================== -->
                    <!-- RECHERCHE CLIENT -->
                    <!-- ===================================== -->

                    <div
                        class="
                            row
                            align-items-center
                            mb-4
                            g-2
                        "
                    >

                        <!-- LABEL -->

                        <div class="col-md-3">

                            <label
                                for="rechercheClientCredit"
                                class="
                                    form-label
                                    fw-bold
                                    mb-0
                                "
                            >

                                Rechercher un client :

                            </label>

                        </div>


                        <!-- INPUT -->

                        <div class="col-md-6">

                            <input
                                type="search"
                                id="rechercheClientCredit"
                                class="form-control"
                                placeholder="Rechercher par nom ou téléphone..."
                            >

                        </div>


                    </div>


                    <!-- ===================================== -->
                    <!-- TABLE DET -->
                    <!-- ===================================== -->

                    <div class="table-responsive">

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

                                    <th>#</th>

                                    <th>Kliyan</th>

                                    <th>Telefòn</th>

                                    <th>Total</th>

                                    <th>Deja peye</th>

                                    <th>Balans</th>

                                    <th>Dat</th>

                                    <th>Aksyon</th>

                                </tr>

                            </thead>


                            <tbody
                                id="tableDet"
                            >

                            </tbody>

                        </table>

                    </div>


                </div>

            </div>

        </div>


        <!-- ===================================== -->
        <!-- MODAL PAIEMENT -->
        <!-- ===================================== -->

        <div
            class="modal fade"
            id="modalPaiement"
            tabindex="-1"
        >

            <div
                class="modal-dialog modal-dialog-centered"
            >

                <div class="modal-content">


                    <!-- HEADER -->

                    <div
                        class="
                            modal-header
                            bg-success
                            text-white
                        "
                    >

                        <h5 class="modal-title">

                            PEMAN KREDI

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


                        <div class="mb-3">

                            <label
                                class="form-label"
                            >

                                Balans kliyan an

                            </label>


                            <input
                                type="text"
                                id="balanceActuel"
                                class="form-control"
                                readonly
                            >

                        </div>


                        <div class="mb-3">

                            <label
                                class="form-label"
                            >

                                Montan kliyan vle peye

                            </label>


                            <input
                                type="number"
                                id="montantVersement"
                                class="form-control"
                                min="0"
                                step="0.01"
                            >

                        </div>

                            


                    </div>


                    <!-- FOOTER -->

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
                            id="confirmerPaiement"
                            class="
                                btn
                                btn-success
                                fw-bold
                            "
                        >

                            KONFIME PEMAN

                        </button>


                    </div>

                </div>

            </div>

        </div>


        <!-- ===================================== -->
        <!-- MODAL HISTORIQUE PAIEMENT -->
        <!-- ===================================== -->

        <div
            class="modal fade"
            id="modalHistoriquePaiement"
            tabindex="-1"
        >

            <div
                class="
                    modal-dialog
                    modal-lg
                    modal-dialog-centered
                "
            >

                <div class="modal-content">


                    <!-- HEADER -->

                    <div
                        class="
                            modal-header
                            bg-info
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

                                HISTORIQUE PAIEMENT

                            </h5>


                            <small
                                id="historiqueClient"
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


                        <!-- RESUME -->

                        <div
                            id="resumeHistorique"
                            class="row g-3 mb-4"
                        >

                        </div>


                        <!-- TABLE -->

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

                               <thead class="table-light">

                                    <tr>

                                        <th>#</th>

                                        <th>Référence</th>

                                        <th>Dat</th>

                                        <th>Montan vèse</th>

                                        <th>Ansyen balans</th>

                                        <th>Nouvo balans</th>

                                        <th>Aksyon</th>

                                    </tr>

                                </thead>


                                <tbody
                                    id="tableHistoriquePaiement"
                                >

                                </tbody>

                            </table>

                        </div>

                    </div>


                    <!-- FOOTER -->

                    <div class="modal-footer">
                    <div class="modal-footer">

                            <button
                                type="button"
                                class="btn btn-primary"
                                id="btnImprimerHistoriquePaiement"
                            >
                                🖨️ IMPRIME ISTORIK
                            </button>

                        </div>

                        <button
                            type="button"
                            class="btn btn-secondary"
                            data-bs-dismiss="modal"
                        >

                            FÈMEN

                        </button>

                    </div>

                </div>

            </div>

        </div>

    `;

}