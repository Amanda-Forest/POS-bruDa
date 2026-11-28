// ======================================================
// posApi.js
// Pont vers la base locale SQLite (processus principal Electron).
// Si l'application tourne hors Electron (navigateur), apiDisponible() = false
// et l'ancien fonctionnement localStorage reste utilisé.
// ======================================================

export function apiDisponible() {
    return typeof window !== "undefined" && !!window.posApi;
}

// Appelle une méthode ; lève une erreur { code, message } en cas de refus.
export async function appeler(nom, ...args) {
    const reponse = await window.posApi[nom](...args);
    if (!reponse || !reponse.ok) {
        const erreur = new Error(reponse?.message || "Erreur inconnue.");
        erreur.code = reponse?.code || "ERREUR_INTERNE";
        throw erreur;
    }
    return reponse.data;
}

// Montant décimal affiché (ex. 19.99) -> centimes entiers.
export function versCentimes(valeur) {
    const n = Number(valeur);
    return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

// Quantité décimale -> millièmes entiers.
export function versMilli(valeur) {
    const n = Number(valeur);
    return Number.isFinite(n) ? Math.round(n * 1000) : 0;
}

function lireJson(cle, defaut) {
    try {
        const v = JSON.parse(localStorage.getItem(cle));
        return v ?? defaut;
    } catch {
        return defaut;
    }
}

// Données de l'ancienne version, reprises une seule fois par la base.
export function lireDonneesLocales() {
    const taux = Number(localStorage.getItem("softvann_taux_taxe"));
    return {
        produits: lireJson("softvann_products", []),
        comptes: lireJson("softvann_comptes", []),
        clients: lireJson("softvann_clients", []),
        tauxTaxePourcent: Number.isFinite(taux) && taux >= 0 ? taux : undefined
    };
}

// Après la reprise, les mots de passe ne doivent plus rester en clair dans localStorage.
export function effacerMotsDePasseLocaux() {
    const comptes = lireJson("softvann_comptes", []);
    if (!Array.isArray(comptes)) return;
    const sansMotDePasse = comptes.map(({ password, ...reste }) => reste);
    localStorage.setItem("softvann_comptes", JSON.stringify(sansMotDePasse));
}

// Construit la demande de vente à partir du panier de la caisse.
export function demandeVenteDepuisPanier(panier, { rabe = 0, taxeAppliquee = true, totalAffiche, paiements = [], clientId, client } = {}) {
    return {
        id: crypto.randomUUID(),
        clientId: client ? undefined : (clientId || undefined),
        client: client || undefined,
        remiseCentimes: versCentimes(rabe),
        taxeAppliquee,
        totalAttenduCentimes: totalAffiche === undefined ? undefined : versCentimes(totalAffiche),
        lignes: panier.map(item => ({
            produitId: item.produitId ?? item.id,
            quantiteMilli: versMilli(item.kantite ?? item.quantite ?? 1)
        })),
        paiements
    };
}
