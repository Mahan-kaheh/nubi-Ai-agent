import requests

try:
    import keyring
    HAS_KEYRING = True
except ImportError:
    HAS_KEYRING = False

SERVICE_NAME = "nubi"
TOKEN_KEY = "jwt"


class ApiClient:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.token = None
        self.user = None

    # ---------- token storage ----------
    def _save_token(self, token: str):
        self.token = token
        if HAS_KEYRING:
            try:
                keyring.set_password(SERVICE_NAME, TOKEN_KEY, token)
            except Exception:
                pass

    def load_token(self):
        if not HAS_KEYRING:
            return None
        try:
            self.token = keyring.get_password(SERVICE_NAME, TOKEN_KEY)
        except Exception:
            self.token = None
        return self.token

    def clear_token(self):
        self.token = None
        self.user = None
        if HAS_KEYRING:
            try:
                keyring.delete_password(SERVICE_NAME, TOKEN_KEY)
            except Exception:
                pass

    # ---------- headers ----------
    def _headers(self):
        h = {"Content-Type": "application/json"}
        if self.token:
            h["Authorization"] = f"Bearer {self.token}"
        return h

    # ---------- endpoints ----------
    def register(self, username: str, email: str, password: str):
        r = requests.post(
            f"{self.base_url}/api/register",
            json={"username": username, "email": email, "password": password},
            timeout=15,
        )
        data = r.json()
        if r.status_code == 201:
            self._save_token(data["token"])
            self.user = data["user"]
        return r.status_code, data

    def login(self, username: str, password: str):
        r = requests.post(
            f"{self.base_url}/api/login",
            json={"username": username, "password": password},
            timeout=15,
        )
        data = r.json()
        if r.status_code == 200:
            self._save_token(data["token"])
            self.user = data["user"]
        return r.status_code, data

    def me(self):
        if not self.token:
            return None
        try:
            r = requests.get(
                f"{self.base_url}/api/me",
                headers=self._headers(),
                timeout=15,
            )
            if r.status_code == 200:
                self.user = r.json()["user"]
                return self.user
        except Exception:
            pass
        return None

    def health(self):
        try:
            r = requests.get(f"{self.base_url}/health", timeout=5)
            return r.status_code == 200
        except Exception:
            return False