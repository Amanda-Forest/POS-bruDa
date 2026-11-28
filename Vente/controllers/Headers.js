import { getCart } from "../Donnees/Storage.js";

export function getNombreItemsPanier() {

    const panier = getCart();

    return Array.isArray(panier)
        ? panier.length
        : 0;
}
export function mettreAJourNombreItemsPanier() {

    const badge = document.getElementById("nombreItemsPanier");

    if (!badge) {
        return;
    }

    badge.textContent = getNombreItemsPanier();
}
document.addEventListener(
    "cartUpdated",
    () => {
        mettreAJourNombreItemsPanier();
    }
);
// ==========================================
// controllers/Headers.js
// HEADER PRINCIPAL SOFT-VANN
// ==========================================
export function headers() {

    

    return `

        <div
            class="
                d-none
                d-md-flex
                align-items-center
                gap-3
                mx-4
                py-2
            "
        >

            <!-- ================================= -->
            <!-- DATE -->
            <!-- ================================= -->

            <div>

                <small class="text-muted">
                    Date :
                </small>

                <span
                    class="text-secondary fw-bold"
                >
                    ${new Date().toLocaleDateString("fr-FR")}
                </span>

            </div>


            <!-- ================================= -->
            <!-- POSTE -->
            <!-- ================================= -->

            <div
                class="d-flex flex-column mx-3"
            >

                <div class="form-group">

                    <small class="text-muted">
                        Cheche yon Pwodwi
                    </small>

                </div>

            </div>


            <!-- ================================= -->
            <!-- RECHERCHE PRODUIT -->
            <!-- ================================= -->

            <div
                class="
                    flex-grow-1
                    position-relative
                "
            >

                <input
                    type="text"
                    id="rechercheProduit"
                    class="form-control pe-5"
                    placeholder="Rechèch pwodwi..."
                    autocomplete="off"
                >


                <div
                    class="
                        liste-resultat
                        border
                        bg-white
                        shadow
                        rounded
                        w-100
                        position-absolute
                        d-none
                    "
                    style="z-index:1050"
                >
                </div>

            </div>


            <!-- ================================= -->
            <!-- BOUTON AJOUTER -->
            <!-- ================================= -->

            <div>

                <button
                    type="button"
                    class="
                        btn
                        btn-primary
                        btn-ajouter
                        text-nowrap
                    "
                >

                    Ajoute Nan Panye

                </button>

            </div>


            <!-- ================================= -->
            <!-- ESPACE CENTRAL -->
            <!-- ================================= -->

            <div class="flex-grow-1"></div>


           

            <!-- ================================= -->
            <!-- PANIER -->
            <!-- ================================= -->

            <div
                class="
                    cart-item
                    position-relative
                    ms-2
                "
            >

                <img
                    src="Vente/images/cart.svg"
                    alt="Panier"
                    width="28"
                    height="28"
                >


             <div
                id="nombreItemsPanier"
                class="
                    position-absolute
                    top-0
                    start-100
                    translate-middle
                    badge
                    rounded-pill
                    bg-danger
                "
            >
                ${getNombreItemsPanier()}
            </div>

            </div>

        </div>


        <!-- ================================= -->
        <!-- LIGNE SEPARATRICE -->
        <!-- ================================= -->

        <hr
            class="
                border-2
                border-secondary
                my-2
            "
        >

    `;
}
document.addEventListener("cartUpdated", () => {
    mettreAJourNombreItemsPanier();
});