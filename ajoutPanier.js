// ==========================================
// ajoutPanier.js
// ==========================================

export function AjoutPanier() {

    return `

        <div>

            <!-- ========================================== -->
            <!-- TABLE PANYE -->
            <!-- ========================================== -->

            <div class="table-responsive">

                <table class="table table-hover">

                    <thead class="bg-primary text-white">

                        <tr>

                            <th scope="col">
                                DESKRIPSYON
                            </th>

                            <th scope="col">
                                KANTITE
                            </th>

                            <th scope="col">
                                PRI INITE
                            </th>

                            <th scope="col">
                                MONTAN
                            </th>

                            <th scope="col">
                                KOD
                            </th>

                            <th scope="col">
                                KTE STOK
                            </th>

                        </tr>

                    </thead>


                    <tbody
                        class="js-panye-item"
                    >

                    </tbody>

                </table>

            </div>


            <!-- ========================================== -->
            <!-- BOUTON DEVI -->
            <!-- ========================================== -->

            <div
                class="
                    d-flex
                    justify-content-end
                    gap-2
                    mt-3
                "
            >

                <button
                    type="button"
                    id="btnDevi"
                    class="
                        btn
                        btn-primary
                        fw-bold
                    "
                >

                    📄 DEVI

                </button>

            </div>


        </div>

    `;

}