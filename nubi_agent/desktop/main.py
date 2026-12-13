import sys
from PySide6.QtWidgets import QApplication

from api_client import ApiClient
from auth_window import AuthWindow
from chat_window import NubiChatWindow

BACKEND_URL = "http://127.0.0.1:5000"


def main():
    app = QApplication(sys.argv)
    app.setApplicationName("Nubi")

    api = ApiClient(BACKEND_URL)

    if not api.health():
        print("WARNING: Backend is not reachable at", BACKEND_URL)

    # اگه توکن ذخیره‌شده معتبر بود، مستقیم برو به چت
    if api.load_token():
        user = api.me()
        if user:
            _open_chat(app, api, user)
            return sys.exit(app.exec())
        api.clear_token()

    auth = AuthWindow(api)

    def on_login(user):
        auth.close()
        _open_chat(app, api, user)

    auth.login_success.connect(on_login)
    auth.show()

    sys.exit(app.exec())


def _open_chat(app, api, user):
    def reopen_auth():
        auth = AuthWindow(api)
        auth.login_success.connect(lambda u: (auth.close(), _open_chat(app, api, u)))
        auth.show()

    chat = NubiChatWindow(api, user, on_logout=reopen_auth)
    chat.show()


if __name__ == "__main__":
    main()