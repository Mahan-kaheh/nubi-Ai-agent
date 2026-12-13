from PySide6.QtCore import Qt
from PySide6.QtWidgets import (
    QWidget, QVBoxLayout, QHBoxLayout, QLabel, QPushButton
)
from theme import PAPER, INK, MUTED, FONT_SERIF, FONT_SANS


class NubiChatWindow(QWidget):
    def __init__(self, api_client, user, on_logout=None):
        super().__init__()
        self.api = api_client
        self.user = user
        self.on_logout = on_logout

        self.setWindowTitle(f"Nubi — {user['username']}")
        self.resize(420, 720)
        self.setStyleSheet(f"background-color: {PAPER};")
        self._build_ui()

    def _build_ui(self):
        v = QVBoxLayout(self)
        v.setContentsMargins(20, 20, 20, 20)
        v.setSpacing(12)

        header = QHBoxLayout()

        title = QLabel("Nubi")
        title.setStyleSheet(
            f"color: {INK}; font-family: '{FONT_SERIF}', serif;"
            f"font-size: 24px; font-weight: 700;"
        )

        self.user_label = QLabel(f"@{self.user['username']}")
        self.user_label.setStyleSheet(
            f"color: {MUTED}; font-family: '{FONT_SANS}', sans-serif;"
            f"font-size: 12px;"
        )

        logout_btn = QPushButton("Sign out")
        logout_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        logout_btn.setStyleSheet(
            f"QPushButton {{ background: transparent; color: {MUTED};"
            f"border: 1px solid {MUTED}; border-radius: 8px;"
            f"padding: 4px 10px; font-size: 11px; }}"
            f"QPushButton:hover {{ color: {INK}; border-color: {INK}; }}"
        )
        logout_btn.clicked.connect(self._logout)

        header.addWidget(title)
        header.addStretch()
        header.addWidget(self.user_label)
        header.addSpacing(8)
        header.addWidget(logout_btn)
        v.addLayout(header)

        placeholder = QLabel(
            "Chat UI will go here.\nBackend + auth are working. ✅"
        )
        placeholder.setAlignment(Qt.AlignmentFlag.AlignCenter)
        placeholder.setStyleSheet(
            f"color: {MUTED}; font-family: '{FONT_SANS}', sans-serif;"
            f"font-size: 13px;"
        )
        v.addStretch()
        v.addWidget(placeholder)
        v.addStretch()

    def _logout(self):
        self.api.clear_token()
        self.close()
        if self.on_logout:
            self.on_logout()