 export function headers() {
    return `
        <div class="d-none d-md-flex align-items-center gap-3 mx-4">

            <div> 
                <small class="text-muted">Date :</small>
                <span class="text-secondary fw-bold">12/06/2026</span>
            </div>

            <div class="d-flex flex-column mx-3">
                <div class="form-group">
                    <span>
                        <select class="form-select">
                            <option value="">Ordinateur</option>
                        </select>
                    </span>
                </div>
            </div>

            <div class="flex-grow-1 position-relative">

                <input 
                    type="text"
                    id="rechercheProduit"
                    class="form-control pe-5"
                    placeholder="Rechèch pwodwi..."
                    autocomplete="off"
                >

                <div 
                    class="liste-resultat border bg-white shadow rounded w-100 position-absolute d-none"
                    style="z-index:1050">
                </div>

            </div>

            <span class="rech">
                <button class="btn btn-primary btn-ajouter">
                    Ajoute Nan Panye
                </button>
            </span>

            <div>
                <small class="text-muted">
                    # Fakti : <span>SOF-0000123</span>
                </small>
            </div>

            <div class="cart-item position-relative">

                <img src="/vente/images/cart.svg" alt="Panier">

                <div 
                    class="position-absolute top-0 start-100 translate-middle 
                    badge rounded-pill bg-danger">
                    0
                </div>

            </div>

        </div>

        <hr class="border-2 border-secondary">
    `;
}
