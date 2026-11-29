"""Serveur HTTP (bibliothèque standard uniquement, aucune installation).

Réponses : {"ok": true, "data": ...} ou {"ok": false, "erreur": {"code", "message"}}.
Pensé pour un internet lent : requêtes et réponses compressées (gzip), lots limités.
"""
import gzip
import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from . import base

VERSION = "1"
TAILLE_MAX_CORPS = 5 * 1024 * 1024          # après décompression
ESSAIS_CONNEXION = 5                        # échecs permis par adresse...
FENETRE_ESSAIS = 15 * 60                    # ...pendant 15 minutes
DOSSIER_WEB = Path(__file__).resolve().parent / "web"


class Etat:
    def __init__(self, db):
        self.db = db
        self.verrou = threading.Lock()          # une seule écriture à la fois sur la base
        self.echecs = {}                         # adresse -> [horodatages des échecs]

    def trop_d_echecs(self, adresse):
        limite = time.monotonic() - FENETRE_ESSAIS
        self.echecs[adresse] = [t for t in self.echecs.get(adresse, []) if t > limite]
        return len(self.echecs[adresse]) >= ESSAIS_CONNEXION

    def noter_echec(self, adresse):
        self.echecs.setdefault(adresse, []).append(time.monotonic())


def creer_gestionnaire(etat: Etat):
    class Gestionnaire(BaseHTTPRequestHandler):
        server_version = "SoftVann/" + VERSION
        sys_version = ""

        def log_message(self, format, *args):  # pas de jetons ni de corps dans les journaux
            pass

        # ------------------------------------------------ outils
        def _envoyer(self, statut, corps, type_contenu="application/json; charset=utf-8"):
            donnees = corps if isinstance(corps, bytes) else json.dumps(corps, ensure_ascii=False).encode("utf-8")
            compresser = len(donnees) > 512 and "gzip" in (self.headers.get("Accept-Encoding") or "")
            if compresser:
                donnees = gzip.compress(donnees)
            self.send_response(statut)
            self.send_header("Content-Type", type_contenu)
            self.send_header("Content-Length", str(len(donnees)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            if type_contenu.startswith("text/html"):
                self.send_header("Content-Security-Policy",
                                 "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                                 "img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
                self.send_header("X-Frame-Options", "DENY")
            if compresser:
                self.send_header("Content-Encoding", "gzip")
            self.end_headers()
            self.wfile.write(donnees)

        def _ok(self, data):
            self._envoyer(200, {"ok": True, "data": data})

        def _erreur(self, statut, code, message):
            self._envoyer(statut, {"ok": False, "erreur": {"code": code, "message": message}})

        def _corps(self):
            try:
                longueur = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                raise base.ErreurServeur("CORPS_INVALIDE", "Longueur invalide.")
            if longueur > TAILLE_MAX_CORPS:
                raise base.ErreurServeur("CORPS_TROP_GRAND", "Envoi trop volumineux.", 413)
            brut = self.rfile.read(longueur) if longueur else b""
            if (self.headers.get("Content-Encoding") or "").lower() == "gzip":
                try:
                    with gzip.GzipFile(fileobj=__import__("io").BytesIO(brut)) as f:
                        brut = f.read(TAILLE_MAX_CORPS + 1)
                except OSError:
                    raise base.ErreurServeur("CORPS_INVALIDE", "Compression invalide.")
                if len(brut) > TAILLE_MAX_CORPS:
                    raise base.ErreurServeur("CORPS_TROP_GRAND", "Envoi trop volumineux.", 413)
            try:
                return json.loads(brut or b"{}")
            except ValueError:
                raise base.ErreurServeur("JSON_INVALIDE", "Le contenu n'est pas du JSON valide.")

        def _jeton(self):
            entete = self.headers.get("Authorization") or ""
            return entete[7:].strip() if entete.lower().startswith("bearer ") else None

        def _session(self):
            with etat.verrou:
                compte = base.compte_de_session(etat.db, self._jeton())
            if not compte:
                raise base.ErreurServeur("SESSION_REQUISE", "Connectez-vous.", 401)
            return compte

        def _traiter(self, action):
            try:
                action()
            except base.ErreurServeur as e:
                self._erreur(e.statut, e.code, e.message)
            except Exception:  # noqa: BLE001 — ne jamais renvoyer de détails internes
                import traceback
                traceback.print_exc()
                self._erreur(500, "ERREUR_INTERNE", "Erreur du serveur.")

        # ------------------------------------------------ routes
        def do_GET(self):
            url = urlparse(self.path)
            if url.path == "/api/sante":
                return self._ok({"version": VERSION})
            if url.path == "/api/tableau-de-bord":
                def action():
                    self._session()
                    q = {k: v[0] for k, v in parse_qs(url.query).items()}
                    with etat.verrou:
                        self._ok(base.tableau_de_bord(etat.db, q))
                return self._traiter(action)
            if url.path == "/api/sync/stock":
                def action():
                    with etat.verrou:
                        caisse = base.caisse_du_jeton(etat.db, self._jeton())
                        if not caisse:
                            raise base.ErreurServeur("CAISSE_INCONNUE", "Jeton de caisse invalide.", 401)
                        self._ok(base.stock_pour_caisse(etat.db, caisse))
                return self._traiter(action)
            if url.path in ("/", "/index.html"):
                page = DOSSIER_WEB / "index.html"
                if page.exists():
                    return self._envoyer(200, page.read_bytes(), "text/html; charset=utf-8")
            self._erreur(404, "INTROUVABLE", "Adresse inconnue.")

        def do_POST(self):
            url = urlparse(self.path)
            if url.path == "/api/sync/envoyer":
                def action():
                    with etat.verrou:
                        caisse = base.caisse_du_jeton(etat.db, self._jeton())
                    if not caisse:
                        raise base.ErreurServeur("CAISSE_INCONNUE", "Jeton de caisse invalide.", 401)
                    corps = self._corps()
                    with etat.verrou:
                        self._ok(base.recevoir_lot(etat.db, caisse, corps.get("evenements")))
                return self._traiter(action)
            if url.path == "/api/connexion":
                def action():
                    adresse = self.client_address[0]
                    if etat.trop_d_echecs(adresse):
                        raise base.ErreurServeur("TROP_D_ESSAIS", "Trop d'essais. Réessayez dans 15 minutes.", 429)
                    corps = self._corps()
                    try:
                        with etat.verrou:
                            self._ok(base.connecter(etat.db, corps.get("username"), corps.get("motDePasse")))
                    except base.ErreurServeur:
                        etat.noter_echec(adresse)
                        raise
                return self._traiter(action)
            if url.path == "/api/deconnexion":
                def action():
                    with etat.verrou:
                        base.deconnecter(etat.db, self._jeton())
                    self._ok(None)
                return self._traiter(action)
            self._erreur(404, "INTROUVABLE", "Adresse inconnue.")

    return Gestionnaire


def creer_serveur(db, hote="127.0.0.1", port=8080):
    return ThreadingHTTPServer((hote, port), creer_gestionnaire(Etat(db)))
