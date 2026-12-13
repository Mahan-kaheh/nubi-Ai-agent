import re
import bcrypt

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(
        password.encode("utf-8"), bcrypt.gensalt()
    ).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            password.encode("utf-8"), password_hash.encode("utf-8")
        )
    except Exception:
        return False


def validate_register(username: str, email: str, password: str):
    if not username or len(username) < 3 or len(username) > 32:
        return "Username must be 3-32 characters."
    if not re.match(r"^[a-zA-Z0-9_]+$", username):
        return "Username can only contain letters, numbers, and underscore."
    if not EMAIL_RE.match(email):
        return "Invalid email format."
    if len(password) < 8:
        return "Password must be at least 8 characters."
    return None