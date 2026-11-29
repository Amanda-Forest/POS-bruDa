"""Commandes :
  python -m pos_serveur creer-admin  --base serveur.db
  python -m pos_serveur ajouter-caisse "Caisse 1" --base serveur.db
  python -m pos_serveur demarrer --base serveur.db --port 8080 [--hote 0.0.0.0]
"""
import argparse
import getpass
import sys

from . import base
from .app import creer_serveur


def main(argv=None):
    p = argparse.ArgumentParser(prog="pos_serveur", description="Serveur SOFT-VANN")
    p.add_argument("--base", default="serveur.db", help="fichier de la base (défaut : serveur.db)")
    sous = p.add_subparsers(dest="commande", required=True)
    sous.add_parser("creer-admin", help="créer un compte pour le tableau de bord en ligne")
    c = sous.add_parser("ajouter-caisse", help="enregistrer une caisse et afficher son jeton")
    c.add_argument("nom")
    d = sous.add_parser("demarrer", help="démarrer le serveur")
    d.add_argument("--hote", default="127.0.0.1")
    d.add_argument("--port", type=int, default=8080)
    a = p.parse_args(argv)

    db = base.ouvrir(a.base)
    try:
        if a.commande == "creer-admin":
            username = input("Nom d'utilisateur : ").strip()
            nom = input("Nom complet : ").strip() or username
            mdp = getpass.getpass("Mot de passe (8 caractères minimum) : ")
            if mdp != getpass.getpass("Répétez le mot de passe : "):
                print("Les deux mots de passe sont différents.", file=sys.stderr)
                return 1
            base.creer_compte(db, username, nom, mdp)
            print(f"Compte « {username} » créé.")
        elif a.commande == "ajouter-caisse":
            cid, jeton = base.ajouter_caisse(db, a.nom)
            print(f"Caisse « {a.nom} » enregistrée.")
            print("Jeton à saisir dans la caisse (affiché une seule fois) :")
            print(jeton)
        elif a.commande == "demarrer":
            serveur = creer_serveur(db, a.hote, a.port)
            print(f"Serveur SOFT-VANN sur http://{a.hote}:{a.port}  (Ctrl+C pour arrêter)")
            try:
                serveur.serve_forever()
            except KeyboardInterrupt:
                pass
    except base.ErreurServeur as e:
        print(e.message, file=sys.stderr)
        return 1
    finally:
        db.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
