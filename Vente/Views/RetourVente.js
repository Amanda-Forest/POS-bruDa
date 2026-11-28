// ======================================================
// RETOUR D'ARTICLES (partiel ou complet)
// La base calcule la valeur rendue, la baisse de dette (crédit)
// et le remboursement maximum. Le gestionnaire ou l'administrateur
// choisit combien rembourser selon la politique de l'entreprise.
// ======================================================

import { appeler } from "../Donnees/posApi.js";
import { notify } from "../controllers/Notifications.js";

const ID_MODAL = "modalRetourVente";

const htg = centimes =>
    (Number(centimes || 0) / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " HTG";

function echapper(texte) {
    return String(texte ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function lireJson(cle, defaut) {
    try {
        return JSON.parse(localStorage.getItem(cle)) ?? defaut;
    } catch {
        return defaut;
    }
}

// Ancien stockage (écrans pas encore migrés) : stock et reste du crédit.
function appliquerRetourLocal(transactionId, resultat) {
    const produits = lireJson("softvann_products", []);
    for (const l of resultat.lignes) {
        const p = produits.find(x => String(x.id) === String(l.produitId));
        if (p) p.kantiteStok = Number(p.kantiteStok || 0) + l.quantiteMilli / 1000;
    }
    localStorage.setItem("softvann_products", JSON.stringify(produits));

    const transactions = lireJson("softvann_transactions", []);
    const t = transactions.find(x => String(x.id) === String(transactionId));
    if (t) {
        const reduction = resultat.reductionCreditCentimes / 100;
        if (reduction > 0) {
            t.resteAPayer = Math.max(Math.round((Number(t.resteAPayer || 0) - reduction) * 100) / 100, 0);
            if ("resteKredi" in t) t.resteKredi = t.resteAPayer;
            if (t.resteAPayer === 0 && t.statut === "KREDI") t.statut = "PAYE";
        }
        t.retours = [...(t.retours || []), {
            id: resultat.retourId,
            date: new Date().toISOString(),
            valeur: resultat.valeurCentimes / 100,
            reductionCredit: reduction,
            rembourse: resultat.rembourseCentimes / 100
        }];
        localStorage.setItem("softvann_transactions", JSON.stringify(transactions));
    }
}

function modal() {
    let el = document.getElementById(ID_MODAL);
    if (el) return el;
    el = document.createElement("div");
    el.className = "modal fade";
    el.id = ID_MODAL;
    el.tabIndex = -1;
    el.innerHTML = `
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-warning">
                    <h5 class="modal-title fw-bold">RETOUR D'ARTICLES</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <p class="mb-2" id="retourEntete"></p>
                    <table class="table table-sm align-middle">
                        <thead><tr><th>Article</th><th>Vendu</th><th>Déjà rendu</th><th style="width:130px">À rendre</th></tr></thead>
                        <tbody id="retourLignes"></tbody>
                    </table>
                    <div class="row g-2">
                        <div class="col-md-6">
                            <label class="form-label fw-bold" for="retourMotif">Motif (obligatoire)</label>
                            <input class="form-control" id="retourMotif" placeholder="Ex. article abîmé">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-bold" for="retourRembourse">Montant remboursé (HTG)</label>
                            <input class="form-control" id="retourRembourse" type="number" min="0" step="0.01">
                        </div>
                    </div>
                    <div class="alert alert-light border mt-3 mb-0" id="retourResume">Choisissez les quantités à rendre.</div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">ANULER</button>
                    <button type="button" class="btn btn-warning fw-bold" id="confirmerRetour">CONFIRMER LE RETOUR</button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(el);
    return el;
}

function lignesDemandees() {
    return [...document.querySelectorAll("#retourLignes input[data-ligne]")]
        .map(input => ({ ligneVenteId: input.dataset.ligne, quantiteMilli: Math.round(Number(input.value || 0) * 1000) }))
        .filter(l => l.quantiteMilli > 0);
}

export async function ouvrirModalRetour(transaction, apresRetour) {
    if (!transaction?.venteId) {
        notify.error("Cette vente n'est pas encore dans la base : retour impossible.");
        return;
    }

    let vente;
    try {
        vente = await appeler("lireVente", transaction.venteId);
    } catch (erreur) {
        notify.error(erreur.message);
        return;
    }
    if (!vente || vente.statut !== "VALIDEE") {
        notify.error("Cette vente est annulée : retour impossible.");
        return;
    }

    const el = modal();
    const idRetour = crypto.randomUUID();
    let apercu = null;

    el.querySelector("#retourEntete").innerHTML =
        `Vente <strong>${echapper(vente.numero)}</strong> — total ${htg(vente.total_centimes)}` +
        (vente.reste_du_centimes > 0 ? ` — reste dû ${htg(vente.reste_du_centimes)}` : "");
    el.querySelector("#retourLignes").innerHTML = vente.lignes.map(l => {
        const max = (l.quantite_milli - l.quantite_rendue_milli) / 1000;
        return `<tr>
            <td>${echapper(l.nom)}</td>
            <td>${l.quantite_milli / 1000}</td>
            <td>${l.quantite_rendue_milli / 1000}</td>
            <td><input class="form-control form-control-sm" type="number" min="0" max="${max}" step="1" value="0"
                 data-ligne="${echapper(l.id)}" ${max <= 0 ? "disabled" : ""}></td>
        </tr>`;
    }).join("");
    el.querySelector("#retourMotif").value = "";
    const champRembourse = el.querySelector("#retourRembourse");
    champRembourse.value = "";
    const resume = el.querySelector("#retourResume");
    resume.className = "alert alert-light border mt-3 mb-0";
    resume.textContent = "Choisissez les quantités à rendre.";

    async function recalculer() {
        const lignes = lignesDemandees();
        apercu = null;
        if (lignes.length === 0) {
            resume.className = "alert alert-light border mt-3 mb-0";
            resume.textContent = "Choisissez les quantités à rendre.";
            champRembourse.value = "";
            return;
        }
        try {
            apercu = await appeler("apercuRetour", { venteId: vente.id, lignes });
            champRembourse.max = apercu.remboursableMaxCentimes / 100;
            champRembourse.value = (apercu.remboursableMaxCentimes / 100).toFixed(2);
            resume.className = "alert alert-info mt-3 mb-0";
            resume.innerHTML =
                `Valeur rendue : <strong>${htg(apercu.valeurCentimes)}</strong>` +
                (apercu.reductionCreditCentimes > 0 ? `<br>Baisse de la dette du client : <strong>${htg(apercu.reductionCreditCentimes)}</strong>` : "") +
                `<br>Remboursement maximum : <strong>${htg(apercu.remboursableMaxCentimes)}</strong>`;
        } catch (erreur) {
            resume.className = "alert alert-danger mt-3 mb-0";
            resume.textContent = erreur.message;
        }
    }

    el.querySelectorAll("#retourLignes input[data-ligne]").forEach(i => i.addEventListener("input", recalculer));

    const bouton = el.querySelector("#confirmerRetour");
    bouton.disabled = false;
    bouton.onclick = async () => {
        const motif = el.querySelector("#retourMotif").value.trim();
        const lignes = lignesDemandees();
        if (lignes.length === 0) return notify.error("Choisissez au moins un article à rendre.");
        if (!motif) return notify.error("Le motif du retour est obligatoire.");
        const rembourse = Math.round(Number(champRembourse.value || 0) * 100);
        if (!Number.isFinite(rembourse) || rembourse < 0) return notify.error("Montant remboursé invalide.");

        bouton.disabled = true;
        try {
            const resultat = await appeler("enregistrerRetour", {
                id: idRetour, venteId: vente.id, motif, lignes, rembourseCentimes: rembourse
            });
            appliquerRetourLocal(transaction.id, resultat);
            notify.success(
                `Retour enregistré. Remboursé : ${htg(resultat.rembourseCentimes)}` +
                (resultat.reductionCreditCentimes > 0 ? ` ; dette réduite de ${htg(resultat.reductionCreditCentimes)}` : "")
            );
            bootstrap.Modal.getOrCreateInstance(el).hide();
            if (typeof apresRetour === "function") apresRetour();
        } catch (erreur) {
            notify.error(erreur.message);
            bouton.disabled = false;
        }
    };

    bootstrap.Modal.getOrCreateInstance(el).show();
}
