"""Mots de passe hachés (PBKDF2-SHA256) et jetons aléatoires. Bibliothèque standard uniquement."""
import hashlib
import hmac
import secrets

ITERATIONS = 310_000


def hacher_mot_de_passe(mot_de_passe: str) -> str:
    sel = secrets.token_bytes(16)
    h = hashlib.pbkdf2_hmac("sha256", mot_de_passe.encode("utf-8"), sel, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${sel.hex()}${h.hex()}"


def verifier_mot_de_passe(mot_de_passe: str, stocke: str) -> bool:
    try:
        algo, iterations, sel, attendu = stocke.split("$")
        if algo != "pbkdf2_sha256":
            return False
        h = hashlib.pbkdf2_hmac("sha256", mot_de_passe.encode("utf-8"), bytes.fromhex(sel), int(iterations))
        return hmac.compare_digest(h.hex(), attendu)
    except (ValueError, AttributeError):
        return False


def nouveau_jeton() -> str:
    return secrets.token_urlsafe(32)


def empreinte_jeton(jeton: str) -> str:
    """Les jetons ne sont jamais stockés en clair : seule leur empreinte SHA-256 l'est."""
    return hashlib.sha256(jeton.encode("utf-8")).hexdigest()
