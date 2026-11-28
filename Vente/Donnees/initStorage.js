import {
    getProducts,
    saveProducts
} from "./Storage.js";

import {
    equipmentsInitial
} from "./equipments.js";


export function initialiserStorage() {

    const products =
        getProducts();


    // LocalStorage deja genyen done

    if (products.length > 0) {

        console.log(
            "Produits déjà présents dans localStorage"
        );

        return;

    }


    // Première installation

    saveProducts(
        equipmentsInitial
    );


    console.log(
        "Produits initiaux enregistrés"
    );

}