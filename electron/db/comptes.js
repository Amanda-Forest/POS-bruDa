"use strict";
// Comptes utilisateurs : mots de passe hachés (scrypt, sel aléatoire), connexion, audit.

const { randomUUID, randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");
const { transaction } = require("./database");
const { ErreurMetier } = require("./montants");

const ROLES = new Set(["administrateur", "gestionnaire", "caissier"]);
const SCRYPT = { N: 16384, r: 8, p: 1, longueur: 64 };
const MDP_MIN = 6;

function maintenant() {
  return new Date().toISOString();
}

function hacherMotDePasse(motDePasse) {
  const sel = randomBytes(16);
  const hash = scryptSync(String(motDePasse), sel, SCRYPT.longueur, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, sel.toString("base64"), hash.toString("base64")].join("$");
}

function verifierMotDePasse(motDePasse, stocke) {
  const parties = String(stocke || "").split("$");
  if (parties.length !== 6 || parties[0] !== "scrypt") return false;
  const [, N, r, p, selB64, hashB64] = parties;
  const attendu = Buffer.from(hashB64, "base64");
  const calcule = scryptSync(String(motDePasse), Buffer.from(selB64, "base64"), attendu.length,
    { N: Number(N), r: Number(r), p: Number(p) });
  return calcule.length === attendu.length && timingSafeEqual(calcule, attendu);
}

function journaliser(db, action, utilisateurId, details) {
  db.prepare("INSERT INTO journal_audit (id, action, utilisateur_id, details, cree_le) VALUES (?,?,?,?,?)")
    .run(randomUUID(), action, utilisateurId ?? null, details ? JSON.stringify(details) : null, maintenant());
}

function versPublic(c) {
  return { id: c.id, nom: c.nom, username: c.username, role: c.role, doitChangerMotDePasse: !!c.doit_changer_mdp };
}

function nombreComptes(db) {
  return db.prepare("SELECT COUNT(*) AS n FROM comptes").get().n;
}

// Insertion sans contrôle de rôle : réservé à l'initialisation et à l'import.
function insererCompte(db, { id, nom, username, motDePasse, role, doitChanger = false }) {
  if (!nom || !username || !motDePasse) {
    throw new ErreurMetier("CHAMPS_MANQUANTS", "Nom, identifiant et mot de passe sont obligatoires.");
  }
  if (!ROLES.has(role)) throw new ErreurMetier("ROLE_INVALIDE", `Rôle inconnu : ${role}`);
  if (String(motDePasse).length < MDP_MIN && !doitChanger) {
    throw new ErreurMetier("MDP_TROP_COURT", `Le mot de passe doit contenir au moins ${MDP_MIN} caractères.`);
  }
  if (db.prepare("SELECT 1 FROM comptes WHERE username = ?").get(String(username).trim())) {
    throw new ErreurMetier("USERNAME_PRIS", "Ce nom d'utilisateur existe déjà.");
  }
  const compteId = id || randomUUID();
  const t = maintenant();
  db.prepare(
    `INSERT INTO comptes (id, nom, username, mot_de_passe_hash, role, doit_changer_mdp, cree_le, modifie_le)
     VALUES (?,?,?,?,?,?,?,?)`
  ).run(compteId, String(nom).trim(), String(username).trim(), hacherMotDePasse(motDePasse),
        role, doitChanger ? 1 : 0, t, t);
  return compteId;
}

// Création par un administrateur.
function creerCompte(db, acteur, donnees) {
  if (!acteur || acteur.role !== "administrateur") {
    throw new ErreurMetier("PERMISSION_REFUSEE", "Seul un administrateur peut créer un compte.");
  }
  const role = donnees.role || "caissier";
  return transaction(db, () => {
    const id = insererCompte(db, { ...donnees, role });
    journaliser(db, "COMPTE_CREE", acteur.id, { compteId: id, role });
    return id;
  });
}

// Premier démarrage sans aucun compte : admin/admin123 avec changement obligatoire.
function initialiserAdmin(db) {
  if (nombreComptes(db) > 0) return null;
  return transaction(db, () => {
    const id = insererCompte(db, { nom: "Administrateur", username: "admin", motDePasse: "admin123",
      role: "administrateur", doitChanger: true });
    journaliser(db, "ADMIN_INITIAL_CREE", null, { compteId: id });
    return id;
  });
}

const HASH_FACTICE = hacherMotDePasse("compte-inexistant");

function connexion(db, username, motDePasse) {
  const compte = db.prepare("SELECT * FROM comptes WHERE username = ?").get(String(username || "").trim());
  // Vérification factice si le compte n'existe pas : même temps de réponse.
  const ok = compte
    ? verifierMotDePasse(motDePasse, compte.mot_de_passe_hash)
    : (verifierMotDePasse(motDePasse, HASH_FACTICE), false);
  if (!ok || !compte.actif) {
    journaliser(db, "CONNEXION_ECHEC", compte ? compte.id : null, { username: String(username || "") });
    throw new ErreurMetier("IDENTIFIANTS_INVALIDES", "Nom d'utilisateur ou mot de passe incorrect.");
  }
  journaliser(db, "CONNEXION", compte.id, null);
  return versPublic(compte);
}

function changerMotDePasse(db, utilisateur, ancien, nouveau) {
  if (!utilisateur) throw new ErreurMetier("NON_CONNECTE", "Aucun utilisateur connecté.");
  if (String(nouveau || "").length < MDP_MIN) {
    throw new ErreurMetier("MDP_TROP_COURT", `Le mot de passe doit contenir au moins ${MDP_MIN} caractères.`);
  }
  const compte = db.prepare("SELECT * FROM comptes WHERE id = ?").get(utilisateur.id);
  if (!compte || !verifierMotDePasse(ancien, compte.mot_de_passe_hash)) {
    throw new ErreurMetier("IDENTIFIANTS_INVALIDES", "Ancien mot de passe incorrect.");
  }
  transaction(db, () => {
    db.prepare("UPDATE comptes SET mot_de_passe_hash = ?, doit_changer_mdp = 0, modifie_le = ? WHERE id = ?")
      .run(hacherMotDePasse(nouveau), maintenant(), compte.id);
    journaliser(db, "MDP_CHANGE", compte.id, null);
  });
  return versPublic({ ...compte, doit_changer_mdp: 0 });
}

function listerComptes(db, acteur) {
  if (!acteur || acteur.role !== "administrateur") {
    throw new ErreurMetier("PERMISSION_REFUSEE", "Seul un administrateur peut voir les comptes.");
  }
  return db.prepare("SELECT * FROM comptes ORDER BY nom").all().map(versPublic);
}

function exigerAdmin(acteur, action) {
  if (!acteur || acteur.role !== "administrateur") {
    throw new ErreurMetier("PERMISSION_REFUSEE", `Seul un administrateur peut ${action}.`);
  }
}

function lireCompte(db, id) {
  const compte = db.prepare("SELECT * FROM comptes WHERE id = ?").get(id);
  if (!compte) throw new ErreurMetier("COMPTE_INCONNU", "Utilisateur introuvable.");
  return compte;
}

function adminsActifs(db) {
  return db.prepare("SELECT COUNT(*) AS n FROM comptes WHERE role = 'administrateur' AND actif = 1").get().n;
}

// L'administrateur fixe un mot de passe provisoire ; l'utilisateur devra le changer.
function reinitialiserMotDePasse(db, acteur, compteId, nouveau) {
  exigerAdmin(acteur, "réinitialiser un mot de passe");
  if (String(nouveau || "").length < MDP_MIN) {
    throw new ErreurMetier("MDP_TROP_COURT", `Le mot de passe doit contenir au moins ${MDP_MIN} caractères.`);
  }
  const compte = lireCompte(db, compteId);
  transaction(db, () => {
    db.prepare("UPDATE comptes SET mot_de_passe_hash = ?, doit_changer_mdp = ?, modifie_le = ? WHERE id = ?")
      .run(hacherMotDePasse(nouveau), compte.id === acteur.id ? 0 : 1, maintenant(), compte.id);
    journaliser(db, "MDP_REINITIALISE", acteur.id, { compteId: compte.id });
  });
  return true;
}

function changerRole(db, acteur, compteId, role) {
  exigerAdmin(acteur, "changer un rôle");
  if (!ROLES.has(role)) throw new ErreurMetier("ROLE_INVALIDE", `Rôle inconnu : ${role}`);
  const compte = lireCompte(db, compteId);
  if (compte.role === "administrateur" && role !== "administrateur" && compte.actif && adminsActifs(db) <= 1) {
    throw new ErreurMetier("DERNIER_ADMIN", "Il doit rester au moins un administrateur.");
  }
  transaction(db, () => {
    db.prepare("UPDATE comptes SET role = ?, modifie_le = ? WHERE id = ?").run(role, maintenant(), compte.id);
    journaliser(db, "ROLE_CHANGE", acteur.id, { compteId: compte.id, avant: compte.role, apres: role });
  });
  return true;
}

// Un compte n'est jamais effacé (les ventes gardent leur vendeur) : il est désactivé.
function desactiverCompte(db, acteur, compteId) {
  exigerAdmin(acteur, "retirer un utilisateur");
  const compte = lireCompte(db, compteId);
  if (compte.id === acteur.id) throw new ErreurMetier("SOI_MEME", "Vous ne pouvez pas retirer votre propre compte.");
  if (compte.role === "administrateur" && compte.actif && adminsActifs(db) <= 1) {
    throw new ErreurMetier("DERNIER_ADMIN", "Il doit rester au moins un administrateur.");
  }
  transaction(db, () => {
    db.prepare("UPDATE comptes SET actif = 0, modifie_le = ? WHERE id = ?").run(maintenant(), compte.id);
    journaliser(db, "COMPTE_DESACTIVE", acteur.id, { compteId: compte.id });
  });
  return true;
}

module.exports = {
  hacherMotDePasse, verifierMotDePasse, insererCompte, creerCompte, initialiserAdmin, connexion,
  changerMotDePasse, listerComptes, journaliser, nombreComptes,
  reinitialiserMotDePasse, changerRole, desactiverCompte,
};
