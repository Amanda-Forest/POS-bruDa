
// ======================================================
// IMPORTS
// ======================================================
import {
    mettreAJourNombreItemsPanier
} from "../controllers/Headers.js";

import {
    enregistrerSortieStock
} from "./StockMouvements.js";


import {
    formatMoney,
    calculSousTotal,
    taks,
    grandTotal,
    rabeSurTotal
} from "./utils/calcul.js";


import {
    getProducts,
    updateProduct,
    saveCart,
    addSyncAction
} from "./Storage.js";


// ======================================================
// TAXE ACTIVE
// ======================================================

const TAXE_KEY =
    "softvann_taux_taxe";


// ======================================================
// RABAIS ACTIVE
// ======================================================

const RABE_KEY =
    "softvann_taux_rabe";

const RABE_TYPE_KEY =
    "softvann_type_rabe";

const RABE_MONTANT_KEY =
    "softvann_montant_rabe";

// ======================================================
// JWENN RABAIS ACTIVE
// ======================================================

export function getTauxRabe() {

    const taux =
        Number(
            localStorage.getItem(
                RABE_KEY
            )
        );


    if (
        !Number.isFinite(taux)
        ||
        taux < 0
    ) {

        return 0;

    }


    return Math.min(
        taux,
        100
    );

}
export function getTypeRabe() {

    return (
        localStorage.getItem(RABE_TYPE_KEY)
        || "POURCENTAGE"
    );
}

export function setTypeRabe(type) {

    const valeur =
        type === "CLIENT_SPECIAL"
            ? "CLIENT_SPECIAL"
            : "POURCENTAGE";

    localStorage.setItem(
        RABE_TYPE_KEY,
        valeur
    );

    meteStatistik();

    return valeur;
}


export function getMontantRabe() {

    const montant =
        Number(
            localStorage.getItem(
                RABE_MONTANT_KEY
            )
        );

    if (
        !Number.isFinite(montant)
        ||
        montant < 0
    ) {

        return 0;
    }

    return montant;
}
export function setMontantRabe(montant) {

    let valeur =
        Number(montant);

    if (
        !Number.isFinite(valeur)
        ||
        valeur < 0
    ) {

        valeur = 0;
    }

    localStorage.setItem(
        RABE_MONTANT_KEY,
        String(valeur)
    );

    meteStatistik();

    return valeur;
}


// ======================================================
// CHANJE RABAIS
// ======================================================

export function setTauxRabe(taux) {

    let nouveauTaux = Number(taux);

    if (
        !Number.isFinite(nouveauTaux)
        || nouveauTaux < 0
    ) {
        nouveauTaux = 0;
    }

    if (nouveauTaux > 100) {
        nouveauTaux = 100;
    }

    localStorage.setItem(
        RABE_KEY,
        String(nouveauTaux)
    );

    // Lè se yon taux %, nou retire
    // mode CLIENT_SPECIAL la.

    localStorage.setItem(
        RABE_TYPE_KEY,
        "POURCENTAGE"
    );

    localStorage.setItem(
        RABE_MONTANT_KEY,
        "0"
    );

    meteStatistik();

    return nouveauTaux;
}


// ======================================================
// RETIRE RABAIS
// ======================================================

export function retirerRabe() {

    localStorage.setItem(
        RABE_KEY,
        "0"
    );

    localStorage.setItem(
        RABE_TYPE_KEY,
        "POURCENTAGE"
    );

    localStorage.setItem(
        RABE_MONTANT_KEY,
        "0"
    );

    meteStatistik();

    return 0;
}

// ======================================================
// JWENN TAXE ACTIVE
// ======================================================

export function getTauxTaks() {

    const taux =
        Number(
            localStorage.getItem(
                TAXE_KEY
            )
        );


    if (
        !Number.isFinite(taux)
        ||
        taux < 0
    ) {

        return 0;

    }


    return taux;

}


// ======================================================
// CHANJE TAXE
// ======================================================

export function setTauxTaks(
    taux
) {

    let nouveauTaux =
        Number(
            taux
        );


    if (
        !Number.isFinite(
            nouveauTaux
        )
        ||
        nouveauTaux < 0
    ) {

        nouveauTaux =
            0;

    }


    if (
        nouveauTaux > 100
    ) {

        nouveauTaux =
            100;

    }


    localStorage.setItem(

        TAXE_KEY,

        String(
            nouveauTaux
        )

    );


    meteStatistik();


    return nouveauTaux;

}


// ======================================================
// APLIKE TAXE 10%
// ======================================================

export function appliquerTaks10() {

    return setTauxTaks(
        10
    );

}


// ======================================================
// RETIRE TAXE
// ======================================================

export function retirerTaks() {

    return setTauxTaks(
        0
    );

}


// ======================================================
// PANYE
// ======================================================

export const panye = [];


// ======================================================
// PRODUIT SELECTIONNE
// ======================================================

export let selectedProduct =
    null;


// ======================================================
// CHOISIR PRODUIT
// ======================================================

export function setSelectedProduct(
    produit
) {

    selectedProduct =
        produit;

}


// ======================================================
// OBTENIR PRIX VENTE D'UN PRODUIT
//
// Priorité:
// 1. prixVente
// 2. prixInite
// 3. prixUnitaire
// 4. prix
// ======================================================

function obtenirPrixVente(
    produit = {}
) {

    return Number(

        produit.prixVente

        ??

        produit.prixInite

        ??

        produit.prixUnitaire

        ??

        produit.prix

        ??

        0

    );

}


// ======================================================
// OBTENIR PRIX ACHAT D'UN PRODUIT
// ======================================================

function obtenirPrixAchat(
    produit = {}
) {

    return Number(

        produit.prixAchat

        ??

        produit.coutAchat

        ??

        produit.prixAchatUnitaire

        ??

        0

    );

}


// ======================================================
// OBTENIR STOCK
// ======================================================

function obtenirStock(
    produit = {}
) {

    return Number(

        produit.kantiteStok

        ??

        produit.quantite

        ??

        produit.stock

        ??

        0

    );

}


// ======================================================
// NORMALISER ARTICLE PANIER
//
// Important:
// Le panier conserve les deux prix:
//
// prixAchat = coût réel
// prixVente = prix vendu
//
// prixInite = compatibilité ancien code
// ======================================================

function normaliserArticlePanier(
    produit = {},
    quantite = 1
) {

    const prixAchat =
        Number(
            obtenirPrixAchat(
                produit
            )
        );


    const prixVente =
        Number(
            obtenirPrixVente(
                produit
            )
        );


    return {

        id:
            produit.id,


        produitId:
            produit.id,


        deskripsyon:

            produit.deskripsyon

            ??

            produit.description

            ??

            produit.nom

            ??

            "",


        description:

            produit.description

            ??

            produit.deskripsyon

            ??

            produit.nom

            ??

            "",


        // ==========================================
        // PRIX ACHAT
        // ==========================================

        prixAchat:

            Number.isFinite(
                prixAchat
            )
                ? prixAchat
                : 0,


        // ==========================================
        // PRIX VENTE
        // ==========================================

        prixVente:

            Number.isFinite(
                prixVente
            )
                ? prixVente
                : 0,


        // ==========================================
        // COMPATIBILITÉ ANCIEN CODE
        // ==========================================

        prixInite:

            Number.isFinite(
                prixVente
            )
                ? prixVente
                : 0,


        kantite:

            Math.max(
                1,
                Number(
                    quantite
                ) || 1
            ),


        kantiteStok:

            obtenirStock(
                produit
            ),


        kod:

            produit.kod

            ??

            produit.code

            ??

            "",


        stockMinimum:

            Number(
                produit.stockMinimum
                ??
                0
            )

    };

}


// ======================================================
// VIDER PANYE
// ======================================================

export function viderPanye() {

    panye.splice(
        0,
        panye.length
    );


    selectedProduct =
        null;


    const recherche =
        document.querySelector(
            "#rechercheProduit"
        );


    if (recherche) {

        recherche.value =
            "";

    }


    const liste =
        document.querySelector(
            ".liste-resultat"
        );


    if (liste) {

        liste.innerHTML =
            "";

        liste.classList.add(
            "d-none"
        );

    }


    // Nettoyer également le panier sauvegardé
    saveCart([]);


    meteNanPanye();

    meteStatistik();

}


// ======================================================
// RECHERCHE PRODUIT
// ======================================================

export function ajouterSurClik() {

    const input =
        document.querySelector(
            "#rechercheProduit"
        );


    const liste =
        document.querySelector(
            ".liste-resultat"
        );


    // ==================================================
    // VERIFIER INPUT
    // ==================================================

    if (!input) {

        console.warn(
            "❌ #rechercheProduit pa jwenn."
        );

        return;

    }


    // ==================================================
    // VERIFIER LISTE
    // ==================================================

    if (!liste) {

        console.warn(
            "❌ .liste-resultat pa jwenn."
        );

        return;

    }


    // ==================================================
    // EVITE DOUBLE LISTENER
    // ==================================================

    if (
        input.dataset.rechercheInitialisee
        ===
        "true"
    ) {

        return;

    }


    input.dataset.rechercheInitialisee =
        "true";


    console.log(
        "🔎 RECHERCHE PRODUIT INITIALISE"
    );


    // ==================================================
    // EVENT INPUT
    // ==================================================

    input.addEventListener(
        "input",
        function () {

            const recherche =
                input.value
                    .trim()
                    .toLowerCase();


            // ==========================================
            // PA GEN TÈKS
            // ==========================================

            if (!recherche) {

                liste.innerHTML =
                    "";

                liste.classList.add(
                    "d-none"
                );


                selectedProduct =
                    null;


                return;

            }


            // ==========================================
            // JWENN PRODUITS
            // ==========================================

            const products =
                getProducts();


            console.log(
                "🔎 RECHERCHE :",
                recherche
            );


            console.log(
                "📦 PRODUITS :",
                products
            );


            // ==========================================
            // VERIFYE STORAGE GEN DONE
            // ==========================================

            if (
                !Array.isArray(
                    products
                )
            ) {

                liste.innerHTML = `

                    <div
                        class="p-2 text-danger"
                    >
                        Aucun produit trouvé
                    </div>

                `;


                liste.classList.remove(
                    "d-none"
                );


                return;

            }


            // ==========================================
            // FILTER PRODUITS
            // ==========================================

            const results =
                products.filter(
                    produit => {

                        const nom =
                            String(

                                produit.deskripsyon

                                ??

                                produit.description

                                ??

                                produit.nom

                                ??

                                ""

                            )
                            .toLowerCase();


                        const code =
                            String(

                                produit.kod

                                ??

                                produit.code

                                ??

                                ""

                            )
                            .toLowerCase();


                        const id =
                            String(

                                produit.id

                                ??

                                ""

                            )
                            .toLowerCase();


                        return (

                            nom.includes(
                                recherche
                            )

                            ||

                            code.includes(
                                recherche
                            )

                            ||

                            id.includes(
                                recherche
                            )

                        );

                    }
                );


            // ==========================================
            // PA GEN RESULTA
            // ==========================================

            if (
                results.length === 0
            ) {

                liste.innerHTML = `

                    <div
                        class="p-2 text-danger"
                    >
                        Aucun produit trouvé
                    </div>

                `;


                liste.classList.remove(
                    "d-none"
                );


                return;

            }


            // ==========================================
            // AFFICHE RESULTA
            // ==========================================

            liste.innerHTML =
                "";


            liste.classList.remove(
                "d-none"
            );


            results.forEach(
                produit => {

                    const description =
                        produit.deskripsyon

                        ??

                        produit.description

                        ??

                        produit.nom

                        ??

                        "Sans nom";


                    const code =
                        produit.kod

                        ??

                        produit.code

                        ??

                        "";


                    const stock =
                        obtenirStock(
                            produit
                        );


                    const prixVente =
                        obtenirPrixVente(
                            produit
                        );


                    const div =
                        document.createElement(
                            "div"
                        );


                    div.className =
                        "p-2 border bg-white";


                    div.style.cursor =
                        "pointer";


                    div.innerHTML = `

                        <div
                            class="fw-bold"
                        >

                            ${description}

                        </div>


                        <small
                            class="text-muted"
                        >

                            Code:
                            ${code || "-"}

                            |

                            Stock:
                            ${stock}

                            |

                            Prix:
                            ${formatMoney(
                                prixVente
                            )}
                            HTG

                        </small>

                    `;


                    // ==================================
                    // CLICK PRODUIT
                    // ==================================

                    div.addEventListener(
                        "click",
                        function () {

                            setSelectedProduct(
                                produit
                            );


                            ajouteAuPanier(
                                produit
                            );


                            input.value =
                                "";


                            liste.innerHTML =
                                "";

                            liste.classList.add(
                                "d-none"
                            );


                            selectedProduct =
                                null;

                        }
                    );


                    liste.appendChild(
                        div
                    );

                }
            );

        }
    );

}


// ======================================================
// BOUTON AJOUTER
// ======================================================

let boutonAjouterActif =
    false;


// ======================================================
// INITIALISER BOUTON AJOUTER
// ======================================================

export function initialiserBoutonAjouter() {

    if (
        boutonAjouterActif
    ) {

        return;

    }


    boutonAjouterActif =
        true;


    document.addEventListener(
        "click",
        function (event) {

            const bouton =
                event.target.closest(
                    ".btn-ajouter"
                );


            if (!bouton) {

                return;

            }


            // ==========================================
            // VERIFYE PWODWI SELEKSYONE
            // ==========================================

            if (
                !selectedProduct
            ) {

                // alert(
                //     "Chwazi yon pwodwi anvan."
                // );

                return;

            }


            // ==========================================
            // AJOUTE NAN PANYE
            // ==========================================

            ajouteAuPanier(
                selectedProduct
            );


            // ==========================================
            // NETWAYE RECHERCHE
            // ==========================================

            const input =
                document.querySelector(
                    "#rechercheProduit"
                );


            if (input) {

                input.value =
                    "";

            }


            const liste =
                document.querySelector(
                    ".liste-resultat"
                );


            if (liste) {

                liste.innerHTML =
                    "";

                liste.classList.add(
                    "d-none"
                );

            }


            selectedProduct =
                null;

        }
    );

}


// ======================================================
// AJOUTER PRODUIT NAN PANYE
// ======================================================

export function ajouteAuPanier(
    produit
) {

    if (!produit) {

        return false;

    }


    // ==========================================
    // STOCK
    // ==========================================

    const stock =
        obtenirStock(
            produit
        );


    // ==========================================
    // STOCK FINI
    // ==========================================

    if (
        stock <= 0
    ) {

        // alert(
        //     "Stock fini pou pwodwi sa."
        // );

        return false;

    }


    // ==========================================
    // PRIX
    // ==========================================

    const prixAchat =
        obtenirPrixAchat(
            produit
        );


    const prixVente =
        obtenirPrixVente(
            produit
        );


    // ==========================================
    // CHACHE SI PWODWI DEJA NAN PANYE
    // ==========================================

    const index =
        panye.findIndex(
            p =>
                String(
                    p.id
                )
                ===
                String(
                    produit.id
                )
        );


    // ==========================================
    // PWODWI DEJA NAN PANYE
    // ==========================================

    if (
        index !== -1
    ) {

        const nouvelleQuantite =
            Number(
                panye[index].kantite
            )
            +
            1;


        if (
            nouvelleQuantite
            >
            stock
        ) {

            // alert(
            //     "Stock pa ase."
            // );

            return false;

        }


        panye[index].kantite =
            nouvelleQuantite;


        panye[index].kantiteStok =
            stock;


        // ======================================
        // CONSERVE PRIX YO
        //
        // Nou pa dwe ranplase pri snapshot
        // nan panier la san nesesite.
        // ======================================

        if (
            !Number.isFinite(
                Number(
                    panye[index].prixAchat
                )
            )
        ) {

            panye[index].prixAchat =
                prixAchat;

        }


        if (
            !Number.isFinite(
                Number(
                    panye[index].prixVente
                )
            )
        ) {

            panye[index].prixVente =
                prixVente;

        }


        panye[index].prixInite =
            Number(
                panye[index].prixVente
            );

    }


    // ==========================================
    // NOUVO PWODWI
    // ==========================================

    else {

        const article =
            normaliserArticlePanier(
                produit,
                1
            );


        panye.push(
            article
        );

    }


    // ==========================================
    // SAUVEGARDER PANYE
    // ==========================================

    saveCart(
        panye
    );
    mettreAJourNombreItemsPanier();


    meteNanPanye();

    meteStatistik();


    return true;

}


// ======================================================
// AFFICHER PANYE
// ======================================================

export function meteNanPanye() {

    const tableau =
        document.querySelector(
            ".js-panye-item"
        );


    if (!tableau) {

        return;

    }


    let itemHtml =
        "";


    panye.forEach(
        function (item) {

            const prix =
                Number(
                    item.prixVente
                    ??
                    item.prixInite
                    ??
                    0
                );


            const quantite =
                Number(
                    item.kantite
                    ||
                    0
                );


            const sousTotal =
                prix *
                quantite;


            itemHtml += `

                <tr
                    class="align-middle cart-row"
                    data-id="${item.id}"
                >

                    <th scope="row">

                        ${item.deskripsyon}

                    </th>


                    <td>

                        <div
                            class="
                                d-flex
                                align-items-center
                                gap-1
                            "
                        >

                            <button
                                type="button"
                                class="
                                    btn
                                    btn-sm
                                    btn-primary
                                    js-minus
                                "
                                data-id="${item.id}"
                            >
                                -
                            </button>


                            <input
                                class="
                                    form-control
                                    form-control-sm
                                    text-center
                                "
                                value="${quantite}"
                                style="width:40px;"
                                readonly
                            >


                            <button
                                type="button"
                                class="
                                    btn
                                    btn-sm
                                    btn-primary
                                    js-plus
                                "
                                data-id="${item.id}"
                            >
                                +
                            </button>

                        </div>

                    </td>


                    <td>

                        ${formatMoney(prix)}
                        HTG

                    </td>


                    <td>

                        ${formatMoney(sousTotal)}
                        HTG

                    </td>


                    <td>

                        ${item.kod || "-"}

                    </td>


                    <td>

                        <div
                            class="
                                d-flex
                                justify-content-between
                                align-items-center
                            "
                        >

                            <span>

                                ${item.kantiteStok}

                            </span>


                            <button
                                type="button"
                                class="
                                    btn
                                    btn-sm
                                    btn-danger
                                    js-delete
                                "
                                data-id="${item.id}"
                            >

                                🗑

                            </button>

                        </div>

                    </td>

                </tr>

            `;

        }
    );


    tableau.innerHTML =
        itemHtml;


    initialiserBoutonsPanye();

}


// ======================================================
// BOUTONS PANYE
// ======================================================

let boutonsPanyeActifs =
    false;


// ======================================================
// INITIALISER BOUTONS PANYE
// ======================================================

function initialiserBoutonsPanye() {

    if (
        boutonsPanyeActifs
    ) {

        return;

    }


    boutonsPanyeActifs =
        true;


    document.addEventListener(
        "click",
        function (event) {

            const bouton =
                event.target.closest(
                    "button[data-id]"
                );


            if (!bouton) {

                return;

            }


            const id =
                bouton.dataset.id;


            // ==========================================
            // PLUS
            // ==========================================

            if (
                bouton.classList.contains(
                    "js-plus"
                )
            ) {

                augmenterQuantite(
                    id
                );

            }


            // ==========================================
            // MOINS
            // ==========================================

            else if (
                bouton.classList.contains(
                    "js-minus"
                )
            ) {

                diminuerQuantite(
                    id
                );

            }


            // ==========================================
            // SUPPRIMER
            // ==========================================

            else if (
                bouton.classList.contains(
                    "js-delete"
                )
            ) {

                supprimerDuPanier(
                    id
                );

            }

        }
    );

}


// ======================================================
// AUGMENTER QUANTITE
// ======================================================

function augmenterQuantite(
    id
) {

    const index =
        panye.findIndex(
            p =>
                String(
                    p.id
                )
                ===
                String(
                    id
                )
        );


    if (
        index === -1
    ) {

        return;

    }


    const products =
        getProducts();


    const produit =
        products.find(
            product =>
                String(
                    product.id
                )
                ===
                String(
                    id
                )
        );


    if (!produit) {

        return;

    }


    const stock =
        obtenirStock(
            produit
        );


    if (
        panye[index].kantite
        >=
        stock
    ) {

        // alert(
        //     "Stock pa ase."
        // );

        return;

    }


    panye[index].kantite++;


    panye[index].kantiteStok =
        stock;


    // ==========================================
    // GARDE PRIX ACHAT / VENTE
    // ==========================================

    if (
        panye[index].prixAchat
        ===
        undefined
    ) {

        panye[index].prixAchat =
            obtenirPrixAchat(
                produit
            );

    }


    if (
        panye[index].prixVente
        ===
        undefined
    ) {

        panye[index].prixVente =
            obtenirPrixVente(
                produit
            );

    }


    panye[index].prixInite =
        Number(
            panye[index].prixVente
        );


    saveCart(
        panye
    );
    mettreAJourNombreItemsPanier();


    meteNanPanye();

    meteStatistik();

}


// ======================================================
// DIMINYE QUANTITE
// ======================================================

function diminuerQuantite(
    id
) {

    const index =
        panye.findIndex(
            p =>
                String(
                    p.id
                )
                ===
                String(
                    id
                )
        );


    if (
        index === -1
    ) {

        return;

    }


    panye[index].kantite--;


    if (
        panye[index].kantite
        <=
        0
    ) {

        panye.splice(
            index,
            1
        );

    }


    saveCart(
        panye
    );
    mettreAJourNombreItemsPanier();


    meteNanPanye();

    meteStatistik();

}


// ======================================================
// SUPPRIMER PRODUIT NAN PANYE
// ======================================================

function supprimerDuPanier(
    id
) {

    const index =
        panye.findIndex(
            p =>
                String(
                    p.id
                )
                ===
                String(
                    id
                )
        );


    if (
        index === -1
    ) {

        return;

    }


    panye.splice(
        index,
        1
    );


    saveCart(
        panye
    );
    mettreAJourNombreItemsPanier();


    meteNanPanye();

    meteStatistik();

}


// ======================================================
// DIMINUER STOCK
// ======================================================

export function diminuerStock(
    productId,
    quantiteVendue
) {

    const products =
        getProducts();


    const produit =
        products.find(
            product =>
                String(
                    product.id
                )
                ===
                String(
                    productId
                )
        );


    if (!produit) {

        return false;

    }


    const stockAvant =
        obtenirStock(
            produit
        );


    const quantite =
        Number(
            quantiteVendue
            ??
            0
        );


    if (
        !Number.isFinite(
            quantite
        )
        ||
        quantite <= 0
    ) {

        return false;

    }


    const nouveauStock =
        stockAvant
        -
        quantite;


    if (
        nouveauStock < 0
    ) {

        return false;

    }


    const success =
        updateProduct(
            productId,
            {

                kantiteStok:
                    nouveauStock

            }
        );


    if (!success) {

        return false;

    }


    enregistrerSortieStock({

        productId:

            productId,


        quantity:

            quantite,


        stockAvant:

            stockAvant,


        stockApres:

            nouveauStock,


        motif:

            "Vente"

    });


    addSyncAction(

        "REMOVE_STOCK",

        {

            productId,

            quantity:
                quantite

        }

    );


    return true;

}


// ======================================================
// CALCUL COUT TOTAL PANIER
// ======================================================

export function calculerCoutPanier() {

    return panye.reduce(

        (
            total,
            item
        ) => {

            const prixAchat =
                Number(
                    item.prixAchat
                    ??
                    0
                );


            const quantite =
                Number(
                    item.kantite
                    ??
                    0
                );


            return total
                +
                (
                    prixAchat
                    *
                    quantite
                );

        },

        0

    );

}


// ======================================================
// CALCUL BENEFICE BRUT PANIER
//
// Attention:
// Cette valeur est avant l'impact du rabais/taxe.
// Le Dashboard pourra utiliser les transactions
// finales pour déterminer le bénéfice réel.
// ======================================================

export function calculerBeneficePanier() {

    return panye.reduce(

        (
            total,
            item
        ) => {

            const prixAchat =
                Number(
                    item.prixAchat
                    ??
                    0
                );


            const prixVente =
                Number(
                    item.prixVente
                    ??
                    item.prixInite
                    ??
                    0
                );


            const quantite =
                Number(
                    item.kantite
                    ??
                    0
                );


            const benefice =
                (
                    prixVente
                    -
                    prixAchat
                )
                *
                quantite;


            return total
                +
                benefice;

        },

        0

    );

}


// ======================================================
// STATISTIQUES
// ======================================================

export function meteStatistik() {


    // ==============================================
    // SOUS TOTAL
    // ==============================================

    const sousTotal =
        calculSousTotal(
            panye
        );


    // ==============================================
    // RABAIS
    // ==============================================

    const typeRabe =
        getTypeRabe();

    let valeRabe = 0;

    // Déclaré ici : il est renvoyé à la fin de la fonction.
    let tauxRabe = 0;

    if (
        typeRabe === "CLIENT_SPECIAL"
    ) {

        valeRabe =
            Math.min(
                getMontantRabe(),
                Math.max(0, sousTotal)
            );

    } else {

        tauxRabe =
            getTauxRabe();

        valeRabe =
            rabeSurTotal(
                sousTotal,
                tauxRabe
            );

    }

    // Arrondi au centime, comme dans la base locale.
    valeRabe =
        Math.round(valeRabe * 100) / 100;


    // ==============================================
    // TAXE
    // Règle validée : la taxe se calcule APRÈS la remise,
    // en centimes entiers (même calcul que la base locale).
    // ==============================================

    const tauxTaks =
        getTauxTaks();

    const baseTaksCentimes =
        Math.max(
            Math.round(sousTotal * 100) - Math.round(valeRabe * 100),
            0
        );

    const tauxTaksBp =
        Math.round(tauxTaks * 100);

    const valeTaks =
        Math.floor(
            (2 * baseTaksCentimes * tauxTaksBp + 10000) / 20000
        ) / 100;


    // ==============================================
    // GRAND TOTAL
    // ==============================================

    const valeGrandTotal =
        grandTotal(
            sousTotal,
            valeTaks,
            valeRabe
        );


    // ==============================================
    // COUT ACHAT
    // ==============================================

    const coutTotal =
        calculerCoutPanier();


    // ==============================================
    // BENEFICE BRUT
    // ==============================================

    const benefice =
        calculerBeneficePanier();


    // ==============================================
    // ELEMENTS HTML
    // ==============================================

    const totalElement =
        document.querySelector(
            ".js-total"
        );


    const taksElement =
        document.querySelector(
            ".js-taks"
        );


    const remizElement =
        document.querySelector(
            ".js-remiz"
        );


    const rabeElement =
        document.querySelector(
            ".js-rabe"
        );


    const sousTotalElement =
        document.querySelector(
            ".js-sous-total"
        );


    const grandTotalElement =
        document.querySelector(
            ".js-grand-total"
        );


    const tauxTaksElement =
        document.querySelector(
            ".js-taux-taks"
        );


    // ==============================================
    // AFFICHER SOUS TOTAL
    // ==============================================

    if (totalElement) {

        totalElement.innerHTML =
            `${formatMoney(
                sousTotal
            )} HTG`;

    }


    // ==============================================
    // AFFICHER TAXE
    // ==============================================

    if (taksElement) {

        taksElement.innerHTML =
            `${formatMoney(
                valeTaks
            )} HTG`;

    }


    // ==============================================
    // AFFICHER TAUX TAXE
    // ==============================================

    if (tauxTaksElement) {

        tauxTaksElement.innerHTML =
            `${tauxTaks}%`;

    }


    // ==============================================
    // REMISE
    // ==============================================

    if (remizElement) {

        remizElement.innerHTML =
            `0 HTG`;

    }


    // ==============================================
    // AFFICHER RABAIS
    // ==============================================

    if (rabeElement) {

        rabeElement.innerHTML =
            `${formatMoney(
                valeRabe
            )} HTG`;

    }


    // ==============================================
    // SOUS TOTAL
    // ==============================================

    if (sousTotalElement) {

        sousTotalElement.innerHTML =
            `${formatMoney(
                sousTotal
            )} HTG`;

    }


    // ==============================================
    // GRAND TOTAL
    // ==============================================

    if (grandTotalElement) {

        grandTotalElement.innerHTML =
            `${formatMoney(
                valeGrandTotal
            )} HTG`;

    }


    // ==============================================
    // RETOURNER LES STATISTIQUES
    // ==============================================

    return {

        sousTotal,

        tauxTaks,

        taks:
            valeTaks,

        tauxRabe,

        remiz:
            0,

        rabe:
            valeRabe,

        grandTotal:
            valeGrandTotal,

        coutTotal,

        benefice,

        typeRabe,

        montantRabe: getMontantRabe(),

    };

}


// ======================================================
// PREPARER PANIER POUR TRANSACTION
//
// Cette fonction crée un SNAPSHOT des prix.
//
// prixAchat et prixVente ne doivent pas dépendre
// du produit actuel après la vente.
// ======================================================

export function preparerPanierPourTransaction(
    panier = panye
) {

    return panier.map(
        item => {

            const prixAchat =
                Number(
                    item.prixAchat
                    ??
                    0
                );


            const prixVente =
                Number(
                    item.prixVente
                    ??
                    item.prixInite
                    ??
                    0
                );


            const quantite =
                Number(
                    item.kantite
                    ??
                    0
                );


            const sousTotal =
                prixVente *
                quantite;


            const coutTotal =
                prixAchat *
                quantite;


            const benefice =
                sousTotal
                -
                coutTotal;


            return {

                ...item,

                produitId:
                    item.produitId
                    ??
                    item.id,


                prixAchat:

                    Number.isFinite(
                        prixAchat
                    )
                        ? prixAchat
                        : 0,


                prixVente:

                    Number.isFinite(
                        prixVente
                    )
                        ? prixVente
                        : 0,


                prixInite:

                    Number.isFinite(
                        prixVente
                    )
                        ? prixVente
                        : 0,


                quantite:
                    quantite,


                // Compatibilité
                kantite:
                    quantite,


                sousTotal:
                    sousTotal,


                coutTotal:
                    coutTotal,


                benefice:
                    benefice

            };

        }
    );

}


// ======================================================
// ENREGISTRER VENTE
//
// Cette fonction prépare le snapshot avant
// de l'envoyer vers la synchronisation.
//
// Attention:
// La création définitive de la transaction doit
// rester compatible avec Vann.js / Storage.js.
// ======================================================

export function enregistrerVente(
    panier,
    total
) {

    const panierSnapshot =
        preparerPanierPourTransaction(
            panier
        );


    const coutTotal =
        panierSnapshot.reduce(

            (
                somme,
                item
            ) =>
                somme
                +
                Number(
                    item.coutTotal
                    ||
                    0
                ),

            0

        );


    const benefice =
        panierSnapshot.reduce(

            (
                somme,
                item
            ) =>
                somme
                +
                Number(
                    item.benefice
                    ||
                    0
                ),

            0

        );


    const vente = {

        id:

            (
                typeof crypto !== "undefined"
                &&
                crypto.randomUUID
            )

                ?

                crypto.randomUUID()

                :

                `VENTE-${Date.now()}`,


        date:

            new Date()
                .toISOString(),


        items:

            panierSnapshot,


        total:

            Number(
                total
            )
            || 0,


        coutTotal:

            coutTotal,


        benefice:

            benefice

    };


    // ==========================================
    // SAUVEGARDER PANIER
    // ==========================================

    saveCart(
        panierSnapshot
    );


    // ==========================================
    // SYNCHRONISATION
    // ==========================================

    addSyncAction(

        "CREATE_SALE",

        vente

    );


    return vente;

}


// ======================================================
// VIDER PANIER — ALIAS
// ======================================================

export function viderPanier() {

    viderPanye();

}

