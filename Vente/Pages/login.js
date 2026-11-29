// ======================================================
// LOGIN.JS
// PAGE CONNEXION SOFT-VANN
// STYLE TYPE INSTAGRAM
// ======================================================

import {
    authentifier,
    creerCompte,
    initialiserAdmin
} from "../Donnees/ComptesStorage.js";


// ======================================================
// PAGE LOGIN
// ======================================================

import {
    apiDisponible,
    appeler,
    lireDonneesLocales,
    effacerMotsDePasseLocaux,
    relierCreditsRepris
} from "../Donnees/posApi.js";


// ======================================================
// BASE LOCALE (Electron) : reprise des anciennes données
// puis connexion avec mots de passe hachés.
// ======================================================

let preparationBase = null;

function preparerBaseLocale() {

    if (!preparationBase) {

        preparationBase =
            appeler("preparer", lireDonneesLocales())
                .then(rapport => {

                    if (!rapport.dejaFait) {
                        console.log("✅ Reprise des anciennes données :", rapport);
                    }

                    // Les mots de passe sont maintenant hachés dans la base.
                    effacerMotsDePasseLocaux();

                    // Anciennes ventes reprises : les versements sur crédit iront dans la base.
                    relierCreditsRepris(rapport.ventes?.ids);

                    return rapport;

                });

    }

    return preparationBase;

}


function ecrireSessionLocale(utilisateur) {

    // Les autres écrans lisent encore la session ici (lecture seule).
    // Les droits réels sont vérifiés par la base.
    localStorage.setItem(
        "softvann_session",
        JSON.stringify({
            id: utilisateur.id,
            nom: utilisateur.nom,
            username: utilisateur.username,
            role: utilisateur.role,
            dateConnexion: new Date().toISOString()
        })
    );

}


function afficherChangementMotDePasse(ancienMotDePasse, message) {

    const zone =
        document.querySelector(".login-zone");

    if (!zone || document.querySelector("#zoneNouveauMdp")) {
        return;
    }

    message.className = "message-login message-error";
    message.textContent =
        "Premye koneksyon : chwazi yon nouvo mo pas (6 karaktè minimòm).";

    const bloc = document.createElement("div");
    bloc.id = "zoneNouveauMdp";
    bloc.innerHTML = `
        <input type="password" id="nouveauMdp" class="login-input"
               placeholder="Nouvo mo pas" autocomplete="new-password">
        <input type="password" id="confirmationMdp" class="login-input"
               placeholder="Konfime nouvo mo pas" autocomplete="new-password">
        <button type="button" id="btnNouveauMdp" class="login-button">Chanje mo pas</button>
    `;

    message.before(bloc);

    document
        .querySelector("#btnNouveauMdp")
        .addEventListener("click", async () => {

            const nouveau = document.querySelector("#nouveauMdp").value;
            const confirmation = document.querySelector("#confirmationMdp").value;

            if (nouveau !== confirmation) {
                message.className = "message-login message-error";
                message.textContent = "De mo pas yo pa menm.";
                return;
            }

            try {

                const utilisateur =
                    await appeler("changerMotDePasse", ancienMotDePasse, nouveau);

                ecrireSessionLocale(utilisateur);

                message.className = "message-login message-success";
                message.textContent = "Mo pas chanje. Koneksyon...";

                setTimeout(ouvrirApplication, 500);

            } catch (erreur) {

                message.className = "message-login message-error";
                message.textContent = erreur.message;

            }

        });

    document.querySelector("#nouveauMdp").focus();

}


async function faireLoginBase(username, password, message) {

    try {

        await preparerBaseLocale();

        const utilisateur =
            await appeler("connexion", username, password);

        if (utilisateur.doitChangerMotDePasse) {
            afficherChangementMotDePasse(password, message);
            return;
        }

        ecrireSessionLocale(utilisateur);

        message.className = "message-login message-success";
        message.textContent = "Connexion réussie...";

        setTimeout(ouvrirApplication, 500);

    } catch (erreur) {

        message.className = "message-login message-error";
        message.textContent = erreur.message;

        const champ = document.querySelector("#loginPassword");
        champ.value = "";
        champ.focus();

    }

}


export function login() {

    return `

        <style>

            /* ==================================================
               RESET
            ================================================== */

            * {
                box-sizing: border-box;
            }


            html,
            body {
                margin: 0;
                padding: 0;
                width: 100%;
                min-height: 100%;
            }


            body {

                font-family:
                    -apple-system,
                    BlinkMacSystemFont,
                    "Segoe UI",
                    Roboto,
                    Helvetica,
                    Arial,
                    sans-serif;

                background: #fafafa;

            }


            /* ==================================================
               PAGE
            ================================================== */

            .login-page {

                min-height: 100vh;

                display: flex;

                justify-content: center;

                align-items: center;

                padding: 20px;

            }


            /* ==================================================
               CONTAINER
            ================================================== */

            .login-container {

                width: 100%;

                max-width: 935px;

                display: flex;

                justify-content: center;

                align-items: center;

                gap: 32px;

            }


            /* ==================================================
               BRAND / GAUCHE
            ================================================== */

            .login-brand {

                width: 450px;

                text-align: center;

                padding: 30px;

            }


            .login-logo {

                width: 110px;

                height: 110px;

                object-fit: contain;

                margin-bottom: 20px;

            }


            .login-brand h1 {

                margin: 0 0 12px 0;

                font-size: 42px;

                font-weight: 700;

                letter-spacing: -1px;

                color: #262626;

            }


            .login-brand p {

                margin: 0 auto;

                max-width: 360px;

                color: #737373;

                font-size: 17px;

                line-height: 1.5;

            }


            /* ==================================================
               ZONE DROITE
            ================================================== */

            .login-right {

                width: 350px;

            }


            /* ==================================================
               CARD
            ================================================== */

            .login-card {

                width: 100%;

                background: #ffffff;

                border: 1px solid #dbdbdb;

                padding: 40px 40px 30px 40px;

            }


            /* ==================================================
               TITRE
            ================================================== */

            .login-title {

                text-align: center;

                font-size: 26px;

                font-weight: 700;

                margin-bottom: 30px;

                color: #262626;

            }


            /* ==================================================
               INPUT
            ================================================== */

            .login-input {

                width: 100%;

                height: 42px;

                padding: 9px 12px;

                margin-bottom: 8px;

                border: 1px solid #dbdbdb;

                border-radius: 3px;

                background: #fafafa;

                outline: none;

                font-size: 13px;

                color: #262626;

            }


            .login-input:focus {

                border-color: #a8a8a8;

                background: #ffffff;

            }


            /* ==================================================
               SELECT
            ================================================== */

            select.login-input {

                cursor: pointer;

            }


            /* ==================================================
               BOUTON LOGIN
            ================================================== */

            .login-button {

                width: 100%;

                height: 40px;

                margin-top: 10px;

                border: none;

                border-radius: 8px;

                background: #0095f6;

                color: white;

                font-size: 14px;

                font-weight: 600;

                cursor: pointer;

                transition:
                    background 0.2s ease;

            }


            .login-button:hover {

                background: #1877f2;

            }


            .login-button:active {

                transform: scale(0.99);

            }


            /* ==================================================
               DIVIDER
            ================================================== */

            .divider {

                display: flex;

                align-items: center;

                gap: 18px;

                margin: 25px 0;

                color: #737373;

                font-size: 12px;

                font-weight: 600;

            }


            .divider::before,
            .divider::after {

                content: "";

                flex: 1;

                height: 1px;

                background: #dbdbdb;

            }


            /* ==================================================
               BOUTON CREER COMPTE
            ================================================== */

            .register-button {

                width: 100%;

                height: 40px;

                border: 1px solid #0095f6;

                border-radius: 8px;

                background: #ffffff;

                color: #0095f6;

                font-size: 14px;

                font-weight: 600;

                cursor: pointer;

            }


            .register-button:hover {

                background: #f5fbff;

            }


            /* ==================================================
               MESSAGE
            ================================================== */

            .message-login {

                min-height: 20px;

                margin-top: 12px;

                text-align: center;

                font-size: 13px;

                line-height: 1.4;

            }


            .message-success {

                color: #198754;

            }


            .message-error {

                color: #dc3545;

            }


            /* ==================================================
               INFO
            ================================================== */

            .login-info {

                margin-top: 25px;

                text-align: center;

                font-size: 11px;

                color: #737373;

            }


            /* ==================================================
               REGISTER
            ================================================== */

            .register-zone {

                display: none;

            }


            .register-zone.active {

                display: block;

            }


            .login-zone.hide {

                display: none;

            }


            /* ==================================================
               LOGO PETIT REGISTER
            ================================================== */

            .register-logo {

                text-align: center;

                margin-bottom: 20px;

            }


            .register-logo img {

                width: 70px;

                height: 70px;

                object-fit: contain;

            }


            /* ==================================================
               RESPONSIVE
            ================================================== */

            @media (max-width: 768px) {

                .login-container {

                    max-width: 400px;

                }


                .login-brand {

                    display: none;

                }


                .login-right {

                    width: 100%;

                    max-width: 350px;

                }

            }


            @media (max-width: 400px) {

                .login-page {

                    padding: 10px;

                }


                .login-card {

                    padding:
                        30px 25px 25px 25px;

                }

            }

        </style>


        <!-- ==================================================
             PAGE LOGIN
        ================================================== -->

        <div class="login-page">

            <div class="login-container">


                <!-- ==================================================
                     BRAND
                ================================================== -->

                <div class="login-brand">

                    <img
                        src="Vente/images/softinfo.png"
                        class="login-logo"
                        alt="SOFTINFO"
                    >


                    <h1>
                        SOFT-VANN
                    </h1>


                    <p>

                        Sistem Entelijan Pou Jere Vant ak Stok ou.

                    </p>

                </div>


                <!-- ==================================================
                     ZONE LOGIN
                ================================================== -->

                <div class="login-right">

                    <div class="login-card">


                        <!-- ==================================================
                             CONNEXION
                        ================================================== -->

                        <div class="login-zone">


                            <div class="login-title">

                                Koneksyon!

                            </div>


                            <!-- USERNAME -->

                            <input
                                type="text"
                                id="loginUsername"
                                class="login-input"
                                placeholder="Nom Itilizate a"
                                autocomplete="username"
                            >


                            <!-- PASSWORD -->

                            <input
                                type="password"
                                id="loginPassword"
                                class="login-input"
                                placeholder="Mo Pas ou"
                                autocomplete="current-password"
                            >


                            <!-- LOGIN -->

                            <button
                                type="button"
                                id="btnLogin"
                                class="login-button"
                            >

                                Konekte

                            </button>


                            <!-- MESSAGE -->

                            <div
                                id="loginMessage"
                                class="message-login"
                            ></div>


                            <!-- DIVIDER -->

                            <div class="divider">

                                OU

                            </div>


                            <!-- REGISTER -->

                            <button
                                type="button"
                                id="btnAfficherRegister"
                                class="register-button"
                            >

                                Lreye yon Kont

                            </button>


                            <!-- INFO -->

                            <div class="login-info">

                                SOFT-VANN
                                <br>
                                Jere Vant ak Stok Ou

                            </div>


                        </div>


                        <!-- ==================================================
                             CREATION COMPTE
                        ================================================== -->

                        <div class="register-zone">


                            <div class="register-logo">

                                <img
                                    src="Vente/images/softinfo.png"
                                    alt="SOFTINFO"
                                >

                            </div>


                            <div class="login-title">

                                Créer un compte

                            </div>


                            <!-- NOM -->

                            <input
                                type="text"
                                id="registerNom"
                                class="login-input"
                                placeholder="TOut nom ou"
                                autocomplete="name"
                            >


                            <!-- USERNAME -->

                            <input
                                type="text"
                                id="registerUsername"
                                class="login-input"
                                placeholder="Nom itilizate wr"
                                autocomplete="username"
                            >


                            <!-- PASSWORD -->

                            <input
                                type="password"
                                id="registerPassword"
                                class="login-input"
                                placeholder="Mo de pas ou"
                                autocomplete="new-password"
                            >


                            <!-- ROLE -->

                            <select
                                id="registerRole"
                                class="login-input"
                            >

                                <option value="caissier">
                                    Caissier
                                </option>

                                <option value="administrateur">
                                    Administrateur
                                </option>

                            </select>


                            <!-- CREER -->

                            <button
                                type="button"
                                id="btnRegister"
                                class="login-button"
                            >

                                Kreye Kont lan

                            </button>


                            <!-- MESSAGE -->

                            <div
                                id="registerMessage"
                                class="message-login"
                            ></div>


                            <!-- DIVIDER -->

                            <div class="divider">

                                OU

                            </div>


                            <!-- RETOUR -->

                            <button
                                type="button"
                                id="btnRetourLogin"
                                class="register-button"
                            >

                                Retounen nan Paj Koneksyon an

                            </button>


                        </div>


                    </div>

                </div>

            </div>

        </div>

    `;

}


// ======================================================
// INITIALISER LOGIN
// ======================================================

export function initialiserLogin() {

    console.log(
        "🔐 INITIALISATION LOGIN..."
    );


    // ==================================================
    // CREER ADMIN PAR DEFAUT
    // ==================================================

    if (apiDisponible()) {

        preparerBaseLocale()
            .catch(erreur =>
                console.error("❌ Préparation de la base locale :", erreur)
            );

    } else {

        initialiserAdmin();

    }


    // ==================================================
    // ELEMENTS
    // ==================================================

    const loginZone =
        document.querySelector(
            ".login-zone"
        );


    const registerZone =
        document.querySelector(
            ".register-zone"
        );


    const btnAfficherRegister =
        document.querySelector(
            "#btnAfficherRegister"
        );


    const btnRetourLogin =
        document.querySelector(
            "#btnRetourLogin"
        );


    const btnLogin =
        document.querySelector(
            "#btnLogin"
        );


    const btnRegister =
        document.querySelector(
            "#btnRegister"
        );


    const loginUsername =
        document.querySelector(
            "#loginUsername"
        );


    const loginPassword =
        document.querySelector(
            "#loginPassword"
        );


    // ==================================================
    // AFFICHER CREATION COMPTE
    // ==================================================

    // Les comptes sont créés par l'administrateur (Configuration),
    // jamais depuis l'écran de connexion.
    if (btnAfficherRegister && apiDisponible()) {

        btnAfficherRegister.style.display = "none";

    }

    if (btnAfficherRegister && !apiDisponible()) {

        btnAfficherRegister.addEventListener(
            "click",
            function () {

                loginZone.classList.add(
                    "hide"
                );

                registerZone.classList.add(
                    "active"
                );

            }
        );

    }


    // ==================================================
    // RETOUR LOGIN
    // ==================================================

    if (btnRetourLogin) {

        btnRetourLogin.addEventListener(
            "click",
            function () {

                registerZone.classList.remove(
                    "active"
                );

                loginZone.classList.remove(
                    "hide"
                );


                const message =
                    document.querySelector(
                        "#loginMessage"
                    );


                if (message) {

                    message.textContent =
                        "";

                }

            }
        );

    }


    // ==================================================
    // CREER COMPTE
    // ==================================================

    if (btnRegister) {

        btnRegister.addEventListener(
            "click",
            function () {

                const nom =
                    document
                        .querySelector(
                            "#registerNom"
                        )
                        .value
                        .trim();


                const username =
                    document
                        .querySelector(
                            "#registerUsername"
                        )
                        .value
                        .trim();


                const password =
                    document
                        .querySelector(
                            "#registerPassword"
                        )
                        .value;


                const role =
                    document
                        .querySelector(
                            "#registerRole"
                        )
                        .value;


                const message =
                    document.querySelector(
                        "#registerMessage"
                    );


                // ==========================================
                // CREER COMPTE
                // ==========================================

                const resultat =
                    creerCompte({

                        nom,

                        username,

                        password,

                        role

                    });


                // ==========================================
                // SUCCES
                // ==========================================

                if (resultat.success) {

                    message.className =
                        "message-login message-success";


                    message.textContent =
                        resultat.message;


                    document.querySelector(
                        "#registerNom"
                    ).value = "";


                    document.querySelector(
                        "#registerUsername"
                    ).value = "";


                    document.querySelector(
                        "#registerPassword"
                    ).value = "";


                    setTimeout(
                        function () {

                            registerZone.classList.remove(
                                "active"
                            );

                            loginZone.classList.remove(
                                "hide"
                            );


                            document.querySelector(
                                "#loginUsername"
                            ).value =
                                username;


                            document.querySelector(
                                "#loginPassword"
                            ).value =
                                "";


                            document.querySelector(
                                "#loginPassword"
                            ).focus();


                            message.textContent =
                                "";

                        },
                        1000
                    );

                }


                // ==========================================
                // ERREUR
                // ==========================================

                else {

                    message.className =
                        "message-login message-error";


                    message.textContent =
                        resultat.message;

                }

            }
        );

    }


    // ==================================================
    // LOGIN
    // ==================================================

    if (btnLogin) {

        btnLogin.addEventListener(
            "click",
            faireLogin
        );

    }


    // ==================================================
    // ENTER USERNAME
    // ==================================================

    if (loginUsername) {

        loginUsername.addEventListener(
            "keydown",
            function (event) {

                if (
                    event.key === "Enter"
                ) {

                    loginPassword.focus();

                }

            }
        );

    }


    // ==================================================
    // ENTER PASSWORD
    // ==================================================

    if (loginPassword) {

        loginPassword.addEventListener(
            "keydown",
            function (event) {

                if (
                    event.key === "Enter"
                ) {

                    faireLogin();

                }

            }
        );

    }


    // ==================================================
    // FONCTION LOGIN
    // ==================================================

    function faireLogin() {

        const username =
            document
                .querySelector(
                    "#loginUsername"
                )
                .value
                .trim();


        const password =
            document
                .querySelector(
                    "#loginPassword"
                )
                .value;


        const message =
            document.querySelector(
                "#loginMessage"
            );


        // ==========================================
        // VALIDATION
        // ==========================================

        if (
            !username ||
            !password
        ) {

            message.className =
                "message-login message-error";


            message.textContent =
                "Veuillez remplir tous les champs.";


            return;

        }


        // ==========================================
        // AUTHENTIFICATION
        // ==========================================

        if (apiDisponible()) {

            faireLoginBase(
                username,
                password,
                message
            );

            return;

        }


        const resultat =
            authentifier(
                username,
                password
            );


        // ==========================================
        // SUCCES
        // ==========================================

        if (resultat.success) {

            message.className =
                "message-login message-success";


            message.textContent =
                "Connexion réussie...";


            setTimeout(
                function () {

                    ouvrirApplication();

                },
                500
            );

        }


        // ==========================================
        // ERREUR
        // ==========================================

        else {

            message.className =
                "message-login message-error";


            message.textContent =
                resultat.message;


            document
                .querySelector(
                    "#loginPassword"
                )
                .value = "";


            document
                .querySelector(
                    "#loginPassword"
                )
                .focus();

        }

    }

}


// ======================================================
// OUVRIR APPLICATION
// ======================================================

function ouvrirApplication() {

    console.log(
        "✅ UTILISATEUR CONNECTE"
    );


    // index.html ak menu.html toude nan rasin pwojè a
    window.location.href =
        "menu.html";

}