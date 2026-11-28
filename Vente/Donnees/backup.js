// ==========================================
// VENTE / VIEWS / DONNEES / BACKUP.JS
// SYSTEME DE SAUVEGARDE SOFTVANN
// ==========================================


// ==========================================
// CLES LOCALSTORAGE
// ==========================================

const BACKUP_KEYS = [

    "softvann_products",
    "softvann_transactions",
    "softvann_clients",
    "softvann_paiements",
    "softvann_stock_mouvements",
    "softvann_audit_logs",
    "softvann_sync_queue",
    "softvann_entreprise"

];


// ==========================================
// NOM APPLICATION
// ==========================================

const APPLICATION_NAME =
    "SOFTVANN";


// ==========================================
// OBTENIR DONNEES D'UNE CLE
// ==========================================

function getDataByKey(key) {

    try {

        const valeur =
            localStorage.getItem(key);


        if (!valeur) {

            return [];

        }


        return JSON.parse(
            valeur
        );

    }

    catch (error) {

        console.error(
            `Erreur lecture ${key}:`,
            error
        );

        return [];

    }

}


// ==========================================
// CREER BACKUP COMPLET
// ==========================================

export function creerBackup() {

    const backup = {

        application:
            APPLICATION_NAME,

        version:
            "1.0.0",

        date:
            new Date()
                .toISOString(),

        dateLocale:
            new Date()
                .toLocaleString(
                    "fr-FR"
                ),

        donnees:
            {}

    };


    BACKUP_KEYS.forEach(
        key => {

            try {

                const valeur =
                    localStorage.getItem(
                        key
                    );


                if (
                    valeur !== null
                ) {

                    backup.donnees[key] =
                        JSON.parse(
                            valeur
                        );

                }

                else {

                    backup.donnees[key] =
                        null;

                }

            }

            catch (error) {

                console.error(
                    "Erreur backup :",
                    key,
                    error
                );

            }

        }
    );


    return backup;

}


// ==========================================
// TELECHARGER BACKUP
// ==========================================

export function telechargerBackup() {

    try {

        const backup =
            creerBackup();


        const contenu =
            JSON.stringify(
                backup,
                null,
                2
            );


        const blob =
            new Blob(
                [contenu],
                {
                    type:
                        "application/json"
                }
            );


        const url =
            URL.createObjectURL(
                blob
            );


        const lien =
            document.createElement(
                "a"
            );


        const maintenant =
            new Date();


        const date =
            maintenant
                .toISOString()
                .slice(
                    0,
                    10
                );


        const heure =
            String(
                maintenant.getHours()
            )
            .padStart(
                2,
                "0"
            );


        const minute =
            String(
                maintenant.getMinutes()
            )
            .padStart(
                2,
                "0"
            );


        lien.href =
            url;


        lien.download =
            `SOFTVANN_BACKUP_${date}_${heure}-${minute}.json`;


        document.body.appendChild(
            lien
        );


        lien.click();


        document.body.removeChild(
            lien
        );


        URL.revokeObjectURL(
            url
        );


        // ======================================
        // ENREGISTRER DATE DERNIER BACKUP
        // ======================================

        localStorage.setItem(

            "softvann_last_backup",

            JSON.stringify({

                date:
                    maintenant.toISOString(),

                dateLocale:
                    maintenant.toLocaleString(
                        "fr-FR"
                    )

            })

        );


        return true;

    }

    catch (error) {

        console.error(
            "Erreur création backup:",
            error
        );

        throw error;

    }

}


// ==========================================
// RESTAURER BACKUP
// ==========================================

export function restaurerBackup(fichier) {

    return new Promise(

        (
            resolve,
            reject
        ) => {

            if (!fichier) {

                reject(
                    new Error(
                        "Aucun fichier sélectionné."
                    )
                );

                return;

            }


            // ==================================
            // VERIFIER EXTENSION
            // ==================================

            if (
                !fichier.name
                    .toLowerCase()
                    .endsWith(".json")
            ) {

                reject(
                    new Error(
                        "Veuillez sélectionner un fichier JSON."
                    )
                );

                return;

            }


            const reader =
                new FileReader();


            reader.onload =
                function(event) {

                    try {

                        const contenu =
                            event.target.result;


                        const backup =
                            JSON.parse(
                                contenu
                            );


                        // ==============================
                        // VERIFIER APPLICATION
                        // ==============================

                        if (
                            backup.application
                            !==
                            APPLICATION_NAME
                        ) {

                            throw new Error(

                                "Ce fichier n'est pas un backup SOFTVANN valide."

                            );

                        }


                        // ==============================
                        // VERIFIER DONNEES
                        // ==============================

                        if (
                            !backup.donnees
                            ||
                            typeof backup.donnees
                            !==
                            "object"
                        ) {

                            throw new Error(

                                "Structure du fichier backup invalide."

                            );

                        }


                        // ==============================
                        // RESTAURER
                        // ==============================

                        Object.keys(
                            backup.donnees
                        )
                        .forEach(
                            key => {

                                const valeur =
                                    backup.donnees[key];


                                if (
                                    valeur !== null
                                    &&
                                    valeur !== undefined
                                ) {

                                    localStorage.setItem(

                                        key,

                                        JSON.stringify(
                                            valeur
                                        )

                                    );

                                }

                            }
                        );


                        resolve(
                            backup
                        );

                    }

                    catch (error) {

                        console.error(
                            "Erreur restauration:",
                            error
                        );

                        reject(
                            error
                        );

                    }

                };


            reader.onerror =
                function() {

                    reject(

                        new Error(

                            "Impossible de lire le fichier."

                        )

                    );

                };


            reader.readAsText(
                fichier
            );

        }

    );

}


// ==========================================
// STATISTIQUES
// ==========================================

export function getStatistiquesBackup() {

    const produits =
        getDataByKey(
            "softvann_products"
        );


    const transactions =
        getDataByKey(
            "softvann_transactions"
        );


    const clients =
        getDataByKey(
            "softvann_clients"
        );


    const paiements =
        getDataByKey(
            "softvann_paiements"
        );


    const mouvements =
        getDataByKey(
            "softvann_stock_mouvements"
        );


    // ======================================
    // CALCULER TAILLE
    // ======================================

    let taille =
        0;


    BACKUP_KEYS.forEach(
        key => {

            const valeur =
                localStorage.getItem(
                    key
                )
                ||
                "";


            taille +=
                new Blob(
                    [valeur]
                ).size;

        }
    );


    return {

        produits:
            Array.isArray(produits)
                ? produits.length
                : 0,

        transactions:
            Array.isArray(transactions)
                ? transactions.length
                : 0,

        clients:
            Array.isArray(clients)
                ? clients.length
                : 0,

        paiements:
            Array.isArray(paiements)
                ? paiements.length
                : 0,

        mouvements:
            Array.isArray(mouvements)
                ? mouvements.length
                : 0,

        taille:
            taille

    };

}


// ==========================================
// FORMATER TAILLE
// ==========================================

export function formatTailleOctets(octets) {

    const taille =
        Number(octets || 0);


    if (taille < 1024) {

        return `${taille} Octets`;

    }


    if (taille < 1024 * 1024) {

        return `${(
            taille / 1024
        ).toFixed(2)} KB`;

    }


    return `${(
        taille / (
            1024 * 1024
        )
    ).toFixed(2)} MB`;

}


// ==========================================
// DERNIER BACKUP
// ==========================================

export function getDernierBackup() {

    try {

        const data =
            JSON.parse(

                localStorage.getItem(
                    "softvann_last_backup"
                )

            );


        return data;

    }

    catch {

        return null;

    }

}