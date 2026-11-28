import {
    getConfiguration
} from "../Storage.js";


// ======================================================
// OBTENIR TAUX RABAIS
// ======================================================

export function getTauxRabais(
    typeClient
) {

    const configuration =
        getConfiguration();


    const type =
        String(
            typeClient || "normal"
        )
        .trim()
        .toLowerCase();


    return Number(
        configuration.rabais?.[type] || 0
    );

}


// ======================================================
// CALCULER RABAIS
// ======================================================

export function calculerRabais(
    montant,
    typeClient
) {

    const montantTotal =
        Number(montant) || 0;


    const taux =
        getTauxRabais(
            typeClient
        );


    const montantRabais =
        montantTotal *
        taux /
        100;


    const totalApresRabais =
        montantTotal -
        montantRabais;


    return {

        taux,

        montant:
            montantRabais,

        totalApresRabais

    };

}