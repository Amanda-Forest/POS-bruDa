"use strict";
// Clients (surtout pour le crédit). Un client est reconnu par son téléphone,
// sinon par son nom. Il n'est jamais effacé : ses ventes gardent le lien.

const { randomUUID } = require("node:crypto");
const { ErreurMetier } = require("./montants");

function maintenant() {
  return new Date().toISOString();
}

// Garde seulement les chiffres : "+509 3700-0000" et "50937000000" désignent le même client.
function normaliserTelephone(t) {
  return String(t ?? "").replace(/\D/g, "");
}

function versPublic(c) {
  return c ? { id: c.id, nom: c.nom, telephone: c.telephone, creeLe: c.cree_le } : null;
}

function lireClient(db, id) {
  return versPublic(db.prepare("SELECT * FROM clients WHERE id = ?").get(id));
}

// À appeler à l'intérieur d'une transaction. Renvoie le client existant ou le crée.
function trouverOuCreerClient(db, { id, nom, telephone } = {}, ajouterOutbox) {
  if (id) {
    const parId = db.prepare("SELECT * FROM clients WHERE id = ?").get(id);
    if (parId) return versPublic(parId);
  }
  const nomPropre = String(nom ?? "").trim().replace(/\s+/g, " ");
  const tel = normaliserTelephone(telephone);
  if (!nomPropre) throw new ErreurMetier("CLIENT_NOM_REQUIS", "Le nom du client est obligatoire.");

  const existant = tel
    ? db.prepare("SELECT * FROM clients WHERE telephone = ?").get(tel)
    : db.prepare("SELECT * FROM clients WHERE telephone = '' AND nom = ? COLLATE NOCASE").get(nomPropre);
  if (existant) return versPublic(existant);

  const t = maintenant();
  const client = { id: id || randomUUID(), nom: nomPropre, telephone: tel, cree_le: t, modifie_le: t };
  db.prepare("INSERT INTO clients (id, nom, telephone, cree_le, modifie_le) VALUES (?,?,?,?,?)")
    .run(client.id, client.nom, client.telephone, client.cree_le, client.modifie_le);
  if (ajouterOutbox) ajouterOutbox(db, "CLIENT", client.id, client, t);
  return versPublic(client);
}

// Clients avec ce qu'ils doivent encore (crédit en cours).
function listerClients(db, { recherche = "", avecDetteSeulement = false, limite = 100 } = {}) {
  const motif = `%${String(recherche).trim()}%`;
  return db.prepare(
    `SELECT c.id, c.nom, c.telephone,
            COALESCE(SUM(CASE WHEN v.statut = 'VALIDEE' THEN v.reste_du_centimes END), 0) AS reste_du_centimes,
            COUNT(CASE WHEN v.statut = 'VALIDEE' AND v.reste_du_centimes > 0 THEN 1 END) AS ventes_avec_reste
     FROM clients c LEFT JOIN ventes v ON v.client_id = c.id
     WHERE (c.nom LIKE ? OR c.telephone LIKE ?)
     GROUP BY c.id
     HAVING ? = 0 OR reste_du_centimes > 0
     ORDER BY reste_du_centimes DESC, c.nom
     LIMIT ?`
  ).all(motif, motif, avecDetteSeulement ? 1 : 0, Math.min(Math.max(Number(limite) || 100, 1), 500)).map((r) => ({ ...r }));
}

module.exports = { normaliserTelephone, trouverOuCreerClient, lireClient, listerClients };
