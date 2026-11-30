// ======================================================
// SYNCHRONISATION AVEC LE SERVEUR
// Pastille en bas de l'écran : état de l'envoi des ventes.
// Un clic ouvre la configuration (adresse du serveur, jeton de la caisse : administrateur).
// Après chaque synchro, le stock affiché par les écrans (ancien stockage) est remis à jour
// avec le stock du magasin connu par la base (stock du serveur + ventes pas encore envoyées).
// ======================================================

import { apiDisponible, appeler } from "../Donnees/posApi.js";
import { notify } from "../controllers/Notifications.js";

const INTERVALLE_MS = 20_000;
let dernierSuccesVu = null;
let etatCourant = null;

function echapper(texte) {
    return String(texte ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function heure(iso) {
    return iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "jamais";
}

function lireJson(cle, defaut) {
    try {
        return JSON.parse(localStorage.getItem(cle)) ?? defaut;
    } catch {
        return defaut;
    }
}

// Ancien stockage : stock et identifiants des produits alignés sur la base.
export async function rafraichirProduitsLocaux() {
    const base = await appeler("stockPourCaisse");
    const produits = lireJson("softvann_products", []);
    const parId = new Map(produits.map(p => [String(p.id), p]));
    const parCode = new Map(produits.filter(p => p.kod).map(p => [String(p.kod), p]));
    let change = false;
    for (const b of base) {
        const p = parId.get(String(b.id)) || (b.reference ? parCode.get(String(b.reference)) : undefined);
        const quantite = b.quantite_milli / 1000;
        if (p) {
            // Produit relié au catalogue du serveur (même code) : il prend l'identifiant de la base.
            if (String(p.id) !== String(b.id)) { p.id = b.id; change = true; }
            if (Number(p.kantiteStok) !== quantite) { p.kantiteStok = quantite; change = true; }
        } else {
            // Produit créé sur une autre caisse.
            produits.push({
                id: b.id, kod: b.reference, deskripsyon: b.nom,
                prixVente: b.prix_vente_centimes / 100, prixAchat: b.cout_achat_centimes / 100,
                kantiteStok: quantite, stockMinimum: b.seuil_alerte_milli / 1000
            });
            change = true;
        }
    }
    if (change) {
        localStorage.setItem("softvann_products", JSON.stringify(produits));
        window.dispatchEvent(new CustomEvent("softvann:stock-mis-a-jour"));
    }
    return change;
}

function pastille() {
    let el = document.getElementById("pastilleSynchro");
    if (el) return el;
    el = document.createElement("button");
    el.type = "button";
    el.id = "pastilleSynchro";
    el.className = "btn btn-sm btn-light border shadow-sm";
    el.addEventListener("click", ouvrirModal);
    // Dans l'en-tête, à côté du bouton de déconnexion ; sinon en bas à droite, au-dessus de tout.
    const deconnexion = document.getElementById("btnDeconnexion");
    if (deconnexion) {
        el.style.cssText = "font-size:12px;border-radius:999px;margin-right:8px;white-space:nowrap;";
        deconnexion.parentElement.insertBefore(el, deconnexion);
    } else {
        el.style.cssText = "position:fixed;right:12px;bottom:90px;z-index:1100;font-size:12px;border-radius:999px;";
        document.body.appendChild(el);
    }
    return el;
}

function afficher(etat) {
    etatCourant = etat;
    const el = pastille();
    const s = etat.serveur;
    let couleur = "#6c757d", texte = "Serveur non configuré";
    if (s.configure) {
        if (s.derniereErreur) {
            couleur = "#dc3545";
            texte = `Hors ligne · ${etat.operationsEnAttente} en attente`;
        } else if (etat.operationsEnAttente > 0) {
            couleur = "#fd7e14";
            texte = `Envoi · ${etat.operationsEnAttente} en attente`;
        } else {
            couleur = "#198754";
            texte = "Synchronisé";
        }
    }
    el.innerHTML = `<span style="color:${couleur}">●</span> ${echapper(texte)}`;
    el.title = s.configure ? `Dernière synchro réussie : ${heure(s.dernierSucces)}` : "Cliquer pour configurer";
}

async function actualiser() {
    let etat;
    try {
        etat = await appeler("etatSynchro");
    } catch {
        return; // pas connecté : rien à afficher
    }
    afficher(etat);
    const succes = etat.serveur.dernierSucces;
    if (etat.serveur.configure && succes && succes !== dernierSuccesVu) {
        dernierSuccesVu = succes;
        try {
            await rafraichirProduitsLocaux();
        } catch (e) {
            console.warn("⚠️ Stock du serveur :", e.message);
        }
    }
}

function modal() {
    let el = document.getElementById("modalSynchro");
    if (el) return el;
    el = document.createElement("div");
    el.className = "modal fade";
    el.id = "modalSynchro";
    el.tabIndex = -1;
    el.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header"><h5 class="modal-title fw-bold">SERVEUR ET SYNCHRONISATION</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
                <div class="modal-body">
                    <div id="synchroEtat" class="small mb-3"></div>
                    <div id="synchroConfig">
                        <label class="form-label fw-bold" for="synchroUrl">Adresse du serveur</label>
                        <input class="form-control mb-1" id="synchroUrl" placeholder="https://monserveur.com ou http://192.168.1.10:8080">
                        <div class="form-text mb-2">En ligne, ou l'ordinateur serveur du magasin.</div>
                        <label class="form-label fw-bold" for="synchroJeton">Jeton de cette caisse</label>
                        <input class="form-control mb-1" id="synchroJeton" type="password" autocomplete="off"
                               placeholder="Laisser vide pour garder le jeton actuel">
                        <div class="form-text mb-2">Affiché par le serveur quand on ajoute la caisse.</div>
                        <label class="form-label fw-bold" for="synchroCodeCaisse">Code de la caisse</label>
                        <input class="form-control mb-1" id="synchroCodeCaisse" maxlength="6" placeholder="C1">
                        <div class="form-text">Différent pour chaque caisse (C1, C2...) : il apparaît sur les reçus.</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline-primary" id="synchroMaintenant">SYNCHRONISER MAINTENANT</button>
                    <button type="button" class="btn btn-primary fw-bold" id="synchroEnregistrer">ENREGISTRER</button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(el);
    el.querySelector("#synchroMaintenant").addEventListener("click", async e => {
        e.target.disabled = true;
        try {
            const r = await appeler("synchroniserMaintenant");
            notify.success(`Synchronisé : ${r.envoyees} opération(s) envoyée(s).` +
                (r.produitsAjoutes ? ` ${r.produitsAjoutes} produit(s) reçu(s).` : ""));
        } catch (erreur) {
            notify.error(erreur.message);
        }
        e.target.disabled = false;
        await actualiser();
        remplirModal();
    });
    el.querySelector("#synchroEnregistrer").addEventListener("click", enregistrer);
    return el;
}

async function remplirModal() {
    const el = modal();
    const etat = etatCourant;
    if (!etat) return;
    const s = etat.serveur;
    el.querySelector("#synchroEtat").innerHTML = s.configure
        ? `Serveur : <strong>${echapper(s.url)}</strong><br>
           Dernière synchro réussie : <strong>${heure(s.dernierSucces)}</strong><br>
           Opérations en attente d'envoi : <strong>${etat.operationsEnAttente}</strong>` +
          (etat.operationsRefusees ? `<br><span class="text-danger">Refusées par le serveur : ${etat.operationsRefusees}</span>` : "") +
          (s.derniereErreur ? `<br><span class="text-danger">${echapper(s.derniereErreur.message)}</span>` : "") +
          (s.produitsIgnores.length ? `<br><span class="text-warning">Produits du serveur non ajoutés (même code, autre produit) : ${
              s.produitsIgnores.map(p => echapper(p.reference)).join(", ")}</span>` : "")
        : "Aucun serveur configuré : les ventes restent sur cette caisse et partiront dès qu'il le sera.";
    const config = await appeler("lireConfiguration").catch(() => null);
    const utilisateur = await appeler("utilisateurConnecte").catch(() => null);
    const admin = utilisateur?.role === "administrateur";
    el.querySelector("#synchroConfig").style.display = admin ? "" : "none";
    el.querySelector("#synchroEnregistrer").style.display = admin ? "" : "none";
    el.querySelector("#synchroUrl").value = s.url || "";
    el.querySelector("#synchroJeton").value = "";
    el.querySelector("#synchroCodeCaisse").value = config?.caisseCode || "";
}

async function enregistrer() {
    const el = modal();
    const url = el.querySelector("#synchroUrl").value.trim();
    const jeton = el.querySelector("#synchroJeton").value.trim();
    const code = el.querySelector("#synchroCodeCaisse").value.trim().toUpperCase();
    try {
        if (code) await appeler("modifierConfiguration", { caisse_code: code });
        if (url && (jeton || !etatCourant?.serveur.configure)) {
            await appeler("configurerServeur", { url, jeton });
        } else if (url && url !== etatCourant?.serveur.url) {
            return notify.error("Pour changer d'adresse, saisissez aussi le jeton de la caisse.");
        }
        notify.success("Configuration enregistrée.");
        bootstrap.Modal.getOrCreateInstance(el).hide();
        setTimeout(actualiser, 1500);
    } catch (erreur) {
        notify.error(erreur.message);
    }
}

async function ouvrirModal() {
    const el = modal();
    await remplirModal();
    bootstrap.Modal.getOrCreateInstance(el).show();
}

export function demarrerSynchroServeur() {
    if (!apiDisponible()) return;
    actualiser();
    setInterval(actualiser, INTERVALLE_MS);
}
