// ======================================================
// VENTES LUES DANS LA BASE LOCALE, AU FORMAT DES ANCIENS ÉCRANS
// Montants, statuts, clients, paiements : base (source de vérité).
// L'ancienne transaction correspondante garde son identifiant pour
// les actions des écrans (VOIR, VOID, RETOUR, PEYE).
// Les anciennes ventes annulées avant la mise à jour (absentes de la
// base) restent affichées pour l'historique.
// ======================================================

import { apiDisponible, appeler } from "./posApi.js";
import { getTransactions } from "./Storage.js";

let cache = null;

function ventesVersLigne(v, ancienne) {
    let statut;
    if (v.statut === "ANNULEE") statut = "VOID";
    else if (v.reste_du_centimes > 0) statut = "KREDI";
    else if (v.client_nom) statut = "PAYE";          // crédit soldé
    else statut = ancienne?.statut && !["VOID", "KREDI", "PAYE"].includes(ancienne.statut) ? ancienne.statut : "PAYEE";
    return {
        ...(ancienne || {}),
        id: ancienne?.id ?? v.id,
        venteId: v.id,
        numero: ancienne?.numero || v.numero,
        numeroBase: v.numero,
        date: v.cree_le,
        statut,
        paiement: v.client_nom ? "KREDI" : (ancienne?.paiement || "ESPECES"),
        total: v.total_centimes / 100,
        montantPaye: v.paye_centimes / 100,
        resteAPayer: v.reste_du_centimes / 100,
        resteKredi: v.reste_du_centimes / 100,
        retoursMontant: v.retours_centimes / 100,
        client: v.client_nom
            ? { ...(ancienne?.client || {}), nom: v.client_nom, telephone: v.client_telephone }
            : ancienne?.client,
        voidDate: v.annulee_le || ancienne?.voidDate,
        voidRaison: v.motif_annulation || ancienne?.voidRaison
    };
}

// Liste fusionnée, du plus ancien au plus récent (ordre des anciens écrans).
export async function chargerTransactionsBase() {
    if (!apiDisponible()) {
        cache = null;
        return getTransactions();
    }
    const ventes = await appeler("listerVentes", { limite: 2000 });
    const anciennes = Array.isArray(getTransactions()) ? getTransactions() : [];
    const parVente = new Map(anciennes.map(t => [String(t.venteId || t.id), t]));
    const vues = new Set();
    const lignes = ventes.map(v => {
        const ancienne = parVente.get(String(v.id));
        if (ancienne) vues.add(ancienne);
        return ventesVersLigne(v, ancienne);
    });
    for (const t of anciennes) {
        if (!vues.has(t) && !t.venteId) lignes.push(t);
    }
    lignes.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    cache = lignes;
    return lignes;
}

// Version immédiate : dernière liste chargée depuis la base, sinon ancien stockage.
export function transactionsCourantes() {
    return cache ?? getTransactions();
}

export function trouverTransaction(id) {
    return transactionsCourantes().find(t => String(t.id).trim() === String(id).trim());
}

// Historique d'une vente à crédit : paiements et retours qui ont baissé la dette,
// avec le solde avant et après chaque opération.
export async function historiqueCredit(venteId) {
    const v = await appeler("lireVente", venteId);
    const evenements = [
        ...v.paiements.map(p => ({ date: p.cree_le, montant: p.montant_htg_centimes, type: p.mode === "REPRISE" ? "REPRISE" : "PAIEMENT" })),
        ...v.retours.filter(r => r.reduction_credit_centimes > 0)
            .map(r => ({ date: r.cree_le, montant: r.reduction_credit_centimes, type: "RETOUR" }))
    ].sort((a, b) => a.date.localeCompare(b.date));
    let solde = v.total_centimes;
    return evenements.map(e => {
        const avant = solde;
        solde -= e.montant;
        return { date: e.date, type: e.type, montant: e.montant / 100, ancienBalance: avant / 100, nouveauBalance: solde / 100 };
    });
}
