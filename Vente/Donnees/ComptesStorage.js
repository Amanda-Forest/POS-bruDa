// ======================================================
// COMPTES STORAGE.JS
// GESTION DES COMPTES ET AUTHENTIFICATION
// ======================================================


// ======================================================
// KEYS LOCALSTORAGE
// ======================================================

const COMPTES_KEY =
    "softvann_comptes";


const SESSION_KEY =
    "softvann_session";


// ======================================================
// RECUPERER COMPTES
// ======================================================

export function getComptes() {

    try {

        const comptes =
            JSON.parse(
                localStorage.getItem(
                    COMPTES_KEY
                )
            );

        return Array.isArray(comptes)
            ? comptes
            : [];

    }

    catch (error) {

        console.error(
            "Erreur lecture comptes :",
            error
        );

        return [];

    }

}


// ======================================================
// SAUVEGARDER COMPTES
// ======================================================

export function saveComptes(comptes) {

    localStorage.setItem(
        COMPTES_KEY,
        JSON.stringify(comptes)
    );

}


// ======================================================
// GENERER ID
// ======================================================

function genererId() {

    return `USER-${Date.now()}-${Math.floor(
        Math.random() * 1000
    )}`;

}


// ======================================================
// CREER COMPTE
// ======================================================

export function creerCompte({

    nom,
    username,
    password,
    role = "caissier"

}) {

    const comptes =
        getComptes();


    // ==========================================
    // VALIDATION
    // ==========================================

    if (
        !nom ||
        !username ||
        !password
    ) {

        return {

            success: false,

            message:
                "Tous les champs sont obligatoires."

        };

    }


    // ==========================================
    // VERIFIER USERNAME
    // ==========================================

    const existe =
        comptes.find(
            compte =>

                compte.username
                    .toLowerCase()
                    .trim()

                ===

                username
                    .toLowerCase()
                    .trim()
        );


    if (existe) {

        return {

            success: false,

            message:
                "Ce nom d'utilisateur existe déjà."

        };

    }


    // ==========================================
    // CREER UTILISATEUR
    // ==========================================

    const nouveauCompte = {

        id:
            genererId(),

        nom:
            nom.trim(),

        username:
            username.trim(),

        password,

        role,

        dateCreation:
            new Date().toISOString()

    };


    comptes.push(
        nouveauCompte
    );


    saveComptes(
        comptes
    );


    return {

        success: true,

        message:
            "Compte créé avec succès.",

        compte:
            nouveauCompte

    };

}


// ======================================================
// AUTHENTIFICATION
// ======================================================

export function authentifier(

    username,
    password

) {

    const comptes =
        getComptes();


    const utilisateur =
        comptes.find(

            compte =>

                compte.username
                    .trim()
                    .toLowerCase()

                ===

                username
                    .trim()
                    .toLowerCase()

                &&

                compte.password === password

        );


    if (!utilisateur) {

        return {

            success: false,

            message:
                "Nom d'utilisateur ou mot de passe incorrect."

        };

    }


    // ==========================================
    // CREER SESSION
    // ==========================================

    const session = {

        id:
            utilisateur.id,

        nom:
            utilisateur.nom,

        username:
            utilisateur.username,

        role:
            utilisateur.role,

        dateConnexion:
            new Date().toISOString()

    };


    localStorage.setItem(

        SESSION_KEY,

        JSON.stringify(
            session
        )

    );


    return {

        success: true,

        message:
            "Connexion réussie.",

        utilisateur:
            session

    };

}


// ======================================================
// UTILISATEUR CONNECTE
// ======================================================

export function getUtilisateurConnecte() {

    try {

        const session =
            JSON.parse(

                localStorage.getItem(
                    SESSION_KEY
                )

            );


        return session || null;

    }

    catch (error) {

        return null;

    }

}


// ======================================================
// VERIFIER SESSION
// ======================================================

export function estConnecte() {

    const utilisateur =
        getUtilisateurConnecte();


    return utilisateur !== null;

}


// ======================================================
// DECONNEXION
// ======================================================

export function deconnecter() {

    localStorage.removeItem(
        SESSION_KEY
    );

    // Ferme aussi la session de la base locale (Electron).
    if (typeof window !== "undefined" && window.posApi) {
        window.posApi.deconnexion();
    }

}


// ======================================================
// CREER ADMIN PAR DEFAUT
// ======================================================

export function initialiserAdmin() {

    const comptes =
        getComptes();


    const adminExiste =
        comptes.some(

            compte =>

                compte.role ===
                "administrateur"

        );


    if (!adminExiste) {

        creerCompte({

            nom:
                "Administrateur",

            username:
                "admin",

            password:
                "admin123",

            role:
                "administrateur"

        });

    }

}