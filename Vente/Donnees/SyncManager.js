// ========================================
// SyncManager.js
// ========================================

import {
    getSyncQueue,
    removeSyncAction,
    saveLastSync
} from "./Storage.js";


// ========================================
// URL API
// ========================================

const API_URL =
    "http://127.0.0.1:5000/api";


// ========================================
// SYNCHRONISATION
// ========================================

export async function synchroniser() {

    const queue =
        getSyncQueue();


    // Pa gen anyen pou synchronize

    if (queue.length === 0) {

        console.log(
            "Aucune donnée à synchroniser."
        );

        return;

    }


    console.log(
        "Synchronisation:",
        queue.length,
        "action(s)"
    );


    for (const action of queue) {

        try {

            const response =
                await fetch(
                    `${API_URL}/sync`,
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json"

                        },

                        body:
                            JSON.stringify(action)

                    }
                );


            // Flask dwe retounen 200

            if (!response.ok) {

                throw new Error(
                    `Erreur serveur: ${response.status}`
                );

            }


            const result =
                await response.json();


            console.log(
                "Action synchronisée:",
                action.type,
                result
            );


            // Aksyon an rive nan PostgreSQL

            removeSyncAction(
                action.id
            );


        } catch (error) {

            console.error(
                "Synchronisation échouée:",
                action,
                error
            );


            /*
             * IMPORTANT
             *
             * Nou pa retire action lan.
             *
             * Li rete nan localStorage.
             *
             * Lè server la retounen,
             * li pral eseye ankò.
             */

            break;

        }

    }


    // Si tout queue la fini

    if (
        getSyncQueue().length === 0
    ) {

        saveLastSync();

        console.log(
            "Synchronisation terminée."
        );

    }

}


// ========================================
// KONEKSYON RETOUNEN
// ========================================

window.addEventListener(
    "online",
    () => {

        console.log(
            "Connexion rétablie."
        );


        synchroniser();

    }
);


// ========================================
// SYNCHRONISATION AUTOMATIQUE
// ========================================

setInterval(
    () => {

        if (navigator.onLine) {

            synchroniser();

        }

    },
    30000
);