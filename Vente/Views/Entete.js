// ========================================
// ANTÈT CAISSE
// ========================================

export function enteteVann() {

    return `

        <div class="d-none d-md-flex align-items-center gap-3 mx-4">

            <div>
                <small class="text-muted">
                    Date :
                </small>

                <span class="text-secondary fw-bold">
                    12/06/2026
                </span>
            </div>


            <div class="d-flex flex-column mx-3">

                <select class="form-select">

                    <option value="">
                        Ordinateur
                    </option>

                </select>

            </div>


            <div class="flex-grow-1 position-relative">

                <input
                    type="text"
                    id="rechercheProduit"
                    class="form-control"
                    placeholder="Rechèch pwodwi..."
                    autocomplete="off"
                >

                <div
                    class="liste-resultat border bg-white shadow rounded w-100 position-absolute d-none"
                    style="z-index:1050"
                >
                </div>

            </div>


            <button class="btn btn-primary btn-ajouter">
                Ajoute Nan Panye
            </button>


            <div>

                <small class="text-muted">
                    # Fakti :
                    <span>SOF-0000123</span>
                </small>

            </div>

        </div>

        <hr class="border-2 border-secondary">

    `;
}


// ========================================
// ANTÈT ENVANTE
// ========================================

export function enteteInventaire() {

    return `

        <div class="d-none d-md-flex align-items-center gap-3 mx-4">

            <div>

                <small class="text-muted">
                    Date :
                </small>

                <span class="text-secondary fw-bold">
                    12/06/2026
                </span>

            </div>


            <div class="d-flex flex-column mx-3">

                <select class="form-select">

                    <option value="">
                        Ordinateur
                    </option>

                </select>

            </div>


            <div class="flex-grow-1">

                <input
                    type="text"
                    id="rechercheInventaire"
                    class="form-control"
                    placeholder="Rechèch pwodwi pou modifye..."
                    autocomplete="off"
                >

            </div>

        </div>


        <hr class="border-2 border-secondary">

    `;
}


// ========================================
// ANTÈT SENP
// DET / KREDI / RAPO
// ========================================

export function enteteSimple() {

    return `

        <div class="d-none d-md-flex align-items-center gap-3 mx-4">

            <div>

                <small class="text-muted">
                    Date :
                </small>

                <span class="text-secondary fw-bold">
                    12/06/2026
                </span>

            </div>


            <div>

                <select class="form-select">

                    <option value="">
                        Ordinateur
                    </option>

                </select>

            </div>

        </div>


        <hr class="border-2 border-secondary">

    `;
}