// ======================================================
// RAPPORTS LUS DANS LA BASE LOCALE
// Remplacent le contenu calculé depuis l'ancien stockage
// (Rapo = entrées de stock ; RapoStock = état et historique).
// ======================================================

import { apiDisponible, appeler } from "../Donnees/posApi.js";

const htg = c => (Number(c || 0) / 100).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " HTG";
const qte = m => Number(m || 0) / 1000;
const date = iso => iso ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "-";
const echapper = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const BADGES = {
    ENTREE: ["bg-success", "ENTRÉE"],
    VENTE: ["bg-danger", "VENTE"],
    RETOUR: ["bg-primary", "RETOUR"],
    AJUSTEMENT: ["bg-warning text-dark", "AJUSTEMENT"]
};

function badge(type) {
    const [classe, texte] = BADGES[type] || ["bg-secondary", type];
    return `<span class="badge ${classe}">${echapper(texte)}</span>`;
}

// Historique de l'ancienne version (avant la mise en service de la base) :
// il n'a pas été repris mouvement par mouvement, on l'affiche à la suite.
async function anciensMouvements(filtre) {
    let miseEnService = null;
    try {
        miseEnService = (await appeler("lireConfiguration")).miseEnService;
    } catch {
        return [];
    }
    if (!miseEnService) return [];
    let liste = [];
    try {
        liste = JSON.parse(localStorage.getItem("stockMouvements")) || [];
    } catch {
        liste = [];
    }
    const TYPES = { ADD_STOCK: "ENTREE", ENTREE: "ENTREE", SALE: "VENTE", SORTIE: "VENTE", VENTE: "VENTE",
        RETURN: "RETOUR", VOID_VENTE: "RETOUR", ADJUSTMENT: "AJUSTEMENT", REMOVE_STOCK: "AJUSTEMENT" };
    return (Array.isArray(liste) ? liste : [])
        .filter(m => m && m.date && new Date(m.date).toISOString() < miseEnService)
        .map(m => {
            const type = TYPES[String(m.type || "").toUpperCase()] || String(m.type || "-");
            const brut = Math.abs(Number(m.quantite ?? m.quantity ?? 0));
            const signe = type === "VENTE" || String(m.type).toUpperCase() === "REMOVE_STOCK" ? -1 : 1;
            return {
                id: String(m.id || ""), type, quantite_milli: Math.round(signe * brut * 1000),
                stock_avant_milli: Math.round(Number(m.ancienStock ?? m.stockAvant ?? 0) * 1000),
                stock_apres_milli: Math.round(Number(m.nouveauStock ?? m.stockApres ?? 0) * 1000),
                nom: m.deskripsyon || m.description || "-", reference: m.kod || "-",
                motif: (m.motif || m.raison || "") + " (ancienne version)", cree_le: new Date(m.date).toISOString()
            };
        })
        .filter(filtre || (() => true))
        .sort((a, b) => b.cree_le.localeCompare(a.cree_le));
}

function vide(colonnes, texte) {
    return `<tr><td colspan="${colonnes}" class="text-center text-muted py-4">${texte}</td></tr>`;
}

// Page « Rapo » : ajouts de stock.
export async function remplirRapoDepuisBase() {
    const tbody = document.querySelector("#tableRapo");
    if (!tbody || !apiDisponible()) return false;
    try {
        const entrees = [
            ...await appeler("mouvementsStock", { types: ["ENTREE"] }),
            ...await anciensMouvements(m => m.type === "ENTREE")
        ];
        tbody.innerHTML = entrees.length === 0
            ? vide(8, "Aucun ajout de stock enregistré.")
            : entrees.map(m => `
                <tr>
                    <td><small>${echapper(String(m.id).slice(0, 8))}</small></td>
                    <td><span class="badge bg-success">AJOUT STOCK</span></td>
                    <td><strong class="text-success">+ ${qte(m.quantite_milli)}</strong></td>
                    <td>${echapper(m.nom)}</td>
                    <td>${qte(m.stock_avant_milli)}</td>
                    <td>${qte(m.stock_apres_milli)}</td>
                    <td>${echapper(m.reference)}</td>
                    <td>${date(m.cree_le)}</td>
                </tr>`).join("");
        tbody.dataset.source = "base";
        const compteur = document.querySelector("#compteurAjoutStock");
        if (compteur) compteur.textContent = `${entrees.length} Ajout Stock`;
        return true;
    } catch (erreur) {
        console.warn("⚠️ Rapo (base) :", erreur.message);
        return false;
    }
}

// Page « Rapo stock » : stock actuel, historique et totaux.
export async function remplirRapoStockDepuisBase() {
    if (!apiDisponible()) return false;
    try {
        const [stock, recents, anciens] = await Promise.all([
            appeler("etatStock"),
            appeler("mouvementsStock", { limite: 1000 }),
            anciensMouvements()
        ]);
        const mouvements = [...recents, ...anciens];

        const tableStock = document.querySelector("#tableStockActuel");
        if (tableStock) {
            tableStock.innerHTML = stock.length === 0
                ? vide(6, "Aucun produit.")
                : stock.map((p, i) => {
                    const alerte = p.quantite_milli <= 0 ? "text-danger" : p.quantite_milli <= p.seuil_alerte_milli ? "text-warning" : "text-success";
                    return `
                    <tr>
                        <td>${i + 1}</td>
                        <td><span class="badge bg-dark">${echapper(p.reference)}</span></td>
                        <td class="fw-bold">${echapper(p.nom)}</td>
                        <td>${htg(p.prix_vente_centimes)}</td>
                        <td><span class="fw-bold ${alerte}">${qte(p.quantite_milli)}</span></td>
                        <td class="fw-bold">${htg(p.valeur_vente_centimes)}</td>
                    </tr>`;
                }).join("");
            tableStock.dataset.source = "base";
        }

        const tableHisto = document.querySelector("#tableHistoriqueStock");
        if (tableHisto) {
            tableHisto.innerHTML = mouvements.length === 0
                ? vide(8, "Aucun mouvement de stock.")
                : mouvements.map(m => `
                    <tr>
                        <td>${date(m.cree_le)}</td>
                        <td>${echapper(m.reference)}</td>
                        <td class="fw-bold">${echapper(m.nom)}</td>
                        <td>${badge(m.type)}</td>
                        <td class="fw-bold ${m.quantite_milli >= 0 ? "text-success" : "text-danger"}">${m.quantite_milli >= 0 ? "+" : ""}${qte(m.quantite_milli)}</td>
                        <td>${qte(m.stock_avant_milli)}</td>
                        <td>${qte(m.stock_apres_milli)}</td>
                        <td>${echapper(m.motif || "-")}</td>
                    </tr>`).join("");
            tableHisto.dataset.source = "base";
        }

        const ecrire = (id, valeur) => { const el = document.querySelector(id); if (el) el.textContent = valeur; };
        ecrire("#totalProduitsStock", stock.length);
        ecrire("#totalQuantiteStock", stock.reduce((t, p) => t + Math.max(p.quantite_milli, 0), 0) / 1000);
        ecrire("#totalEntreesStock", mouvements.filter(m => m.quantite_milli > 0).reduce((t, m) => t + m.quantite_milli, 0) / 1000);
        ecrire("#totalSortiesStock", mouvements.filter(m => m.quantite_milli < 0).reduce((t, m) => t - m.quantite_milli, 0) / 1000);
        return true;
    } catch (erreur) {
        console.warn("⚠️ Rapo stock (base) :", erreur.message);
        return false;
    }
}
