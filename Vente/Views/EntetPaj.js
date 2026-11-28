export function enteteBas() {

    return `
        <div class="d-none d-md-flex align-items-center gap-3 mx-4">

            <!-- DATE -->
            <div>
                <small class="text-muted">Date :</small>
                <span class="text-secondary fw-bold">
                    12/06/2026
                </span>
            </div>

            <!-- ORDINATEUR -->
            <div class="d-flex flex-column mx-3">
                <div class="form-group">
                    <select class="form-select">
                        <option value="">Ordinateur</option>
                    </select>
                </div>
            </div>

            <!-- RECHERCHE -->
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
                    style="z-index:1050">
                </div>

            </div>

            <!-- BOUTON -->
            <span class="rech">
                <button class="btn btn-primary btn-ajouter">
                    Ajoute Nan Panye
                </button>
            </span>

            <!-- FACTURE -->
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