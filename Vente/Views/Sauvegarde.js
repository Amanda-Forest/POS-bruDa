// ==========================================
// VENTE / VIEWS / SAUVEGARDE.JS
// ==========================================

import {
    headers
} from "../controllers/Headers.js";


import {

    telechargerBackup,

    restaurerBackup,

    getStatistiquesBackup,

    formatTailleOctets,

    getDernierBackup

} from "../Donnees/backup.js";


// ==========================================
// PAGE SAUVEGARDE
// ==========================================

export function sauvegarde() {

    return {

        header:
            headers(),

        contenu:

        `

        <div class="container-fluid p-4">


            <!-- ================================ -->
            <!-- TITRE -->
            <!-- ================================ -->

            <div
                class="
                    d-flex
                    justify-content-between
                    align-items-center
                    mb-4
                "
            >

                <div>

                    <h2 class="fw-bold mb-1">

                        💾 SAUVEGARDE

                    </h2>

                    <p class="text-muted mb-0">

                        Gestion et protection des données SOFTVANN

                    </p>

                </div>


                <button
                    id="btnActualiserBackup"
                    class="btn btn-outline-primary"
                >

                    🔄 Actualiser

                </button>

            </div>


            <!-- ================================ -->
            <!-- ALERTE -->
            <!-- ================================ -->

            <div
                class="
                    alert
                    alert-warning
                    border-0
                    shadow-sm
                    mb-4
                "
            >

                <div class="d-flex">

                    <div class="fs-3 me-3">
                        ⚠️
                    </div>

                    <div>

                        <strong>
                            Protection des données
                        </strong>

                        <br>

                        Il est recommandé de créer régulièrement
                        une copie de sauvegarde de vos données.

                    </div>

                </div>

            </div>


            <!-- ================================ -->
            <!-- STATISTIQUES -->
            <!-- ================================ -->

            <div class="row g-3 mb-4">


                <div class="col-md-6 col-lg-3">

                    <div
                        class="
                            card
                            shadow-sm
                            border-0
                            h-100
                        "
                    >

                        <div class="card-body">

                            <div class="text-muted">
                                PRODUITS
                            </div>

                            <h2
                                id="statProduits"
                                class="fw-bold mb-0"
                            >
                                0
                            </h2>

                        </div>

                    </div>

                </div>


                <div class="col-md-6 col-lg-3">

                    <div
                        class="
                            card
                            shadow-sm
                            border-0
                            h-100
                        "
                    >

                        <div class="card-body">

                            <div class="text-muted">
                                TRANSACTIONS
                            </div>

                            <h2
                                id="statTransactions"
                                class="fw-bold mb-0"
                            >
                                0
                            </h2>

                        </div>

                    </div>

                </div>


                <div class="col-md-6 col-lg-3">

                    <div
                        class="
                            card
                            shadow-sm
                            border-0
                            h-100
                        "
                    >

                        <div class="card-body">

                            <div class="text-muted">
                                CLIENTS
                            </div>

                            <h2
                                id="statClients"
                                class="fw-bold mb-0"
                            >
                                0
                            </h2>

                        </div>

                    </div>

                </div>


                <div class="col-md-6 col-lg-3">

                    <div
                        class="
                            card
                            shadow-sm
                            border-0
                            h-100
                        "
                    >

                        <div class="card-body">

                            <div class="text-muted">
                                TAILLE DES DONNÉES
                            </div>

                            <h5
                                id="statTaille"
                                class="fw-bold mb-0"
                            >
                                0 KB
                            </h5>

                        </div>

                    </div>

                </div>


            </div>


            <div class="row g-4">


                <!-- ================================ -->
                <!-- CREER BACKUP -->
                <!-- ================================ -->

                <div class="col-lg-6">

                    <div
                        class="
                            card
                            shadow-sm
                            border-0
                            h-100
                        "
                    >

                        <div class="card-header bg-success text-white">

                            <h5 class="mb-0 fw-bold">

                                💾 CRÉER UNE SAUVEGARDE

                            </h5>

                        </div>


                        <div class="card-body p-4">

                            <p class="text-muted">

                                Téléchargez une copie complète de
                                toutes vos données.

                            </p>


                            <ul class="list-group mb-4">

                                <li class="list-group-item">

                                    📦 Produits et inventaire

                                </li>

                                <li class="list-group-item">

                                    🧾 Transactions et ventes

                                </li>

                                <li class="list-group-item">

                                    👥 Clients

                                </li>

                                <li class="list-group-item">

                                    💰 Paiements

                                </li>

                                <li class="list-group-item">

                                    ⚙️ Configuration entreprise

                                </li>

                            </ul>


                            <button
                                id="btnCreerBackup"
                                class="
                                    btn
                                    btn-success
                                    btn-lg
                                    w-100
                                    fw-bold
                                "
                            >

                                💾 TÉLÉCHARGER LE BACKUP

                            </button>


                            <div
                                class="
                                    text-center
                                    text-muted
                                    small
                                    mt-3
                                "
                            >

                                Dernier backup :

                                <span id="dernierBackup">
                                    Aucun backup enregistré
                                </span>

                            </div>

                        </div>

                    </div>

                </div>


                <!-- ================================ -->
                <!-- RESTAURER -->
                <!-- ================================ -->

                <div class="col-lg-6">

                    <div
                        class="
                            card
                            shadow-sm
                            border-0
                            h-100
                        "
                    >

                        <div class="card-header bg-primary text-white">

                            <h5 class="mb-0 fw-bold">

                                📂 RESTAURER UNE SAUVEGARDE

                            </h5>

                        </div>


                        <div class="card-body p-4">

                            <p class="text-muted">

                                Restaurer les données depuis
                                un fichier backup SOFTVANN.

                            </p>


                            <div
                                class="
                                    alert
                                    alert-danger
                                    mb-4
                                "
                            >

                                <strong>
                                    ⚠️ Attention !
                                </strong>

                                <br>

                                La restauration remplacera les
                                données actuelles.

                            </div>


                            <input
                                type="file"
                                id="inputBackup"
                                accept=".json"
                                class="form-control mb-3"
                            >


                            <div
                                id="nomFichierBackup"
                                class="
                                    text-muted
                                    small
                                    mb-3
                                "
                            >

                                Aucun fichier sélectionné

                            </div>


                            <button
                                id="btnRestaurerBackup"
                                class="
                                    btn
                                    btn-primary
                                    btn-lg
                                    w-100
                                    fw-bold
                                "
                                disabled
                            >

                                📂 RESTAURER LE BACKUP

                            </button>

                        </div>

                    </div>

                </div>


            </div>


            <!-- ================================ -->
            <!-- INFORMATION -->
            <!-- ================================ -->

            <div
                class="
                    card
                    shadow-sm
                    border-0
                    mt-4
                "
            >

                <div class="card-body">

                    <h5 class="fw-bold">

                        ℹ️ RECOMMANDATIONS

                    </h5>


                    <div class="row mt-3">


                        <div class="col-md-4">

                            <div class="border rounded p-3 h-100">

                                <strong>
                                    📅 Backup quotidien
                                </strong>

                                <p
                                    class="
                                        text-muted
                                        small
                                        mb-0
                                        mt-2
                                    "
                                >

                                    Faites un backup à la fin
                                    de chaque journée.

                                </p>

                            </div>

                        </div>


                        <div class="col-md-4">

                            <div class="border rounded p-3 h-100">

                                <strong>
                                    ☁️ Stockage externe
                                </strong>

                                <p
                                    class="
                                        text-muted
                                        small
                                        mb-0
                                        mt-2
                                    "
                                >

                                    Copiez votre backup sur USB
                                    ou dans le Cloud.

                                </p>

                            </div>

                        </div>


                        <div class="col-md-4">

                            <div class="border rounded p-3 h-100">

                                <strong>
                                    🔐 Sécurité
                                </strong>

                                <p
                                    class="
                                        text-muted
                                        small
                                        mb-0
                                        mt-2
                                    "
                                >

                                    Ne modifiez pas manuellement
                                    le fichier JSON.

                                </p>

                            </div>

                        </div>


                    </div>

                </div>

            </div>


            <!-- ================================ -->
            <!-- MODAL CONFIRMATION -->
            <!-- ================================ -->

            <div
                class="modal fade"
                id="modalConfirmationRestore"
                tabindex="-1"
            >

                <div class="modal-dialog modal-dialog-centered">

                    <div class="modal-content">

                        <div
                            class="
                                modal-header
                                bg-danger
                                text-white
                            "
                        >

                            <h5 class="modal-title">

                                ⚠️ CONFIRMATION

                            </h5>

                        </div>


                        <div class="modal-body">

                            <p>

                                Vous êtes sur le point de restaurer
                                une sauvegarde.

                            </p>


                            <div class="alert alert-warning">

                                <strong>
                                    Les données actuelles seront remplacées.
                                </strong>

                            </div>


                            <p class="mb-0">

                                Voulez-vous continuer ?

                            </p>

                        </div>


                        <div class="modal-footer">

                            <button
                                type="button"
                                class="btn btn-secondary"
                                data-bs-dismiss="modal"
                            >

                                Annuler

                            </button>


                            <button
                                id="btnConfirmerRestore"
                                type="button"
                                class="btn btn-danger"
                            >

                                Oui, restaurer

                            </button>

                        </div>

                    </div>

                </div>

            </div>


        </div>

        `

    };

}


// ==========================================
// INITIALISATION PAGE
// ==========================================

export function initialiserSauvegarde() {

    console.log(
        "INITIALISATION SAUVEGARDE"
    );


    afficherStatistiques();


    initialiserEvenements();

}


// ==========================================
// AFFICHER STATISTIQUES
// ==========================================

function afficherStatistiques() {

    const stats =
        getStatistiquesBackup();


    const dernier =
        getDernierBackup();


    const produits =
        document.querySelector(
            "#statProduits"
        );


    const transactions =
        document.querySelector(
            "#statTransactions"
        );


    const clients =
        document.querySelector(
            "#statClients"
        );


    const taille =
        document.querySelector(
            "#statTaille"
        );


    const dernierBackup =
        document.querySelector(
            "#dernierBackup"
        );


    if (produits) {

        produits.textContent =
            stats.produits;

    }


    if (transactions) {

        transactions.textContent =
            stats.transactions;

    }


    if (clients) {

        clients.textContent =
            stats.clients;

    }


    if (taille) {

        taille.textContent =
            formatTailleOctets(
                stats.taille
            );

    }


    if (dernierBackup) {

        if (dernier?.dateLocale) {

            dernierBackup.textContent =
                dernier.dateLocale;

        }

        else {

            dernierBackup.textContent =
                "Aucun backup enregistré";

        }

    }

}


// ==========================================
// INITIALISER EVENEMENTS
// ==========================================

function initialiserEvenements() {


    // ======================================
    // CREER BACKUP
    // ======================================

    const btnCreer =
        document.querySelector(
            "#btnCreerBackup"
        );


    btnCreer?.addEventListener(
        "click",
        function() {

            try {

                telechargerBackup();


                afficherStatistiques();


                // alert(

                //     "✅ Backup créé avec succès !\n\n" +

                //     "Le fichier JSON a été téléchargé.\n\n" +

                //     "Conservez-le dans un endroit sécurisé."

                // );

            }

            catch (error) {

                console.error(
                    error
                );


                // alert(
                //     "❌ Erreur lors de la création du backup."
                // );

            }

        }
    );


    // ======================================
    // ACTUALISER
    // ======================================

    const btnActualiser =
        document.querySelector(
            "#btnActualiserBackup"
        );


    btnActualiser?.addEventListener(
        "click",
        function() {

            afficherStatistiques();

        }
    );


    // ======================================
    // SELECTION FICHIER
    // ======================================

    const inputBackup =
        document.querySelector(
            "#inputBackup"
        );


    const nomFichier =
        document.querySelector(
            "#nomFichierBackup"
        );


    const btnRestaurer =
        document.querySelector(
            "#btnRestaurerBackup"
        );


    inputBackup?.addEventListener(
        "change",
        function(event) {

            const fichier =
                event.target.files[0];


            if (!fichier) {

                if (nomFichier) {

                    nomFichier.textContent =
                        "Aucun fichier sélectionné";

                }


                if (btnRestaurer) {

                    btnRestaurer.disabled =
                        true;

                }

                return;

            }


            if (nomFichier) {

                nomFichier.textContent =
                    `📄 ${fichier.name}`;

            }


            if (btnRestaurer) {

                btnRestaurer.disabled =
                    false;

            }

        }
    );


    // ======================================
    // OUVRIR CONFIRMATION
    // ======================================

    btnRestaurer?.addEventListener(
        "click",
        function() {

            const fichier =
                inputBackup?.files[0];


            if (!fichier) {

                // alert(
                //     "Sélectionnez un fichier backup."
                // );

                return;

            }


            if (
                typeof bootstrap
                ===
                "undefined"
            ) {

                if (

                    confirm(

                        "⚠️ Les données actuelles seront remplacées.\n\n" +

                        "Voulez-vous continuer ?"

                    )

                ) {

                    executerRestauration();

                }

                return;

            }


            const modal =
                document.querySelector(
                    "#modalConfirmationRestore"
                );


            if (modal) {

                bootstrap.Modal
                    .getOrCreateInstance(
                        modal
                    )
                    .show();

            }

        }
    );


    // ======================================
    // CONFIRMER RESTAURATION
    // ======================================

    const btnConfirmer =
        document.querySelector(
            "#btnConfirmerRestore"
        );


    btnConfirmer?.addEventListener(
        "click",
        executerRestauration
    );

}


// ==========================================
// EXECUTER RESTAURATION
// ==========================================

async function executerRestauration() {

    const inputBackup =
        document.querySelector(
            "#inputBackup"
        );


    const fichier =
        inputBackup?.files[0];


    if (!fichier) {

        // alert(
        //     "Aucun fichier sélectionné."
        // );

        return;

    }


    try {

        const btnConfirmer =
            document.querySelector(
                "#btnConfirmerRestore"
            );


        if (btnConfirmer) {

            btnConfirmer.disabled =
                true;


            btnConfirmer.textContent =
                "Restauration...";

        }


        await restaurerBackup(
            fichier
        );


        // alert(

        //     "✅ BACKUP RESTAURÉ AVEC SUCCÈS !\n\n" +

        //     "L'application va maintenant redémarrer."

        // );


        window.location.reload();

    }

    catch (error) {

        console.error(
            "Erreur restauration:",
            error
        );


        // alert(

        //     "❌ ERREUR\n\n" +

        //     error.message

        // );


        const btnConfirmer =
            document.querySelector(
                "#btnConfirmerRestore"
            );


        if (btnConfirmer) {

            btnConfirmer.disabled =
                false;


            btnConfirmer.textContent =
                "Oui, restaurer";

        }

    }

}