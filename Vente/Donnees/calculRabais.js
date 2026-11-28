// ======================================================
// CALCUL RABAIS SELON TYPE CLIENT
// ======================================================

export function getTauxRabais(typeClient) {

    const barem = {

        normal: 0,

        detayyan: 5,

        gwoSiss: 10

    };


    const type =
        String(typeClient || "")
            .trim()
            .toLowerCase();


    return barem[type] ?? 0;
}


// ======================================================
// CALCUL MONTAN RABAIS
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


    const rabais =
        montantTotal *
        taux /
        100;


    return {

        taux,

        montant:
            rabais,

        totalApresRabais:
            montantTotal - rabais

    };

}