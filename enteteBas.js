import {
    ajouterSurClik,
    ajouteAuPanier,
    selectedProduct,
    setSelectedProduct,
    panye
} from "../Donnees/cart.js";

import { navigation } from "../Pages/Navigation.js";


// ================================
// ENTÊTE DE LA CAISSE
// ================================
function enteteBas() {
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


// ================================
// INITIALISATION DE LA PAGE
// ================================
function initialiserCaisse() {

    const navigationElement = document.querySelector(".navigation-js");
    const containerElement = document.querySelector(".js-container");

    if (navigationElement) {
        navigationElement.innerHTML = navigation();
    }

    if (containerElement) {
        containerElement.innerHTML = enteteBas();
    }

    initialiserRecherche();
    initialiserBoutonAjouter();
}


// ================================
// RECHERCHE PRODUIT
// ================================
function initialiserRecherche() {

    const input = document.querySelector("#rechercheProduit");

    if (!input) return;

    // Fonksyon ki jere klik sou rezilta rechèch la
    ajouterSurClik();
}


// ================================
// BOUTON AJOUTER AU PANIER
// ================================
function initialiserBoutonAjouter() {

    const btnAjouter = document.querySelector(".btn-ajouter");

    const input = document.querySelector("#rechercheProduit");

    const liste = document.querySelector(".liste-resultat");

    if (!btnAjouter || !input || !liste) return;

    btnAjouter.addEventListener("click", () => {

        if (!selectedProduct) {
            console.log("Aucun produit sélectionné");
            return;
        }

        ajouteAuPanier(selectedProduct);

        input.value = "";

        setSelectedProduct(null);

        liste.classList.add("d-none");

        updatePanier();
    });
}


// ================================
// METTRE À JOUR LE PANIER
// ================================
export function updatePanier() {

    panye.forEach(p => {

        p.montan = p.kantite * p.prixInite;

    });

    console.log("PANIER =>", panye);
}


// ================================
// LANCEMENT
// ================================
initialiserCaisse();