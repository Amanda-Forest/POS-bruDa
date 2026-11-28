// ============================================================================
// VANN_CREDIT_RESU_CORRIGE.js
// MODULE ENPRIMRI — SOFT-VANN
// ============================================================================



// ============================================================================
// OUTILS
// ============================================================================

function escapeHtmlPeye(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// ============================================================================
// FORMAT MONÈ
// ============================================================================

function formatMontant(montant) {

    const valeur = Number(montant) || 0;

    return valeur.toLocaleString("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// ============================================================================
// FORMAT DAT
// ============================================================================

function formatDate(date) {

    if (!date) {
        return "-";
    }

    const d = new Date(date);

    if (Number.isNaN(d.getTime())) {
        return String(date);
    }

    return d.toLocaleString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// ============================================================================
// MESSAGE SOFT
// ============================================================================

function afficherMessage(message) {

    if (typeof window.showSoftMessage === "function") {

        window.showSoftMessage(
            message,
            "warning"
        );

        return;
    }

    console.warn(message);
}


// ============================================================================
// CONFIGURATION ENTREPRISE
// ============================================================================

function obtenirEntreprise() {

    try {

        const entreprise =
            JSON.parse(
                localStorage.getItem(
                    "softvann_entreprise"
                ) || "{}"
            );

        return entreprise || {};

    } catch (error) {

        console.warn(
            "Impossible de charger la configuration entreprise :",
            error
        );

        return {};
    }
}


// ============================================================================
// LOGO ENTREPRISE
// ============================================================================

function obtenirLogoEntreprise(entreprise) {

    if (!entreprise) {
        return "";
    }

    return (
        entreprise.logo ||
        entreprise.logoUrl ||
        ""
    );
}


// ============================================================================
// NOM ENTREPRISE
// ============================================================================

function obtenirNomEntreprise(entreprise) {

    if (!entreprise) {
        return "SOFT-VANN";
    }

    return (
        entreprise.compagnie ||
        entreprise.nom ||
        entreprise.nomEntreprise ||
        "SOFT-VANN"
    );
}


// ============================================================================
// DEVISE
// ============================================================================

function obtenirDevise(entreprise) {

    if (!entreprise) {
        return "HTG";
    }

    return (
        entreprise.devise ||
        "HTG"
    );
}


// ============================================================================
// TELEPHONE
// ============================================================================

function obtenirTelephone(entreprise) {

    if (!entreprise) {
        return "";
    }

    return (
        entreprise.telephone ||
        entreprise.tel ||
        ""
    );
}


// ============================================================================
// ADRESSE
// ============================================================================

function obtenirAdresse(entreprise) {

    if (!entreprise) {
        return "";
    }

    return (
        entreprise.adresse ||
        ""
    );
}


// ============================================================================
// EMAIL
// ============================================================================

function obtenirEmail(entreprise) {

    if (!entreprise) {
        return "";
    }

    return (
        entreprise.email ||
        ""
    );
}


// ============================================================================
// NORMALISATION CLIENT
// ============================================================================

function obtenirInformationsClient(transaction) {

    const client =
        transaction?.client || {};

    // Si client est simplement une chaîne
    if (typeof client === "string") {

        return {
            nom: client,
            telephone: "",
            adresse: ""
        };
    }

    return {

        nom:
            client.nom ||
            client.name ||
            client.nomComplet ||
            "Client non défini",

        telephone:
            client.telephone ||
            client.tel ||
            client.phone ||
            "",

        adresse:
            client.adresse ||
            client.address ||
            ""
    };
}


// ============================================================================
// IMPRESSION DU REÇU DE VENTE À CRÉDIT
// ============================================================================

export function imprimerRecuPOS(
    transaction,
    panier = [],
    paiement = null
) {

    if (!transaction) {

        afficherMessage(
            "Transaction introuvable."
        );

        return;
    }


    const entreprise =
        obtenirEntreprise();

    const devise =
        obtenirDevise(entreprise);

    const nomEntreprise =
        obtenirNomEntreprise(entreprise);

    const telephone =
        obtenirTelephone(entreprise);

    const adresse =
        obtenirAdresse(entreprise);

    const email =
        obtenirEmail(entreprise);

    const logo =
        obtenirLogoEntreprise(entreprise);

    const client =
        obtenirInformationsClient(
            transaction
        );


    const produits =
        Array.isArray(panier)
            ? panier
            : [];


    let totalProduits = 0;

    produits.forEach(produit => {

        const quantite =
            Number(
                produit.quantité ??
                produit.kantite ??
                produit.quantite ??
                0
            );

        const prix =
            Number(
                produit.prixInite ??
                produit.prixVente ??
                produit.prix ??
                0
            );

        totalProduits +=
            quantite * prix;
    });


    const totalTransaction =
        Number(
            transaction.total ??
            transaction.grandTotal ??
            transaction.montantTotal ??
            totalProduits
        );


    const montantPaye =
        Number(
            transaction.montantPaye ??
            paiement?.montant ??
            0
        );


    const resteAPayer =
        Number(
            transaction.resteAPayer ??
            transaction.reste ??
            Math.max(
                0,
                totalTransaction - montantPaye
            )
        );


    const numeroFacture =
        transaction.numero ||
        transaction.numeroFacture ||
        transaction.id ||
        "-";


    const htmlProduits =
        produits.map(produit => {

            const nom =
                produit.deskripsyon ||
                produit.description ||
                produit.nom ||
                produit.name ||
                "Produit";

            const quantite =
                Number(
                    produit.quantité ??
                    produit.kantite ??
                    produit.quantite ??
                    0
                );

            const prix =
                Number(
                    produit.prixInite ??
                    produit.prixVente ??
                    produit.prix ??
                    0
                );

            const sousTotal =
                quantite * prix;

            return `
                <tr>

                    <td>
                        ${escapeHtmlPeye(nom)}
                    </td>

                    <td class="center">
                        ${quantite}
                    </td>

                    <td class="right">
                        ${formatMontant(prix)}
                    </td>

                    <td class="right">
                        ${formatMontant(sousTotal)}
                    </td>

                </tr>
            `;

        }).join("");


    const fenetre =
        window.open(
            "",
            "_blank",
            "width=900,height=900"
        );


    if (!fenetre) {

        afficherMessage(
            "La fenêtre d'impression a été bloquée par le navigateur."
        );

        return;
    }


    fenetre.document.write(`

        <!DOCTYPE html>

        <html lang="fr">

        <head>

            <meta charset="UTF-8">

            <title>
                Reçu crédit ${escapeHtmlPeye(numeroFacture)}
            </title>

            <style>

                * {
                    box-sizing: border-box;
                }

                body {

                    font-family:
                        Arial,
                        Helvetica,
                        sans-serif;

                    margin: 0;
                    padding: 20px;

                    color: #000;

                    background: #fff;
                }

                .receipt {

                    max-width: 760px;

                    margin: auto;
                }

                .header {

                    text-align: center;

                    border-bottom:
                        2px solid #000;

                    padding-bottom: 12px;

                    margin-bottom: 15px;
                }

                .logo {

                    max-width: 120px;

                    max-height: 80px;

                    object-fit: contain;

                    margin-bottom: 8px;
                }

                .company {

                    font-size: 22px;

                    font-weight: bold;
                }

                .company-info {

                    font-size: 13px;

                    line-height: 1.5;

                    margin-top: 5px;
                }

                h2 {

                    text-align: center;

                    margin:
                        15px 0;

                    font-size: 20px;
                }

                .info {

                    display: grid;

                    grid-template-columns:
                        1fr 1fr;

                    gap: 8px;

                    margin-bottom: 15px;
                }

                .box {

                    border:
                        1px solid #aaa;

                    padding: 8px;

                    font-size: 13px;
                }

                table {

                    width: 100%;

                    border-collapse:
                        collapse;

                    margin-top: 10px;
                }

                th,
                td {

                    border:
                        1px solid #999;

                    padding: 7px;

                    font-size: 13px;
                }

                th {

                    background: #eee;

                    font-weight: bold;
                }

                .right {
                    text-align: right;
                }

                .center {
                    text-align: center;
                }

                .totaux {

                    margin-top: 15px;

                    margin-left: auto;

                    width: 320px;
                }

                .ligne-total {

                    display: flex;

                    justify-content:
                        space-between;

                    padding: 5px 0;

                    font-size: 14px;
                }

                .reste {

                    border-top:
                        2px solid #000;

                    font-weight: bold;

                    font-size: 16px;

                    padding-top: 8px;
                }

                .credit {

                    margin-top: 20px;

                    padding: 12px;

                    border:
                        2px solid #000;

                    text-align: center;
                }

                .footer {

                    margin-top: 35px;

                    text-align: center;

                    font-size: 12px;
                }

                .signatures {

                    display: grid;

                    grid-template-columns:
                        1fr 1fr;

                    gap: 40px;

                    margin-top: 50px;

                    text-align: center;
                }

                .signature {

                    border-top:
                        1px solid #000;

                    padding-top: 8px;

                    min-height: 35px;
                }

                @media print {

                    body {

                        padding: 0;
                    }

                    .receipt {

                        max-width: none;
                    }

                }

            </style>

        </head>


        <body>

            <div class="receipt">


                <div class="header">

                    ${
                        logo
                            ? `
                                <img
                                    src="${escapeHtmlPeye(logo)}"
                                    class="logo"
                                >
                              `
                            : ""
                    }

                    <div class="company">

                        ${escapeHtmlPeye(
                            nomEntreprise
                        )}

                    </div>


                    <div class="company-info">

                        ${
                            adresse
                                ? escapeHtmlPeye(
                                    adresse
                                )
                                : ""
                        }

                        ${
                            telephone
                                ? `<br>${escapeHtmlPeye(
                                    telephone
                                )}`
                                : ""
                        }

                        ${
                            email
                                ? `<br>${escapeHtmlPeye(
                                    email
                                )}`
                                : ""
                        }

                    </div>

                </div>


                <h2>
                    REÇU DE VENTE À CRÉDIT
                </h2>


                <div class="info">

                    <div class="box">

                        <strong>
                            Client :
                        </strong>

                        ${escapeHtmlPeye(
                            client.nom
                        )}

                    </div>


                    <div class="box">

                        <strong>
                            Facture :
                        </strong>

                        ${escapeHtmlPeye(
                            numeroFacture
                        )}

                    </div>


                    <div class="box">

                        <strong>
                            Téléphone :
                        </strong>

                        ${escapeHtmlPeye(
                            client.telephone || "-"
                        )}

                    </div>


                    <div class="box">

                        <strong>
                            Date :
                        </strong>

                        ${formatDate(
                            transaction.date
                        )}

                    </div>

                </div>


                <table>

                    <thead>

                        <tr>

                            <th>
                                Produit
                            </th>

                            <th>
                                Qté
                            </th>

                            <th>
                                Prix
                            </th>

                            <th>
                                Total
                            </th>

                        </tr>

                    </thead>


                    <tbody>

                        ${
                            htmlProduits ||
                            `
                                <tr>

                                    <td
                                        colspan="4"
                                        class="center"
                                    >
                                        Aucun produit
                                    </td>

                                </tr>
                            `
                        }

                    </tbody>

                </table>


                <div class="totaux">

                    <div class="ligne-total">

                        <span>
                            Total :
                        </span>

                        <strong>
                            ${formatMontant(
                                totalTransaction
                            )}
                            ${escapeHtmlPeye(
                                devise
                            )}
                        </strong>

                    </div>


                    <div class="ligne-total">

                        <span>
                            Montant payé :
                        </span>

                        <strong>
                            ${formatMontant(
                                montantPaye
                            )}
                            ${escapeHtmlPeye(
                                devise
                            )}
                        </strong>

                    </div>


                    <div class="ligne-total reste">

                        <span>
                            Reste à payer :
                        </span>

                        <strong>
                            ${formatMontant(
                                resteAPayer
                            )}
                            ${escapeHtmlPeye(
                                devise
                            )}
                        </strong>

                    </div>

                </div>


                <div class="credit">

                    <strong>
                        VENTE À CRÉDIT
                    </strong>

                    <br>

                    Solde restant :

                    <strong>
                        ${formatMontant(
                            resteAPayer
                        )}
                        ${escapeHtmlPeye(
                            devise
                        )}
                    </strong>

                </div>


                <div class="signatures">

                    <div>

                        <div class="signature">
                            Signature du client
                        </div>

                    </div>


                    <div>

                        <div class="signature">
                            Signature / Cachet
                        </div>

                    </div>

                </div>


                <div class="footer">

                    Merci pour votre confiance.

                </div>


            </div>


            <script>

                window.onload = function() {

                    window.focus();

                    window.print();

                };

            <\/script>

        </body>

        </html>

    `);


    fenetre.document.close();
}


// ============================================================================
// IMPRESSION HISTORIQUE DES PAIEMENTS KREDI
// ============================================================================
//
// Cette fonction est utilisée depuis :
//
// DET
//   ↓
// VOIR
//   ↓
// Historique des paiements
//   ↓
// Imprimer
//
// ============================================================================

export function imprimerHistoriqueKredi(
    transaction,
    paiements = []
) {

    // ------------------------------------------------------------------------
    // Vérification transaction
    // ------------------------------------------------------------------------

    if (!transaction) {

        afficherMessage(
            "Transaction introuvable."
        );

        return;
    }


    if (!transaction.id) {

        afficherMessage(
            "Cette transaction ne possède pas d'identifiant."
        );

        return;
    }


    // ------------------------------------------------------------------------
    // Normalisation paiements
    // ------------------------------------------------------------------------

    if (!Array.isArray(paiements)) {

        paiements = [];
    }


    // ------------------------------------------------------------------------
    // Configuration entreprise
    // ------------------------------------------------------------------------

    const entreprise =
        obtenirEntreprise();

    const devise =
        obtenirDevise(entreprise);

    const nomEntreprise =
        obtenirNomEntreprise(entreprise);

    const telephone =
        obtenirTelephone(entreprise);

    const adresse =
        obtenirAdresse(entreprise);

    const email =
        obtenirEmail(entreprise);

    const logo =
        obtenirLogoEntreprise(entreprise);


    // ------------------------------------------------------------------------
    // Informations client
    // ------------------------------------------------------------------------

    const client =
        obtenirInformationsClient(
            transaction
        );


    // ------------------------------------------------------------------------
    // Facture
    // ------------------------------------------------------------------------

    const numeroFacture =
        transaction.numero ||
        transaction.numeroFacture ||
        transaction.id ||
        "-";


    // ------------------------------------------------------------------------
    // Totaux
    // ------------------------------------------------------------------------

    const totalCredit =
        Number(
            transaction.total ??
            transaction.grandTotal ??
            transaction.montantTotal ??
            0
        );


    const montantPaye =
        Number(
            transaction.montantPaye ??
            0
        );


    const resteAPayer =
        Number(
            transaction.resteAPayer ??
            transaction.reste ??
            Math.max(
                0,
                totalCredit - montantPaye
            )
        );


    // ------------------------------------------------------------------------
    // Lignes historique
    // ------------------------------------------------------------------------

    const lignesPaiements =

        paiements.length > 0

            ? paiements.map(
                (paiement, index) => {

                    const montant =
                        Number(
                            paiement.montant ??
                            0
                        );

                    const ancienBalance =
                        Number(
                            paiement.ancienBalance ??
                            0
                        );

                    const nouveauBalance =
                        Number(
                            paiement.nouveauBalance ??
                            0
                        );

                    return `

                        <tr>

                            <td class="center">

                                ${index + 1}

                            </td>


                            <td>

                                ${formatDate(
                                    paiement.date
                                )}

                            </td>


                            <td class="right">

                                ${formatMontant(
                                    montant
                                )}
                                ${escapeHtmlPeye(
                                    devise
                                )}

                            </td>


                            <td class="right">

                                ${formatMontant(
                                    ancienBalance
                                )}
                                ${escapeHtmlPeye(
                                    devise
                                )}

                            </td>


                            <td class="right">

                                ${formatMontant(
                                    nouveauBalance
                                )}
                                ${escapeHtmlPeye(
                                    devise
                                )}

                            </td>

                        </tr>

                    `;

                }
            ).join("")

            : `

                <tr>

                    <td
                        colspan="5"
                        class="center aucun"
                    >

                        Aucun versement enregistré.

                    </td>

                </tr>

            `;


    // ------------------------------------------------------------------------
    // Fenêtre impression
    // ------------------------------------------------------------------------

    const fenetre =

        window.open(
            "",
            "_blank",
            "width=900,height=900"
        );


    if (!fenetre) {

        afficherMessage(
            "La fenêtre d'impression a été bloquée par le navigateur."
        );

        return;
    }


    // ------------------------------------------------------------------------
    // DOCUMENT
    // ------------------------------------------------------------------------

    fenetre.document.write(`

        <!DOCTYPE html>

        <html lang="fr">

        <head>

            <meta charset="UTF-8">

            <title>

                Historique paiements -
                ${escapeHtmlPeye(
                    client.nom
                )}

            </title>


            <style>

                * {

                    box-sizing:
                        border-box;

                }


                body {

                    margin: 0;

                    padding: 25px;

                    font-family:
                        Arial,
                        Helvetica,
                        sans-serif;

                    color: #000;

                    background: #fff;

                }


                .document {

                    max-width: 850px;

                    margin: auto;

                }


                .entete {

                    text-align: center;

                    border-bottom:
                        2px solid #000;

                    padding-bottom: 15px;

                    margin-bottom: 20px;

                }


                .logo {

                    max-width: 130px;

                    max-height: 80px;

                    object-fit: contain;

                    margin-bottom: 8px;

                }


                .entreprise {

                    font-size: 23px;

                    font-weight: bold;

                }


                .entreprise-info {

                    font-size: 13px;

                    line-height: 1.5;

                    margin-top: 5px;

                }


                .titre {

                    text-align: center;

                    font-size: 21px;

                    font-weight: bold;

                    margin:
                        20px 0 15px;

                    text-transform:
                        uppercase;

                }


                .sous-titre {

                    text-align: center;

                    font-size: 13px;

                    margin-bottom: 20px;

                }


                .infos {

                    display: grid;

                    grid-template-columns:
                        1fr 1fr;

                    gap: 10px;

                    margin-bottom: 20px;

                }


                .info {

                    border:
                        1px solid #999;

                    padding: 10px;

                    font-size: 13px;

                    min-height: 45px;

                }


                .info strong {

                    display: inline-block;

                    margin-right: 5px;

                }


                table {

                    width: 100%;

                    border-collapse:
                        collapse;

                    margin-top: 15px;

                }


                th,
                td {

                    border:
                        1px solid #777;

                    padding: 9px;

                    font-size: 13px;

                }


                th {

                    background: #eee;

                    font-weight: bold;

                    text-align: center;

                }


                .center {

                    text-align: center;

                }


                .right {

                    text-align: right;

                }


                .aucun {

                    padding: 25px;

                    font-style: italic;

                }


                .resume {

                    margin-top: 20px;

                    margin-left: auto;

                    width: 370px;

                    border:
                        1px solid #777;

                    padding: 12px;

                }


                .resume-ligne {

                    display: flex;

                    justify-content:
                        space-between;

                    padding: 6px 0;

                    font-size: 14px;

                }


                .resume-ligne.solde {

                    border-top:
                        2px solid #000;

                    margin-top: 5px;

                    padding-top: 10px;

                    font-size: 16px;

                    font-weight: bold;

                }


                .preuve {

                    margin-top: 25px;

                    padding: 12px;

                    border:
                        2px solid #000;

                    text-align: center;

                    font-size: 14px;

                }


                .signatures {

                    display: grid;

                    grid-template-columns:
                        1fr 1fr;

                    gap: 50px;

                    margin-top: 65px;

                    text-align: center;

                }


                .signature {

                    border-top:
                        1px solid #000;

                    padding-top: 8px;

                    min-height: 35px;

                    font-size: 13px;

                }


                .footer {

                    margin-top: 35px;

                    text-align: center;

                    font-size: 12px;

                }


                @media print {

                    body {

                        padding: 0;

                    }


                    .document {

                        max-width: none;

                    }

                }

            </style>

        </head>


        <body>


            <div class="document">


                <!-- =========================================================
                     ENTÊTE
                     ========================================================= -->

                <div class="entete">


                    ${
                        logo
                            ? `

                                <img
                                    src="${escapeHtmlPeye(
                                        logo
                                    )}"
                                    class="logo"
                                >

                              `
                            : ""
                    }


                    <div class="entreprise">

                        ${escapeHtmlPeye(
                            nomEntreprise
                        )}

                    </div>


                    <div class="entreprise-info">


                        ${
                            adresse
                                ? escapeHtmlPeye(
                                    adresse
                                )
                                : ""
                        }


                        ${
                            telephone
                                ? `<br>${escapeHtmlPeye(
                                    telephone
                                )}`
                                : ""
                        }


                        ${
                            email
                                ? `<br>${escapeHtmlPeye(
                                    email
                                )}`
                                : ""
                        }


                    </div>


                </div>


                <!-- =========================================================
                     TITRE
                     ========================================================= -->

                <div class="titre">

                    Historique des paiements

                </div>


                <div class="sous-titre">

                    Preuve des versements effectués
                    sur la vente à crédit

                </div>


                <!-- =========================================================
                     INFORMATIONS
                     ========================================================= -->

                <div class="infos">


                    <div class="info">

                        <strong>
                            Client :
                        </strong>

                        ${escapeHtmlPeye(
                            client.nom
                        )}

                    </div>


                    <div class="info">

                        <strong>
                            Facture :
                        </strong>

                        ${escapeHtmlPeye(
                            numeroFacture
                        )}

                    </div>


                    <div class="info">

                        <strong>
                            Téléphone :
                        </strong>

                        ${escapeHtmlPeye(
                            client.telephone || "-"
                        )}

                    </div>


                    <div class="info">

                        <strong>
                            Date de vente :
                        </strong>

                        ${formatDate(
                            transaction.date
                        )}

                    </div>


                </div>


                <!-- =========================================================
                     TABLEAU PAIEMENTS
                     ========================================================= -->

                <table>


                    <thead>

                        <tr>

                            <th>
                                #
                            </th>

                            <th>
                                Date du versement
                            </th>

                            <th>
                                Montant versé
                            </th>

                            <th>
                                Ancien solde
                            </th>

                            <th>
                                Nouveau solde
                            </th>

                        </tr>

                    </thead>


                    <tbody>

                        ${lignesPaiements}

                    </tbody>


                </table>


                <!-- =========================================================
                     RESUME
                     ========================================================= -->

                <div class="resume">


                    <div class="resume-ligne">

                        <span>
                            Total crédit :
                        </span>

                        <strong>

                            ${formatMontant(
                                totalCredit
                            )}

                            ${escapeHtmlPeye(
                                devise
                            )}

                        </strong>

                    </div>


                    <div class="resume-ligne">

                        <span>
                            Total payé :
                        </span>

                        <strong>

                            ${formatMontant(
                                montantPaye
                            )}

                            ${escapeHtmlPeye(
                                devise
                            )}

                        </strong>

                    </div>


                    <div class="resume-ligne solde">

                        <span>
                            Solde restant :
                        </span>

                        <strong>

                            ${formatMontant(
                                resteAPayer
                            )}

                            ${escapeHtmlPeye(
                                devise
                            )}

                        </strong>

                    </div>


                </div>


                <!-- =========================================================
                     PREUVE
                     ========================================================= -->

                <div class="preuve">

                    Ce document constitue une preuve
                    des versements enregistrés
                    pour cette vente à crédit.

                </div>


                <!-- =========================================================
                     SIGNATURES
                     ========================================================= -->

                <div class="signatures">


                    <div>

                        <div class="signature">

                            Signature du client

                        </div>

                    </div>


                    <div>

                        <div class="signature">

                            Signature / Cachet

                        </div>

                    </div>


                </div>


                <div class="footer">

                    Document généré par SOFT-VANN

                </div>


            </div>


            <script>

                window.onload = function() {

                    window.focus();

                    window.print();

                };

            <\/script>


        </body>

        </html>

    `);


    fenetre.document.close();

}