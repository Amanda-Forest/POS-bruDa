// ==========================================
// utils/calcul.js
// ==========================================


// ==========================================
// CALCUL SOUS TOTAL
// ==========================================

export function calculSousTotal(panye) {

    if (!Array.isArray(panye)) {
        return 0;
    }

    return panye.reduce(
        (total, item) => {

            const prix =
                Number(
                    item.prixInite
                    ??
                    item.prixUnitaire
                    ??
                    item.prix
                    ??
                    0
                );

            const quantite =
                Number(
                    item.kantite
                    ??
                    item.quantite
                    ??
                    0
                );

            return total + (prix * quantite);

        },
        0
    );
}


// ==========================================
// CALCUL TAKS
// taux = pousantaj
//
// taks(1000, 0)  = 0
// taks(1000, 10) = 100
// ==========================================

export function taks(
    sousTotal,
    taux = 0
) {

    const total =
        Number(sousTotal) || 0;

    const tauxValide =
        Number(taux) || 0;

    return total * tauxValide / 100;
}


// ==========================================
// GRAND TOTAL
//
// Total = Sous Total + Taks - Rabe
// ==========================================

export function grandTotal(
    sousTotal,
    valeurTaks = 0,
    rabe = 0
) {

    return (
        Number(sousTotal) || 0
    )
    +
    (
        Number(valeurTaks) || 0
    )
    -
    (
        Number(rabe) || 0
    );
}


// ==========================================
// REMISE / MONNAIE
// ==========================================

export function remiz(
    montanKash,
    grandTotal
) {

    return (
        Number(montanKash) || 0
    )
    -
    (
        Number(grandTotal) || 0
    );
}


// ==========================================
// RABE SOU TOTAL
//
// valePousantaj = 5
// signifie 5%
// ==========================================

export function rabeSurTotal(
    total,
    valePousantaj = 0
) {

    const montant =
        Number(total) || 0;

    const pourcentage =
        Number(valePousantaj) || 0;

    return montant * pourcentage / 100;
}


// ==========================================
// MONTAN
// ==========================================

export function montan(
    prixInite,
    kantite
) {

    return (
        Number(prixInite) || 0
    )
    *
    (
        Number(kantite) || 0
    );
}


// ==========================================
// FORMAT MONEY
// ==========================================

export function formatMoney(
    nombre
) {

    return Number(
        nombre
    ).toLocaleString(
        "en-US",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );
}