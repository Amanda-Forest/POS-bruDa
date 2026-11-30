"""Base du serveur (SQLite) : comptes, caisses, réception idempotente des opérations, chiffres du tableau de bord.

Montants en centimes entiers, quantités en millièmes, comme dans la caisse.
Chaque opération reçue garde l'identifiant de la file d'envoi de la caisse :
la recevoir deux fois ne change rien (réseau coupé au milieu d'un envoi, par exemple).
"""
import json
import sqlite3
from datetime import datetime, timedelta, timezone

from .securite import empreinte_jeton, hacher_mot_de_passe, nouveau_jeton, verifier_mot_de_passe

DUREE_SESSION = timedelta(days=30)

MIGRATIONS = [
    # v1
    """
    CREATE TABLE comptes_web (
      id                TEXT PRIMARY KEY,
      username          TEXT NOT NULL UNIQUE COLLATE NOCASE,
      nom               TEXT NOT NULL,
      mot_de_passe_hash TEXT NOT NULL,
      role              TEXT NOT NULL CHECK (role IN ('administrateur','gestionnaire')),
      actif             INTEGER NOT NULL DEFAULT 1,
      cree_le           TEXT NOT NULL
    );
    CREATE TABLE sessions_web (
      empreinte  TEXT PRIMARY KEY,
      compte_id  TEXT NOT NULL REFERENCES comptes_web(id),
      expire_le  TEXT NOT NULL
    );
    CREATE TABLE caisses (
      id             TEXT PRIMARY KEY,
      nom            TEXT NOT NULL,
      jeton_empreinte TEXT NOT NULL UNIQUE,
      active         INTEGER NOT NULL DEFAULT 1,
      cree_le        TEXT NOT NULL,
      derniere_synchro TEXT
    );

    -- Journal brut de tout ce qui a été reçu (jamais modifié).
    CREATE TABLE evenements (
      id        TEXT PRIMARY KEY,
      caisse_id TEXT NOT NULL REFERENCES caisses(id),
      type      TEXT NOT NULL,
      entite_id TEXT NOT NULL,
      payload   TEXT NOT NULL,
      cree_le   TEXT NOT NULL,
      recu_le   TEXT NOT NULL
    );
    CREATE INDEX idx_evenements_recu ON evenements(recu_le);

    -- Copies lisibles, reconstruites depuis les événements.
    CREATE TABLE produits (
      id TEXT PRIMARY KEY, reference TEXT, nom TEXT NOT NULL, unite TEXT,
      prix_vente_centimes INTEGER NOT NULL DEFAULT 0, cout_achat_centimes INTEGER NOT NULL DEFAULT 0,
      seuil_alerte_milli INTEGER NOT NULL DEFAULT 0, actif INTEGER NOT NULL DEFAULT 1,
      version INTEGER NOT NULL DEFAULT 0, modifie_le TEXT
    );
    CREATE TABLE clients (
      id TEXT PRIMARY KEY, nom TEXT NOT NULL, telephone TEXT NOT NULL DEFAULT '',
      cree_le TEXT NOT NULL, modifie_le TEXT NOT NULL
    );
    CREATE TABLE ventes (
      id TEXT PRIMARY KEY, numero TEXT NOT NULL, caisse_serveur_id TEXT NOT NULL,
      magasin_id TEXT NOT NULL, caisse_id TEXT NOT NULL, vendeur_id TEXT NOT NULL, client_id TEXT,
      sous_total_centimes INTEGER NOT NULL, remise_centimes INTEGER NOT NULL, taxe_centimes INTEGER NOT NULL,
      total_centimes INTEGER NOT NULL, cout_total_centimes INTEGER NOT NULL,
      paye_centimes INTEGER NOT NULL, reste_du_centimes INTEGER NOT NULL,
      statut TEXT NOT NULL, statut_paiement TEXT NOT NULL, origine TEXT NOT NULL DEFAULT 'CAISSE',
      annulee_le TEXT, motif_annulation TEXT, cree_le TEXT NOT NULL
    );
    CREATE INDEX idx_ventes_date ON ventes(cree_le);
    CREATE TABLE lignes_vente (
      id TEXT PRIMARY KEY, vente_id TEXT NOT NULL REFERENCES ventes(id), produit_id TEXT NOT NULL,
      nom TEXT NOT NULL, quantite_milli INTEGER NOT NULL, total_centimes INTEGER NOT NULL,
      cout_total_centimes INTEGER NOT NULL
    );
    CREATE INDEX idx_lignes_vente ON lignes_vente(vente_id);
    CREATE TABLE paiements (
      id TEXT PRIMARY KEY, vente_id TEXT NOT NULL, mode TEXT NOT NULL, devise TEXT NOT NULL,
      montant_devise_centimes INTEGER NOT NULL, montant_htg_centimes INTEGER NOT NULL, cree_le TEXT NOT NULL
    );
    CREATE TABLE retours (
      id TEXT PRIMARY KEY, vente_id TEXT NOT NULL, valeur_centimes INTEGER NOT NULL,
      reduction_credit_centimes INTEGER NOT NULL, rembourse_centimes INTEGER NOT NULL,
      taxe_centimes INTEGER NOT NULL, cout_centimes INTEGER NOT NULL, motif TEXT, cree_le TEXT NOT NULL
    );
    CREATE TABLE lignes_retour (
      id TEXT PRIMARY KEY, retour_id TEXT NOT NULL, produit_id TEXT NOT NULL,
      quantite_milli INTEGER NOT NULL, valeur_centimes INTEGER NOT NULL, cout_centimes INTEGER NOT NULL
    );
    CREATE TABLE mouvements_stock (
      id TEXT PRIMARY KEY, magasin_id TEXT NOT NULL, produit_id TEXT NOT NULL, type TEXT NOT NULL,
      quantite_milli INTEGER NOT NULL, stock_apres_milli INTEGER NOT NULL, cree_le TEXT NOT NULL
    );
    CREATE INDEX idx_mvt_produit ON mouvements_stock(magasin_id, produit_id, cree_le);
    """,
    # v2 : le serveur tient le stock du magasin, toutes caisses confondues.
    # quantite = stock initial + somme des mouvements reçus de toutes les caisses.
    """
    CREATE TABLE stock (
      magasin_id     TEXT NOT NULL,
      produit_id     TEXT NOT NULL,
      quantite_milli INTEGER NOT NULL DEFAULT 0,
      modifie_le     TEXT NOT NULL,
      PRIMARY KEY (magasin_id, produit_id)
    );
    INSERT INTO stock (magasin_id, produit_id, quantite_milli, modifie_le)
      SELECT magasin_id, produit_id, SUM(quantite_milli), MAX(cree_le) FROM mouvements_stock GROUP BY magasin_id, produit_id;
    -- Stock initial envoyé par une 2e caisse alors que le serveur avait déjà ce produit : non appliqué, à vérifier.
    CREATE TABLE conflits_stock (
      id             TEXT PRIMARY KEY,
      caisse_id      TEXT NOT NULL,
      magasin_id     TEXT NOT NULL,
      produit_id     TEXT NOT NULL,
      quantite_milli INTEGER NOT NULL,
      motif          TEXT NOT NULL,
      cree_le        TEXT NOT NULL
    );
    ALTER TABLE caisses ADD COLUMN magasin_id TEXT;
    """,
]

TAILLE_MAX_LOT = 500


class ErreurServeur(Exception):
    def __init__(self, code, message, statut=400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.statut = statut


def maintenant() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def ouvrir(chemin: str) -> sqlite3.Connection:
    db = sqlite3.connect(chemin, isolation_level=None, check_same_thread=False, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode = WAL")
    db.execute("PRAGMA synchronous = FULL")
    db.execute("PRAGMA foreign_keys = ON")
    version = db.execute("PRAGMA user_version").fetchone()[0]
    for i, sql in enumerate(MIGRATIONS[version:], start=version + 1):
        db.execute("BEGIN IMMEDIATE")
        try:
            # Instruction par instruction : executescript ferait un COMMIT implicite.
            for instruction in [s for s in sql.split(";") if s.strip()]:
                db.execute(instruction)
            db.execute(f"PRAGMA user_version = {i}")
            db.execute("COMMIT")
        except Exception:
            db.execute("ROLLBACK")
            raise
    return db


class _Transaction:
    def __init__(self, db):
        self.db = db

    def __enter__(self):
        self.db.execute("BEGIN IMMEDIATE")
        return self.db

    def __exit__(self, type_exc, *_):
        self.db.execute("ROLLBACK" if type_exc else "COMMIT")
        return False


def transaction(db):
    return _Transaction(db)


# ---------------------------------------------------------------- comptes et caisses

def creer_compte(db, username, nom, mot_de_passe, role="administrateur"):
    if role not in ("administrateur", "gestionnaire"):
        raise ErreurServeur("ROLE_INVALIDE", "Rôle inconnu.")
    if len(mot_de_passe) < 8:
        raise ErreurServeur("MOT_DE_PASSE_COURT", "Le mot de passe doit avoir au moins 8 caractères.")
    import uuid
    with transaction(db):
        if db.execute("SELECT 1 FROM comptes_web WHERE username = ?", (username,)).fetchone():
            raise ErreurServeur("NOM_UTILISATEUR_PRIS", "Ce nom d'utilisateur existe déjà.")
        cid = str(uuid.uuid4())
        db.execute("INSERT INTO comptes_web (id, username, nom, mot_de_passe_hash, role, cree_le) VALUES (?,?,?,?,?,?)",
                   (cid, username.strip(), nom.strip(), hacher_mot_de_passe(mot_de_passe), role, maintenant()))
    return cid


def connecter(db, username, mot_de_passe):
    c = db.execute("SELECT * FROM comptes_web WHERE username = ? AND actif = 1", (username or "",)).fetchone()
    if not c or not verifier_mot_de_passe(mot_de_passe or "", c["mot_de_passe_hash"]):
        raise ErreurServeur("CONNEXION_REFUSEE", "Nom d'utilisateur ou mot de passe incorrect.", 401)
    jeton = nouveau_jeton()
    expire = (datetime.now(timezone.utc) + DUREE_SESSION).isoformat()
    with transaction(db):
        db.execute("DELETE FROM sessions_web WHERE expire_le < ?", (datetime.now(timezone.utc).isoformat(),))
        db.execute("INSERT INTO sessions_web (empreinte, compte_id, expire_le) VALUES (?,?,?)",
                   (empreinte_jeton(jeton), c["id"], expire))
    return {"jeton": jeton, "nom": c["nom"], "role": c["role"]}


def compte_de_session(db, jeton):
    if not jeton:
        return None
    r = db.execute(
        """SELECT c.* FROM sessions_web s JOIN comptes_web c ON c.id = s.compte_id
           WHERE s.empreinte = ? AND s.expire_le > ? AND c.actif = 1""",
        (empreinte_jeton(jeton), datetime.now(timezone.utc).isoformat())).fetchone()
    return dict(r) if r else None


def deconnecter(db, jeton):
    db.execute("DELETE FROM sessions_web WHERE empreinte = ?", (empreinte_jeton(jeton or ""),))


def ajouter_caisse(db, nom):
    """Retourne (id, jeton). Le jeton n'est affiché qu'une fois : il est ensuite saisi dans la caisse."""
    import uuid
    cid, jeton = str(uuid.uuid4()), nouveau_jeton()
    with transaction(db):
        db.execute("INSERT INTO caisses (id, nom, jeton_empreinte, cree_le) VALUES (?,?,?,?)",
                   (cid, nom.strip(), empreinte_jeton(jeton), maintenant()))
    return cid, jeton


def caisse_du_jeton(db, jeton):
    if not jeton:
        return None
    r = db.execute("SELECT * FROM caisses WHERE jeton_empreinte = ? AND active = 1",
                   (empreinte_jeton(jeton),)).fetchone()
    return dict(r) if r else None


# ---------------------------------------------------------------- réception des opérations

def _vente(db, caisse_id, p):
    if db.execute("SELECT 1 FROM ventes WHERE id = ?", (p["id"],)).fetchone():
        return  # la vente reçue est la photo au moment de l'enregistrement ; les changements arrivent à part
    db.execute(
        """INSERT INTO ventes (id, numero, caisse_serveur_id, magasin_id, caisse_id, vendeur_id, client_id,
             sous_total_centimes, remise_centimes, taxe_centimes, total_centimes, cout_total_centimes,
             paye_centimes, reste_du_centimes, statut, statut_paiement, origine, annulee_le, motif_annulation, cree_le)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (p["id"], p["numero"], caisse_id, p["magasin_id"], p["caisse_id"], p["vendeur_id"], p.get("client_id"),
         p["sous_total_centimes"], p["remise_centimes"], p["taxe_centimes"], p["total_centimes"],
         p["cout_total_centimes"], p["paye_centimes"], p["reste_du_centimes"], p["statut"], p["statut_paiement"],
         p.get("origine") or "CAISSE", p.get("annulee_le"), p.get("motif_annulation"), p["cree_le"]))
    for l in p.get("lignes") or []:
        db.execute(
            """INSERT OR IGNORE INTO lignes_vente (id, vente_id, produit_id, nom, quantite_milli, total_centimes,
                 cout_total_centimes) VALUES (?,?,?,?,?,?,?)""",
            (l["id"], p["id"], l["produit_id"], l["nom"], l["quantite_milli"], l["total_centimes"],
             l["cout_total_centimes"]))
    for pa in p.get("paiements") or []:
        _inserer_paiement(db, pa)
    for m in p.get("mouvements") or []:  # sorties de stock de la vente
        _mouvement(db, caisse_id, m)


def _inserer_paiement(db, pa):
    cur = db.execute(
        """INSERT OR IGNORE INTO paiements (id, vente_id, mode, devise, montant_devise_centimes,
             montant_htg_centimes, cree_le) VALUES (?,?,?,?,?,?,?)""",
        (pa["id"], pa["vente_id"], pa["mode"], pa["devise"], pa["montant_devise_centimes"],
         pa["montant_htg_centimes"], pa["cree_le"]))
    return cur.rowcount == 1


def _paiement_credit(db, _caisse_id, p):
    v = db.execute("SELECT * FROM ventes WHERE id = ?", (p["vente_id"],)).fetchone()
    if not v:
        raise ErreurServeur("VENTE_ABSENTE", "Paiement reçu avant sa vente.")
    if _inserer_paiement(db, p):
        reste = max(v["reste_du_centimes"] - p["montant_htg_centimes"], 0)
        db.execute("UPDATE ventes SET paye_centimes = paye_centimes + ?, reste_du_centimes = ?, statut_paiement = ? WHERE id = ?",
                   (p["montant_htg_centimes"], reste, "PAYEE" if reste == 0 else "PARTIELLE", v["id"]))


def _annulation(db, _caisse_id, p):
    db.execute("UPDATE ventes SET statut = 'ANNULEE', annulee_le = ?, motif_annulation = ? WHERE id = ?",
               (p.get("le"), p.get("motif"), p["venteId"]))


def _retour(db, _caisse_id, p):
    v = db.execute("SELECT * FROM ventes WHERE id = ?", (p["vente_id"],)).fetchone()
    if not v:
        raise ErreurServeur("VENTE_ABSENTE", "Retour reçu avant sa vente.")
    cur = db.execute(
        """INSERT OR IGNORE INTO retours (id, vente_id, valeur_centimes, reduction_credit_centimes, rembourse_centimes,
             taxe_centimes, cout_centimes, motif, cree_le) VALUES (?,?,?,?,?,?,?,?,?)""",
        (p["id"], p["vente_id"], p["valeur_centimes"], p["reduction_credit_centimes"], p["rembourse_centimes"],
         p["taxe_centimes"], p["cout_centimes"], p.get("motif"), p["cree_le"]))
    if cur.rowcount == 1:
        for l in p.get("lignes") or []:
            db.execute(
                """INSERT OR IGNORE INTO lignes_retour (id, retour_id, produit_id, quantite_milli, valeur_centimes,
                     cout_centimes) VALUES (?,?,?,?,?,?)""",
                (l["id"], p["id"], l["produit_id"], l["quantite_milli"], l["valeur_centimes"], l["cout_centimes"]))
        if p["reduction_credit_centimes"] > 0:
            reste = max(v["reste_du_centimes"] - p["reduction_credit_centimes"], 0)
            statut = "PAYEE" if reste == 0 else ("PARTIELLE" if v["paye_centimes"] > 0 else "CREDIT")
            db.execute("UPDATE ventes SET reste_du_centimes = ?, statut_paiement = ? WHERE id = ?", (reste, statut, v["id"]))


def _ajouter_au_stock(db, magasin_id, produit_id, delta, le):
    db.execute(
        """INSERT INTO stock (magasin_id, produit_id, quantite_milli, modifie_le) VALUES (?,?,?,?)
           ON CONFLICT(magasin_id, produit_id) DO UPDATE SET quantite_milli = quantite_milli + excluded.quantite_milli,
             modifie_le = excluded.modifie_le""",
        (magasin_id, produit_id, delta, le))


def _mouvement(db, caisse_id, p):
    db.execute("UPDATE caisses SET magasin_id = ? WHERE id = ? AND magasin_id IS NULL", (p["magasin_id"], caisse_id))
    cur = db.execute(
        """INSERT OR IGNORE INTO mouvements_stock (id, magasin_id, produit_id, type, quantite_milli,
             stock_apres_milli, cree_le) VALUES (?,?,?,?,?,?,?)""",
        (p["id"], p["magasin_id"], p["produit_id"], p["type"], p["quantite_milli"], p["stock_apres_milli"], p["cree_le"]))
    if cur.rowcount == 1:  # un mouvement déjà reçu ne compte pas deux fois
        _ajouter_au_stock(db, p["magasin_id"], p["produit_id"], p["quantite_milli"], p["cree_le"])


def _stock_initial(db, caisse_id, p):
    """Stock repris de l'ancienne version sur une caisse. Appliqué seulement si le serveur
    ne connaît encore aucun stock pour ce produit : une 2e caisse ne peut pas doubler le stock."""
    deja = db.execute("SELECT 1 FROM stock WHERE magasin_id = ? AND produit_id = ?",
                      (p["magasin_id"], p["produit_id"])).fetchone()
    if deja:
        db.execute(
            "INSERT OR IGNORE INTO conflits_stock (id, caisse_id, magasin_id, produit_id, quantite_milli, motif, cree_le) VALUES (?,?,?,?,?,?,?)",
            (p["mouvement_id"], caisse_id, p["magasin_id"], p["produit_id"], p["quantite_milli"],
             "Stock initial ignoré : le serveur avait déjà un stock pour ce produit.", p["cree_le"]))
        return
    _mouvement(db, caisse_id, {"id": p["mouvement_id"], "magasin_id": p["magasin_id"], "produit_id": p["produit_id"],
                               "type": "AJUSTEMENT", "quantite_milli": p["quantite_milli"],
                               "stock_apres_milli": p["quantite_milli"], "cree_le": p["cree_le"]})


def _produit(db, _caisse_id, p):
    # Le plus récent gagne (version, puis date de modification).
    actuel = db.execute("SELECT version, modifie_le FROM produits WHERE id = ?", (p["id"],)).fetchone()
    if actuel and (actuel["version"], actuel["modifie_le"] or "") > (p.get("version") or 0, p.get("modifie_le") or ""):
        return
    db.execute(
        """INSERT OR REPLACE INTO produits (id, reference, nom, unite, prix_vente_centimes, cout_achat_centimes,
             seuil_alerte_milli, actif, version, modifie_le) VALUES (?,?,?,?,?,?,?,?,?,?)""",
        (p["id"], p.get("reference"), p["nom"], p.get("unite"), p.get("prix_vente_centimes") or 0,
         p.get("cout_achat_centimes") or 0, p.get("seuil_alerte_milli") or 0, 1 if p.get("actif", 1) else 0,
         p.get("version") or 0, p.get("modifie_le")))


def _client(db, _caisse_id, p):
    db.execute(
        """INSERT INTO clients (id, nom, telephone, cree_le, modifie_le) VALUES (?,?,?,?,?)
           ON CONFLICT(id) DO UPDATE SET nom = excluded.nom, telephone = excluded.telephone,
             modifie_le = excluded.modifie_le WHERE excluded.modifie_le >= clients.modifie_le""",
        (p["id"], p["nom"], p.get("telephone") or "", p["cree_le"], p.get("modifie_le") or p["cree_le"]))


APPLIQUER = {
    "VENTE": _vente,
    "PAIEMENT_CREDIT": _paiement_credit,
    "ANNULATION_VENTE": _annulation,
    "RETOUR": _retour,
    "MOUVEMENT_STOCK": _mouvement,
    "STOCK_INITIAL": _stock_initial,
    "PRODUIT": _produit,
    "CLIENT": _client,
}


def recevoir_lot(db, caisse, evenements):
    """Enregistre un lot d'opérations d'une caisse, dans l'ordre reçu.

    Retourne {acceptes: [ids], rejetes: [{id, code, message}]}.
    Un id déjà reçu est accepté sans rien refaire. Une opération invalide est rejetée seule :
    les autres du lot sont gardées. Une opération qui dépend d'une opération rejetée est rejetée aussi
    et la caisse la renverra au prochain essai.
    """
    if not isinstance(evenements, list):
        raise ErreurServeur("LOT_INVALIDE", "Le lot doit être une liste.")
    if len(evenements) > TAILLE_MAX_LOT:
        raise ErreurServeur("LOT_TROP_GRAND", f"Au plus {TAILLE_MAX_LOT} opérations par envoi.", 413)
    acceptes, rejetes = [], []
    recu = maintenant()
    for e in evenements:
        eid = e.get("id") if isinstance(e, dict) else None
        if not isinstance(eid, str) or not eid:
            rejetes.append({"id": eid, "code": "ID_MANQUANT", "message": "Opération sans identifiant."})
            continue
        try:
            with transaction(db):
                if db.execute("SELECT 1 FROM evenements WHERE id = ?", (eid,)).fetchone():
                    acceptes.append(eid)
                    continue
                payload = e.get("payload")
                if isinstance(payload, str):
                    payload = json.loads(payload)
                if not isinstance(payload, dict):
                    raise ErreurServeur("PAYLOAD_INVALIDE", "Contenu de l'opération illisible.")
                appliquer = APPLIQUER.get(e.get("type"))
                if appliquer:
                    appliquer(db, caisse["id"], payload)
                db.execute(
                    "INSERT INTO evenements (id, caisse_id, type, entite_id, payload, cree_le, recu_le) VALUES (?,?,?,?,?,?,?)",
                    (eid, caisse["id"], str(e.get("type")), str(e.get("entite_id") or ""),
                     json.dumps(payload, ensure_ascii=False), str(e.get("cree_le") or recu), recu))
            acceptes.append(eid)
        except ErreurServeur as err:
            rejetes.append({"id": eid, "code": err.code, "message": err.message})
        except (KeyError, TypeError, ValueError, sqlite3.IntegrityError) as err:
            rejetes.append({"id": eid, "code": "OPERATION_INVALIDE", "message": f"Opération invalide : {err}"})
    db.execute("UPDATE caisses SET derniere_synchro = ? WHERE id = ?", (recu, caisse["id"]))
    return {"acceptes": acceptes, "rejetes": rejetes}


# ---------------------------------------------------------------- tableau de bord

def _net(db, debut, fin):
    v = db.execute(
        """SELECT COUNT(*) n, COALESCE(SUM(total_centimes),0) ca, COALESCE(SUM(taxe_centimes),0) taxe,
                  COALESCE(SUM(cout_total_centimes),0) cout
           FROM ventes WHERE statut = 'VALIDEE' AND cree_le >= ? AND cree_le < ?""", (debut, fin)).fetchone()
    r = db.execute(
        """SELECT COALESCE(SUM(r.reduction_credit_centimes + r.rembourse_centimes),0) ca,
                  COALESCE(SUM(r.taxe_centimes),0) taxe, COALESCE(SUM(r.cout_centimes),0) cout
           FROM retours r JOIN ventes v ON v.id = r.vente_id
           WHERE v.statut = 'VALIDEE' AND r.cree_le >= ? AND r.cree_le < ?""", (debut, fin)).fetchone()
    ca, taxe, cout = v["ca"] - r["ca"], v["taxe"] - r["taxe"], v["cout"] - r["cout"]
    return {"ventesCentimes": ca, "nombreVentes": v["n"], "beneficeCentimes": ca - taxe - cout,
            "panierMoyenCentimes": round(ca / v["n"]) if v["n"] else 0}


def _iso(v, nom):
    try:
        return datetime.fromisoformat(str(v).replace("Z", "+00:00")).astimezone(timezone.utc) \
            .isoformat(timespec="milliseconds").replace("+00:00", "Z")
    except ValueError:
        raise ErreurServeur("DATE_INVALIDE", f"{nom} doit être une date ISO.")


def tableau_de_bord(db, periodes):
    """periodes = {jourDebut, jourFin, moisDebut, moisFin} en ISO (calculées dans le fuseau du navigateur)."""
    jd, jf = _iso(periodes.get("jourDebut"), "jourDebut"), _iso(periodes.get("jourFin"), "jourFin")
    md, mf = _iso(periodes.get("moisDebut"), "moisDebut"), _iso(periodes.get("moisFin"), "moisFin")

    credit = db.execute(
        """SELECT COALESCE(SUM(reste_du_centimes),0) reste,
                  COUNT(DISTINCT CASE WHEN reste_du_centimes > 0 THEN client_id END) clients
           FROM ventes WHERE statut = 'VALIDEE' AND client_id IS NOT NULL""").fetchone()

    meilleurs = db.execute(
        """SELECT produit_id, MAX(nom) nom, SUM(q) quantiteMilli, SUM(m) montantCentimes, SUM(m - c) margeCentimes
           FROM (
             SELECT l.produit_id, l.nom, l.quantite_milli q, l.total_centimes m, l.cout_total_centimes c
             FROM lignes_vente l JOIN ventes v ON v.id = l.vente_id
             WHERE v.statut = 'VALIDEE' AND v.cree_le >= ? AND v.cree_le < ?
             UNION ALL
             SELECT lr.produit_id, NULL, -lr.quantite_milli, -lr.valeur_centimes, -lr.cout_centimes
             FROM lignes_retour lr JOIN retours r ON r.id = lr.retour_id JOIN ventes v ON v.id = r.vente_id
             WHERE v.statut = 'VALIDEE' AND r.cree_le >= ? AND r.cree_le < ?
           ) GROUP BY produit_id HAVING SUM(q) > 0 ORDER BY quantiteMilli DESC, montantCentimes DESC LIMIT 5""",
        (md, mf, md, mf)).fetchall()

    # Stock tenu par le serveur (toutes caisses du magasin).
    stock = db.execute(
        """SELECT p.id, p.nom, p.seuil_alerte_milli seuil, SUM(s.quantite_milli) quantite
           FROM produits p JOIN stock s ON s.produit_id = p.id
           WHERE p.actif = 1 GROUP BY p.id""").fetchall()
    alertes = [{"produitId": s["id"], "nom": s["nom"], "quantiteMilli": s["quantite"],
                "etat": "RUPTURE" if s["quantite"] <= 0 else "FAIBLE"}
               for s in stock if s["quantite"] is not None and s["quantite"] <= s["seuil"]]
    alertes.sort(key=lambda a: a["quantiteMilli"])

    caisses = db.execute("SELECT nom, derniere_synchro FROM caisses WHERE active = 1 ORDER BY nom").fetchall()
    return {
        "jour": _net(db, jd, jf),
        "mois": _net(db, md, mf),
        "credit": {"resteCentimes": credit["reste"], "clientsAvecSolde": credit["clients"]},
        "meilleursProduits": [dict(r) for r in meilleurs],
        "alertesStock": alertes[:20],
        "caisses": [{"nom": c["nom"], "derniereSynchro": c["derniere_synchro"]} for c in caisses],
        "conflitsStock": db.execute("SELECT COUNT(*) FROM conflits_stock").fetchone()[0],
        "genereLe": maintenant(),
    }


def stock_pour_caisse(db, caisse, magasin_id=None):
    """Ce que le serveur sait du stock, pour que chaque caisse affiche le stock de tout le magasin.
    La caisse y ajoute ses propres mouvements pas encore envoyés."""
    magasin = magasin_id or caisse.get("magasin_id") or (db.execute(
        "SELECT magasin_id FROM caisses WHERE magasin_id IS NOT NULL ORDER BY cree_le LIMIT 1").fetchone() or [None])[0]
    filtre, params = ("WHERE s.magasin_id = ?", (magasin,)) if magasin else ("", ())
    lignes = db.execute(
        f"""SELECT s.magasin_id, s.produit_id, s.quantite_milli, s.modifie_le FROM stock s {filtre}
            ORDER BY s.produit_id""", params).fetchall()
    # Une caisse qui n'a rien à envoyer est quand même en ligne : on note son dernier contact.
    db.execute("UPDATE caisses SET derniere_synchro = ? WHERE id = ?", (maintenant(), caisse["id"]))
    dernier = db.execute("SELECT MAX(recu_le) FROM evenements").fetchone()[0]
    produits = db.execute("SELECT * FROM produits ORDER BY id").fetchall()
    return {"magasinId": magasin, "stock": [dict(r) for r in lignes], "produits": [dict(r) for r in produits],
            "dernierEvenementRecu": dernier, "genereLe": maintenant()}
