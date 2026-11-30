import gzip
import json
import os
import shutil
import subprocess
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from pos_serveur import base
from pos_serveur.app import creer_serveur

ICI = Path(__file__).resolve().parent
PERIODES = {"jourDebut": "2000-01-01T00:00:00Z", "jourFin": "2100-01-01T00:00:00Z",
            "moisDebut": "2000-01-01T00:00:00Z", "moisFin": "2100-01-01T00:00:00Z"}


def outbox_reelle():
    """File d'envoi produite par les vrais services de la caisse (Node)."""
    if not shutil.which("node"):
        raise unittest.SkipTest("Node absent")
    sortie = subprocess.run(["node", str(ICI / "generer_outbox.js")], capture_output=True, check=True, text=True)
    return json.loads(sortie.stdout)


class TestReception(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.mkdtemp()
        self.db = base.ouvrir(os.path.join(self.dossier, "s.db"))
        cid, self.jeton = base.ajouter_caisse(self.db, "Caisse 1")
        self.caisse = base.caisse_du_jeton(self.db, self.jeton)
        self.f = outbox_reelle()

    def tearDown(self):
        self.db.close()
        shutil.rmtree(self.dossier)

    def test_lot_complet_donne_les_memes_chiffres_que_la_caisse(self):
        r = base.recevoir_lot(self.db, self.caisse, self.f["outbox"])
        self.assertEqual(r["rejetes"], [])
        self.assertEqual(len(r["acceptes"]), len(self.f["outbox"]))
        attendu = self.f["attendu"]["credit"]
        v = self.db.execute("SELECT * FROM ventes WHERE id = ?", (self.f["ids"]["credit"],)).fetchone()
        self.assertEqual((v["paye_centimes"], v["reste_du_centimes"], v["statut_paiement"]),
                         (attendu["paye_centimes"], attendu["reste_du_centimes"], attendu["statut_paiement"]))
        self.assertEqual(self.db.execute("SELECT statut FROM ventes WHERE id = ?", (self.f["ids"]["annulee"],)).fetchone()[0],
                         "ANNULEE")
        t = base.tableau_de_bord(self.db, PERIODES)
        comptant = self.f["attendu"]["comptant"]
        # ventes valides : comptant + crédit, moins le retour (dette réduite)
        retour = attendu["retours"][0]
        ca = comptant["total_centimes"] + attendu["total_centimes"] - retour["reduction_credit_centimes"] - retour["rembourse_centimes"]
        self.assertEqual(t["jour"]["ventesCentimes"], ca)
        self.assertEqual(t["jour"]["nombreVentes"], 2)
        self.assertEqual(t["credit"]["resteCentimes"], attendu["reste_du_centimes"])
        self.assertEqual(t["credit"]["clientsAvecSolde"], 1)
        self.assertEqual(t["meilleursProduits"][0]["quantiteMilli"], 4000)  # 2 + 3 - 1 rendu
        stock = self.db.execute("SELECT quantite_milli FROM stock").fetchone()[0]
        self.assertEqual(stock, self.f["attendu"]["stock"])

    def test_renvoyer_le_meme_lot_ne_compte_rien_deux_fois(self):
        base.recevoir_lot(self.db, self.caisse, self.f["outbox"][:5])
        base.recevoir_lot(self.db, self.caisse, self.f["outbox"])      # coupure réseau : tout est renvoyé
        r = base.recevoir_lot(self.db, self.caisse, self.f["outbox"])
        self.assertEqual(len(r["acceptes"]), len(self.f["outbox"]))
        v = self.db.execute("SELECT * FROM ventes WHERE id = ?", (self.f["ids"]["credit"],)).fetchone()
        self.assertEqual(v["reste_du_centimes"], self.f["attendu"]["credit"]["reste_du_centimes"])
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM paiements").fetchone()[0], 4)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM evenements").fetchone()[0], len(self.f["outbox"]))

    def test_paiement_avant_sa_vente_rejete_puis_accepte_au_renvoi(self):
        paiement = next(e for e in self.f["outbox"] if e["type"] == "PAIEMENT_CREDIT")
        r = base.recevoir_lot(self.db, self.caisse, [paiement])
        self.assertEqual(r["rejetes"][0]["code"], "VENTE_ABSENTE")
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM evenements").fetchone()[0], 0)
        r = base.recevoir_lot(self.db, self.caisse, self.f["outbox"])
        self.assertEqual(r["rejetes"], [])

    def test_stock_du_magasin_tenu_par_le_serveur_pour_deux_caisses(self):
        _, jeton2 = base.ajouter_caisse(self.db, "Caisse 2")
        caisse2 = base.caisse_du_jeton(self.db, jeton2)
        base.recevoir_lot(self.db, self.caisse, self.f["outbox"])
        stock_c1 = self.f["attendu"]["stock"]                       # 6 savons après les opérations de la caisse 1

        # La caisse 2 vend 2 savons du même produit (hors ligne, puis envoi).
        vente = json.loads(next(e for e in self.f["outbox"] if e["type"] == "VENTE")["payload"])
        vente2 = dict(vente, id="v2", numero="M1-C2-000001", caisse_id="cai-2")
        vente2["lignes"] = [dict(l, id="l2-" + str(i), vente_id="v2") for i, l in enumerate(vente["lignes"])]
        vente2["paiements"] = [dict(pa, id="p2-" + str(i), vente_id="v2") for i, pa in enumerate(vente["paiements"])]
        vente2["mouvements"] = [dict(m, id="m2-" + str(i), operation_id="v2") for i, m in enumerate(vente["mouvements"])]
        r = base.recevoir_lot(self.db, caisse2, [{"id": "e2-1", "type": "VENTE", "entite_id": "v2", "payload": vente2}])
        self.assertEqual(r["rejetes"], [])
        produit = vente["lignes"][0]["produit_id"]
        q = lambda: self.db.execute("SELECT SUM(quantite_milli) FROM stock WHERE produit_id = ?", (produit,)).fetchone()[0]
        self.assertEqual(q(), stock_c1 - 2000)

        # La caisse 2 envoie aussi un stock repris de l'ancienne version : ignoré, signalé, pas de stock doublé.
        r = base.recevoir_lot(self.db, caisse2, [{"id": "e2-2", "type": "STOCK_INITIAL", "entite_id": produit, "payload": {
            "mouvement_id": "mi-2", "magasin_id": "mag-1", "produit_id": produit, "quantite_milli": 8000,
            "cout_unitaire_centimes": 2000, "cree_le": "2026-11-29T00:00:00.000Z"}}])
        self.assertEqual(r["rejetes"], [])
        self.assertEqual(q(), stock_c1 - 2000)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM conflits_stock").fetchone()[0], 1)
        self.assertEqual(base.tableau_de_bord(self.db, PERIODES)["conflitsStock"], 1)

        # Chaque caisse peut lire le stock du magasin entier.
        lu = base.stock_pour_caisse(self.db, base.caisse_du_jeton(self.db, self.jeton))
        self.assertEqual([(x["produit_id"], x["quantite_milli"]) for x in lu["stock"]], [(produit, stock_c1 - 2000)])

    def test_stock_initial_applique_une_fois_si_le_serveur_ne_connait_pas_le_produit(self):
        e = {"id": "e1", "type": "STOCK_INITIAL", "entite_id": "pX", "payload": {
            "mouvement_id": "mi-1", "magasin_id": "mag-1", "produit_id": "pX", "quantite_milli": 5000,
            "cout_unitaire_centimes": 100, "cree_le": "2026-11-29T00:00:00.000Z"}}
        base.recevoir_lot(self.db, self.caisse, [e])
        base.recevoir_lot(self.db, self.caisse, [e])
        self.assertEqual(self.db.execute("SELECT quantite_milli FROM stock WHERE produit_id = 'pX'").fetchone()[0], 5000)

    def test_operation_illisible_rejetee_seule(self):
        lot = [{"id": "x1", "type": "VENTE", "payload": "{pas du json"}, {"id": "", "type": "VENTE", "payload": "{}"}] \
            + self.f["outbox"]
        r = base.recevoir_lot(self.db, self.caisse, lot)
        self.assertEqual(sorted(x["code"] for x in r["rejetes"]), ["ID_MANQUANT", "OPERATION_INVALIDE"])
        self.assertEqual(len(r["acceptes"]), len(self.f["outbox"]))


class TestComptes(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.mkdtemp()
        self.db = base.ouvrir(os.path.join(self.dossier, "s.db"))

    def tearDown(self):
        self.db.close()
        shutil.rmtree(self.dossier)

    def test_mot_de_passe_hache_et_session(self):
        base.creer_compte(self.db, "patron", "Patron", "motdepasse1")
        h = self.db.execute("SELECT mot_de_passe_hash FROM comptes_web").fetchone()[0]
        self.assertNotIn("motdepasse1", h)
        with self.assertRaises(base.ErreurServeur):
            base.connecter(self.db, "patron", "mauvais")
        s = base.connecter(self.db, "PATRON", "motdepasse1")
        self.assertEqual(base.compte_de_session(self.db, s["jeton"])["username"], "patron")
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM sessions_web WHERE empreinte = ?", (s["jeton"],)).fetchone()[0], 0)
        base.deconnecter(self.db, s["jeton"])
        self.assertIsNone(base.compte_de_session(self.db, s["jeton"]))
        with self.assertRaises(base.ErreurServeur):
            base.creer_compte(self.db, "court", "x", "1234567")


class TestHttp(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.mkdtemp()
        self.db = base.ouvrir(os.path.join(self.dossier, "s.db"))
        base.creer_compte(self.db, "patron", "Patron", "motdepasse1")
        _, self.jeton_caisse = base.ajouter_caisse(self.db, "Caisse 1")
        self.serveur = creer_serveur(self.db, "127.0.0.1", 0)
        self.url = f"http://127.0.0.1:{self.serveur.server_address[1]}"
        threading.Thread(target=self.serveur.serve_forever, daemon=True).start()

    def tearDown(self):
        self.serveur.shutdown()
        self.serveur.server_close()
        self.db.close()
        shutil.rmtree(self.dossier)

    def appel(self, chemin, corps=None, jeton=None, compresser=False):
        donnees = None if corps is None else json.dumps(corps).encode()
        entetes = {"Content-Type": "application/json", "Accept-Encoding": "gzip"}
        if compresser:
            donnees = gzip.compress(donnees)
            entetes["Content-Encoding"] = "gzip"
        if jeton:
            entetes["Authorization"] = f"Bearer {jeton}"
        req = urllib.request.Request(self.url + chemin, data=donnees, headers=entetes)
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                brut, statut, enc = r.read(), r.status, r.headers.get("Content-Encoding")
        except urllib.error.HTTPError as e:
            brut, statut, enc = e.read(), e.code, e.headers.get("Content-Encoding")
        return statut, json.loads(gzip.decompress(brut) if enc == "gzip" else brut)

    def test_envoi_compresse_puis_tableau_de_bord(self):
        f = outbox_reelle()
        statut, r = self.appel("/api/sync/envoyer", {"evenements": f["outbox"]}, self.jeton_caisse, compresser=True)
        self.assertEqual(statut, 200)
        self.assertEqual(len(r["data"]["acceptes"]), len(f["outbox"]))

        statut, r = self.appel("/api/tableau-de-bord?" + "&".join(f"{k}={v}" for k, v in PERIODES.items()))
        self.assertEqual((statut, r["erreur"]["code"]), (401, "SESSION_REQUISE"))
        _, r = self.appel("/api/connexion", {"username": "patron", "motDePasse": "motdepasse1"})
        session = r["data"]["jeton"]
        statut, r = self.appel("/api/tableau-de-bord?" + "&".join(f"{k}={v}" for k, v in PERIODES.items()), jeton=session)
        self.assertEqual(statut, 200)
        self.assertEqual(r["data"]["jour"]["nombreVentes"], 2)
        self.assertIsNotNone(r["data"]["caisses"][0]["derniereSynchro"])
        statut, r = self.appel("/api/sync/stock", jeton=self.jeton_caisse)
        self.assertEqual(statut, 200)
        self.assertEqual(r["data"]["stock"][0]["quantite_milli"], f["attendu"]["stock"])
        statut, _ = self.appel("/api/sync/stock", jeton=session)   # une session web n'est pas une caisse
        self.assertEqual(statut, 401)

    def test_page_du_tableau_de_bord_servie_avec_protections(self):
        with urllib.request.urlopen(self.url + "/", timeout=10) as r:
            page = r.read().decode()
            self.assertIn("text/html", r.headers["Content-Type"])
            self.assertIn("frame-ancestors 'none'", r.headers["Content-Security-Policy"])
        self.assertIn("Tableau de bord", page)
        self.assertNotIn("innerHTML", page)   # textes des caisses insérés sans HTML

    def test_refus_sans_jeton_de_caisse_et_blocage_apres_5_echecs(self):
        statut, r = self.appel("/api/sync/envoyer", {"evenements": []}, "faux")
        self.assertEqual((statut, r["erreur"]["code"]), (401, "CAISSE_INCONNUE"))
        # un jeton de session web ne permet pas d'envoyer des ventes
        _, r = self.appel("/api/connexion", {"username": "patron", "motDePasse": "motdepasse1"})
        statut, _ = self.appel("/api/sync/envoyer", {"evenements": []}, r["data"]["jeton"])
        self.assertEqual(statut, 401)
        for _ in range(5):
            self.appel("/api/connexion", {"username": "patron", "motDePasse": "mauvais"})
        statut, r = self.appel("/api/connexion", {"username": "patron", "motDePasse": "motdepasse1"})
        self.assertEqual((statut, r["erreur"]["code"]), (429, "TROP_D_ESSAIS"))


if __name__ == "__main__":
    unittest.main()
