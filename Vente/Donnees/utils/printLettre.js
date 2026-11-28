
// printLettre.js
// IMPRESSION FORMAT LETTER (8.5 x 11 pouces)
// DEVIS + REÇU DE PAIEMENT
// Fichier indépendant : n'affecte pas la structure du POS
// ======================================================

// ------------------------------------------------------
// CONFIGURATION ENTREPRISE
// ------------------------------------------------------
const ENTREPRISE = {
    nom: "SOFTINFO",
    slogan: "Votre solution en nouvelles technologies",
    adresse: "4, angle rues Oreste Zamor et Charlemagne Péralte",
    telephone: "40 49 6566 / 3705 6467",
    email: "softinfohaiti@gmail.com",
    logo: "",
    devise: "HTG"
};


// ======================================================
// OUTILS
// ======================================================

function escapeHtml(valeur) {
    if (valeur === null || valeur === undefined) return "";

    return String(valeur)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


function nombre(valeur) {
    const n = Number(valeur ?? 0);
    return Number.isFinite(n) ? n : 0;
}


function formatMontant(valeur) {
    return nombre(valeur).toLocaleString("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


function formatDate(valeur) {
    if (!valeur) {
        return new Date().toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    const date = new Date(valeur);

    if (Number.isNaN(date.getTime())) {
        return String(valeur);
    }

    return date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}


function ouvrirFenetreImpression(titre, contenu) {
    const fenetre = window.open(
        "",
        "_blank",
        "width=900,height=900"
    );

    if (!fenetre) {
        // alert("Navigatè a bloke fenèt enprime a.");
        return null;
    }

    fenetre.document.open();

    fenetre.document.write(`
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">

            <title>${escapeHtml(titre)}</title>

            <style>

                /* ==========================================
                   FORMAT LETTER
                   8.5 x 11 pouces
                ========================================== */

                @page {
                    size: letter portrait;
                    margin: 0.35in;
                }


                * {
                    box-sizing: border-box;
                }


                html,
                body {
                    margin: 0;
                    padding: 0;
                    width: 8.5in;
                    min-height: 11in;
                    font-family: Arial, Helvetica, sans-serif;
                    color: #111;
                    background: #fff;
                }


                body {
                    padding: 0.18in;
                }


                .document {
                    width: 100%;
                    min-height: 10.2in;
                }


                /* ==========================================
                   ENTETE
                ========================================== */

                .top-header {
                    display: grid;
                    grid-template-columns: 55% 45%;
                    border-bottom: 2px solid #222;
                    margin-bottom: 12px;
                }


                .company-box {
                    padding: 5px 15px 10px 0;
                }


                .company-logo {
                    max-width: 270px;
                    max-height: 90px;
                    object-fit: contain;
                    display: block;
                    margin-bottom: 8px;
                }


                .company-name {
                    font-size: 28px;
                    font-weight: 800;
                    letter-spacing: 1px;
                }


                .company-slogan {
                    font-size: 12px;
                    font-style: italic;
                    color: #555;
                    margin-bottom: 12px;
                }


                .company-info {
                    font-size: 14px;
                    line-height: 1.7;
                }


                .title-box {
                    border: 1px solid #555;
                    margin-bottom: 12px;
                }


                .document-title {
                    text-align: center;
                    font-size: 27px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    padding: 8px;
                    border-bottom: 1px solid #555;
                }


                .info-table {
                    width: 100%;
                    border-collapse: collapse;
                }


                .info-table td {
                    border-bottom: 1px solid #777;
                    padding: 6px 9px;
                    font-size: 14px;
                }


                .info-table tr:last-child td {
                    border-bottom: none;
                }


                .info-label {
                    width: 42%;
                    background: #d9e3ef;
                    text-align: right;
                    font-weight: bold;
                }


                .info-value {
                    width: 58%;
                    font-weight: 600;
                }


                /* ==========================================
                   TABLE PRODUITS
                ========================================== */

                .products-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 14px;
                }


                .products-table th,
                .products-table td {
                    border: 1px solid #555;
                    padding: 8px;
                    font-size: 14px;
                }


                .products-table th {
                    background: #d9e3ef;
                    font-size: 15px;
                    letter-spacing: .5px;
                    text-align: center;
                }


                .products-table .qte {
                    width: 10%;
                    text-align: center;
                }


                .products-table .description {
                    width: 47%;
                }


                .products-table .prix {
                    width: 21%;
                    text-align: right;
                }


                .products-table .montant {
                    width: 22%;
                    text-align: right;
                    font-weight: bold;
                    background: #e6eef7;
                }


                .produit-ligne {
                    height: 46px;
                }


                /* ==========================================
                   RESUME / TOTAUX
                ========================================== */

                .resume-section {
                    display: grid;
                    grid-template-columns: 40% 60%;
                    margin-top: 14px;
                    border: 1px solid #555;
                }


                .paiement-mode {
                    border-right: 1px solid #555;
                }


                .paiement-title {
                    text-align: center;
                    background: #cfd9e6;
                    font-weight: 800;
                    font-size: 16px;
                    letter-spacing: 1px;
                    padding: 8px;
                    border-bottom: 1px solid #555;
                }


                .paiement-item {
                    display: flex;
                    min-height: 34px;
                    align-items: center;
                    padding: 5px 14px;
                    border-bottom: 1px solid #aaa;
                    font-size: 15px;
                    font-weight: bold;
                }


                .paiement-item:last-child {
                    border-bottom: none;
                }


                .check {
                    display: inline-block;
                    width: 15px;
                    height: 15px;
                    border: 1px solid #222;
                    margin-right: 10px;
                    text-align: center;
                    line-height: 13px;
                    font-size: 12px;
                }


                .totaux-zone {
                    display: grid;
                    grid-template-columns: 1fr 1fr 1fr;
                }


                .total-box {
                    min-height: 72px;
                    border-right: 1px solid #555;
                    border-bottom: 1px solid #555;
                }


                .total-box:nth-child(3n) {
                    border-right: none;
                }


                .total-box:nth-last-child(-n+3) {
                    border-bottom: none;
                }


                .total-label {
                    text-align: center;
                    font-weight: 800;
                    padding: 7px 4px;
                    border-bottom: 1px solid #aaa;
                    background: #f2f2f2;
                    font-size: 14px;
                }


                .total-value {
                    padding: 10px;
                    text-align: right;
                    font-size: 17px;
                    font-weight: bold;
                }


                .total-grand .total-label {
                    background: #fff200;
                }


                .total-grand .total-value {
                    background: #fffde0;
                }


                .total-balance .total-label {
                    background: #0a9b48;
                    color: white;
                    font-size: 18px;
                }


                .total-balance .total-value {
                    background: #e7f6ec;
                }


                /* ==========================================
                   MONTANT A PAYER
                ========================================== */

                .montant-payer {
                    margin-top: 14px;
                    border: 1px solid #555;
                }


                .montant-payer-title {
                    text-align: center;
                    padding: 9px;
                    background: #159ac3;
                    color: #111;
                    font-size: 18px;
                    font-weight: 800;
                    letter-spacing: 1px;
                }


                .montant-payer-value {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 11px 15px;
                    font-size: 21px;
                    font-weight: bold;
                }


                /* ==========================================
                   FOOTER
                ========================================== */

                .footer-note {
                    margin-top: 18px;
                    text-align: center;
                    font-size: 13px;
                    font-style: italic;
                    padding-top: 10px;
                    border-top: 1px solid #aaa;
                }


                .signature {
                    margin-top: 42px;
                    display: flex;
                    justify-content: flex-end;
                }


                .signature-box {
                    width: 230px;
                    text-align: center;
                    font-size: 12px;
                }


                .signature-line {
                    border-top: 1px solid #222;
                    margin-bottom: 6px;
                }


                /* ==========================================
                   RECU
                ========================================== */

                .recu-header {
                    text-align: center;
                    border-bottom: 2px solid #222;
                    padding-bottom: 10px;
                    margin-bottom: 14px;
                }


                .recu-title {
                    font-size: 25px;
                    font-weight: 800;
                    letter-spacing: 1px;
                    margin: 8px 0;
                }


                .recu-info {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 8px;
                    margin-bottom: 15px;
                }


                .recu-card {
                    border: 1px solid #777;
                    padding: 8px;
                    font-size: 13px;
                }


                .recu-card strong {
                    display: block;
                    margin-bottom: 4px;
                }


                .success-box {
                    border: 2px solid #159447;
                    padding: 13px;
                    margin-top: 15px;
                    text-align: center;
                    font-weight: bold;
                    font-size: 16px;
                }


                @media print {

                    html,
                    body {
                        width: auto;
                        min-height: auto;
                    }


                    body {
                        padding: 0;
                    }


                    .document {
                        min-height: auto;
                    }

                }

            </style>

        </head>

        <body>

            ${contenu}

        </body>
        </html>
    `);

    fenetre.document.close();

    return fenetre;
}


function lancerImpression(fenetre) {
    if (!fenetre) return;

    fenetre.focus();

    setTimeout(() => {
        fenetre.print();
    }, 500);
}


// ======================================================
// NORMALISER PRODUITS
// Compatible avec:
// deskripsyon / nom / designation
// kantite / quantite
// prixInite / prix / prixUnitaire
// ======================================================

function normaliserProduits(produits = []) {
    if (!Array.isArray(produits)) return [];

    return produits.map((item) => {

        const quantite = nombre(
            item.kantite ??
            item.quantite ??
            item.qte ??
            0
        );

        const prix = nombre(
            item.prixInite ??
            item.prixUnitaire ??
            item.prix ??
            item.prixVente ??
            0
        );

        return {
            description:
                item.deskripsyon ??
                item.description ??
                item.nom ??
                item.designation ??
                "Produit",

            quantite,
            prix,
            montant: quantite * prix
        };
    });
}


// ======================================================
// CALCULER TOTAUX
// ======================================================

function calculerTotaux(produits, options = {}) {

    const sousTotalCalcule = produits.reduce(
        (total, item) => total + nombre(item.montant),
        0
    );

    const sousTotal = nombre(
        options.sousTotal ??
        options.subtotal ??
        sousTotalCalcule
    );

    const taxe = nombre(
        options.taxe ??
        options.taks ??
        options.tax ??
        0
    );

    const rabe = nombre(
        options.rabe ??
        options.remise ??
        options.discount ??
        0
    );

    const grandTotal = nombre(
        options.grandTotal ??
        options.total ??
        options.totalGeneral ??
        (sousTotal + taxe - rabe)
    );

    return {
        sousTotal,
        taxe,
        rabe,
        grandTotal
    };
}


// ======================================================
// GENERER LIGNES PRODUITS
// ======================================================

function genererLignesProduits(produits) {

    if (!produits.length) {
        return `
            <tr class="produit-ligne">
                <td colspan="4" style="text-align:center;">
                    Aucun produit
                </td>
            </tr>
        `;
    }

    return produits.map((item) => `
        <tr class="produit-ligne">

            <td class="qte">
                ${escapeHtml(item.quantite)}
            </td>

            <td class="description">
                ${escapeHtml(item.description)}
            </td>

            <td class="prix">
                ${ENTREPRISE.devise}
                ${formatMontant(item.prix)}
            </td>

            <td class="montant">
                ${ENTREPRISE.devise}
                ${formatMontant(item.montant)}
            </td>

        </tr>
    `).join("");
}


// ======================================================
// GENERER ENTETE ENTREPRISE
// ======================================================

function genererEntreprise() {

    const logo = ENTREPRISE.logo
        ? `
            <img
                src="${escapeHtml(ENTREPRISE.logo)}"
                class="company-logo"
                alt="Logo"
            >
        `
        : `
            <div class="company-name">
                ${escapeHtml(ENTREPRISE.nom)}
            </div>

            <div class="company-slogan">
                ${escapeHtml(ENTREPRISE.slogan)}
            </div>
        `;

    return `
        <div class="company-box">

            ${logo}

            ${ENTREPRISE.logo ? `
                <div class="company-name">
                    ${escapeHtml(ENTREPRISE.nom)}
                </div>

                <div class="company-slogan">
                    ${escapeHtml(ENTREPRISE.slogan)}
                </div>
            ` : ""}

            <div class="company-info">

                ${escapeHtml(ENTREPRISE.adresse)}
                <br>

                <strong>Tel:</strong>
                ${escapeHtml(ENTREPRISE.telephone)}
                <br>

                <strong>email:</strong>
                ${escapeHtml(ENTREPRISE.email)}

            </div>

        </div>
    `;
}


// ======================================================
// IMPRIMER DEVIS FORMAT LETTER
//
// Utilisation:
//
// import { imprimerDevisLetter } from "../utils/printLettre.js";
//
// imprimerDevisLetter({
//     numero: "SOFT0012345",
//     date: new Date(),
//     client: { nom: "Jean", adresse: "Delmas" },
//     produits: panye,
//     sousTotal: 2345,
//     taxe: 234.50,
//     rabe: 0,
//     grandTotal: 2579.50,
//     paiement: "CASH"
// });
// ======================================================

export function imprimerDevisLetter(data = {}) {

    const produits = normaliserProduits(
        data.produits ??
        data.panier ??
        data.items ??
        []
    );

    const totaux = calculerTotaux(produits, data);

    const client = data.client ?? {};

    const numero =
        data.numero ??
        data.numeroDevis ??
        data.id ??
        `DEV-${Date.now()}`;

    const date = formatDate(
        data.date ??
        data.createdAt ??
        new Date()
    );

    const nomClient =
        client.nom ??
        data.nomClient ??
        "Client";

    const adresseClient =
        client.adresse ??
        data.adresseClient ??
        "";

    const telephoneClient =
        client.telephone ??
        data.telephoneClient ??
        "";

    const paiement =
        data.paiement ??
        data.modePaiement ??
        "CASH";

    const montantPaye = nombre(
        data.montantPaye ??
        data.montantRecu ??
        0
    );

    const balance = nombre(
        data.balance ??
        data.solde ??
        Math.max(0, totaux.grandTotal - montantPaye)
    );

    const contenu = `

        <div class="document">

            <div class="top-header">

                ${genererEntreprise()}

                <div class="title-box">

                    <div class="document-title">
                        DEVIS
                    </div>

                    <table class="info-table">

                        <tr>
                            <td class="info-label">
                                # DEVIS
                            </td>

                            <td class="info-value">
                                ${escapeHtml(numero)}
                            </td>
                        </tr>

                        <tr>
                            <td class="info-label">
                                Date
                            </td>

                            <td class="info-value">
                                ${escapeHtml(date)}
                            </td>
                        </tr>

                        <tr>
                            <td class="info-label">
                                Nom Client
                            </td>

                            <td class="info-value">
                                ${escapeHtml(nomClient)}
                            </td>
                        </tr>

                        <tr>
                            <td class="info-label">
                                Adresse
                            </td>

                            <td class="info-value">
                                ${escapeHtml(adresseClient)}
                            </td>
                        </tr>

                        <tr>
                            <td class="info-label">
                                Client
                            </td>

                            <td class="info-value">
                                ${escapeHtml(telephoneClient)}
                            </td>
                        </tr>

                    </table>

                </div>

            </div>


            <table class="products-table">

                <thead>

                    <tr>
                        <th>QTE</th>
                        <th>DESCRIPTION</th>
                        <th>PRIX UNITAIRE</th>
                        <th>MONTANT</th>
                    </tr>

                </thead>

                <tbody>

                    ${genererLignesProduits(produits)}

                </tbody>

            </table>


            <div class="resume-section">

                <div class="paiement-mode">

                    <div class="paiement-title">
                        MODE DE PAIEMENT
                    </div>

                    <div class="paiement-item">
                        <span class="check">
                            ${paiement.toUpperCase().includes("CASH") || paiement.toUpperCase().includes("ESPECES") ? "✓" : ""}
                        </span>
                        CASH
                    </div>

                    <div class="paiement-item">
                        <span class="check">
                            ${paiement.toUpperCase().includes("CHK") || paiement.toUpperCase().includes("CHEQUE") ? "✓" : ""}
                        </span>
                        CHK
                    </div>

                    <div class="paiement-item">
                        <span class="check">
                            ${paiement.toUpperCase().includes("BANQUE") ? "✓" : ""}
                        </span>
                        Banque
                    </div>

                </div>


                <div class="totaux-zone">

                    <div class="total-box">
                        <div class="total-label">SOUS TOTAL</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(totaux.sousTotal)}
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">TAXE</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(totaux.taxe)}
                        </div>
                    </div>

                    <div class="total-box total-grand">
                        <div class="total-label">GRAND TOTAL</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(totaux.grandTotal)}
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">RABAIS</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(totaux.rabe)}
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">Versement 1</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} -
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">Versement 2</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} -
                        </div>
                    </div>

                    <div class="total-box total-balance" style="grid-column: 3;">
                        <div class="total-label">Balance</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(balance)}
                        </div>
                    </div>

                </div>

            </div>


            <div class="montant-payer">

                <div class="montant-payer-title">
                    MONTANT A PAYER
                </div>

                <div class="montant-payer-value">

                    <span>
                        ${ENTREPRISE.devise}
                    </span>

                    <span>
                        ${formatMontant(totaux.grandTotal)}
                    </span>

                </div>

            </div>


            <div class="footer-note">
                Montant en Gourde
                <br><br>
                MERCI DE FAIRE CONFIANCE A NOTRE COMPAGNIE
            </div>


            <div class="signature">

                <div class="signature-box">

                    <div class="signature-line"></div>

                    SIGNATURE AUTORISEE

                </div>

            </div>

        </div>
    `;

    const fenetre = ouvrirFenetreImpression(
        `DEVIS ${numero}`,
        contenu
    );

    lancerImpression(fenetre);
}


// ======================================================
// IMPRIMER RECU DE PAIEMENT FORMAT LETTER
//
// Cette fonction accepte directement une transaction POS.
//
// Utilisation:
//
// import { imprimerRecuPaiementLetter } from "../utils/printLettre.js";
//
// imprimerRecuPaiementLetter(transaction);
// ======================================================

export function imprimerRecuPaiementLetter(transaction = {}) {

    const produits = normaliserProduits(
        transaction.produits ??
        transaction.panier ??
        transaction.items ??
        transaction.articles ??
        []
    );

    const totaux = calculerTotaux(produits, transaction);

    const client = transaction.client ?? {};

    const numero =
        transaction.id ??
        transaction.numero ??
        transaction.numeroTransaction ??
        `REC-${Date.now()}`;

    const date = formatDate(
        transaction.date ??
        transaction.createdAt ??
        transaction.dateCreation ??
        new Date()
    );

    const nomClient =
        client.nom ??
        transaction.nomClient ??
        "Client comptant";

    const paiement =
        transaction.paiement ??
        transaction.modePaiement ??
        "ESPECES";

    const montantRecu = nombre(
        transaction.montantRecu ??
        transaction.montantDonne ??
        transaction.montantPaye ??
        totaux.grandTotal
    );

    const montantPaye = nombre(
        transaction.montantPaye ??
        totaux.grandTotal
    );

    const monnaie = nombre(
        transaction.monnaie ??
        Math.max(0, montantRecu - montantPaye)
    );

    const contenu = `

        <div class="document">

            <div class="recu-header">

                ${ENTREPRISE.logo ? `
                    <img
                        src="${escapeHtml(ENTREPRISE.logo)}"
                        class="company-logo"
                        style="margin:0 auto 8px;"
                        alt="Logo"
                    >
                ` : ""}

                <div class="company-name">
                    ${escapeHtml(ENTREPRISE.nom)}
                </div>

                <div class="company-slogan">
                    ${escapeHtml(ENTREPRISE.slogan)}
                </div>

                <div class="company-info">
                    ${escapeHtml(ENTREPRISE.adresse)}
                    <br>
                    Tel: ${escapeHtml(ENTREPRISE.telephone)}
                    <br>
                    email: ${escapeHtml(ENTREPRISE.email)}
                </div>

                <div class="recu-title">
                    REÇU DE PAIEMENT
                </div>

            </div>


            <div class="recu-info">

                <div class="recu-card">
                    <strong>N° TRANSACTION</strong>
                    ${escapeHtml(numero)}
                </div>

                <div class="recu-card">
                    <strong>DATE</strong>
                    ${escapeHtml(date)}
                </div>

                <div class="recu-card">
                    <strong>CLIENT</strong>
                    ${escapeHtml(nomClient)}
                </div>

                <div class="recu-card">
                    <strong>MODE DE PAIEMENT</strong>
                    ${escapeHtml(paiement)}
                </div>

            </div>


            <table class="products-table">

                <thead>

                    <tr>
                        <th>QTE</th>
                        <th>DESCRIPTION</th>
                        <th>PRIX UNITAIRE</th>
                        <th>MONTANT</th>
                    </tr>

                </thead>

                <tbody>
                    ${genererLignesProduits(produits)}
                </tbody>

            </table>


            <div class="resume-section" style="grid-template-columns: 100%;">

                <div class="totaux-zone">

                    <div class="total-box">
                        <div class="total-label">SOUS TOTAL</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(totaux.sousTotal)}
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">TAXE</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(totaux.taxe)}
                        </div>
                    </div>

                    <div class="total-box total-grand">
                        <div class="total-label">TOTAL PAYÉ</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(montantPaye)}
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">MONTANT REÇU</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(montantRecu)}
                        </div>
                    </div>

                    <div class="total-box">
                        <div class="total-label">MONNAIE REMISE</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} ${formatMontant(monnaie)}
                        </div>
                    </div>

                    <div class="total-box total-balance">
                        <div class="total-label">BALANCE</div>
                        <div class="total-value">
                            ${ENTREPRISE.devise} 0.00
                        </div>
                    </div>

                </div>

            </div>


            <div class="success-box">
                ✓ PAIEMENT ENREGISTRÉ AVEC SUCCÈS
            </div>


            <div class="footer-note">
                Merci de votre confiance.
                <br>
                Veuillez conserver ce reçu comme preuve de paiement.
                <br><br>
                MERCI DE FAIRE CONFIANCE A NOTRE COMPAGNIE
            </div>


            <div class="signature">

                <div class="signature-box">

                    <div class="signature-line"></div>

                    SIGNATURE AUTORISEE

                </div>

            </div>

        </div>
    `;

    const fenetre = ouvrirFenetreImpression(
        `RECU ${numero}`,
        contenu
    );

    lancerImpression(fenetre);
}


// ======================================================
// EXPORT CONFIGURATION SI BESOIN
// ======================================================

export { ENTREPRISE };
