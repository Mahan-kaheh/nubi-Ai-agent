from PySide6.QtCore import Qt, Signal
from PySide6.QtWidgets import (
    QWidget, QVBoxLayout, QLabel, QLineEdit,
    QPushButton, QStackedWidget
)
from theme import (
    PAPER, PAPER_DEEP, INK, MUTED, LINE,
    FONT_SERIF, FONT_SANS, ERROR_COLOR
)


class AuthWindow(QWidget):
    login_success = Signal(dict)

    def __init__(self, api_client):
        super().__init__()
        self.api = api_client
        self.setWindowTitle("Nubi — Sign in")
        self.setFixedSize(420, 560)
        self.setStyleSheet(f"background-color: {PAPER};")
        self._build_ui()

    def _build_ui(self):
        layout = QVBoxLayout(self)
        layout.setContentsMargins(40, 40, 40, 40)
        layout.setSpacing(16)

        title = QLabel("Nubi")
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        title.setStyleSheet(
            f"color: {INK}; font-family: '{FONT_SERIF}', serif;"
            f"font-size: 36px; font-weight: 700;"
        )
        layout.addWidget(title)

        subtitle = QLabel("Your personal AI assistant")
        subtitle.setAlignment(Qt.AlignmentFlag.AlignCenter)
        subtitle.setStyleSheet(
            f"color: {MUTED}; font-family: '{FONT_SANS}', sans-serif;"
            f"font-size: 13px;"
        )
        layout.addWidget(subtitle)

        layout.addSpacing(20)

        self.stack = QStackedWidget()
        self.stack.addWidget(self._build_login_page())
        self.stack.addWidget(self._build_register_page())
        layout.addWidget(self.stack)

        self.error_label = QLabel("")
        self.error_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.error_label.setWordWrap(True)
        self.error_label.setStyleSheet(
            f"color: {ERROR_COLOR}; font-family: '{FONT_SANS}', sans-serif;"
            f"font-size: 12px;"
        )
        layout.addWidget(self.error_label)

        layout.addStretch()

    def _input_style(self):
        return f"""
            QLineEdit {{
                background-color: {PAPER_DEEP};
                color: {INK};
                border: 1px solid {LINE};
                border-radius: 10px;
                padding: 10px 14px;
                font-family: '{FONT_SANS}', sans-serif;
                font-size: 14px;
            }}
            QLineEdit:focus {{
                border: 1px solid {INK};
            }}
        """

    def _button_style(self):
        return f"""
            QPushButton {{
                background-color: {INK};
                color: {PAPER};
                border: none;
                border-radius: 10px;
                padding: 12px;
                font-family: '{FONT_SANS}', sans-serif;
                font-size: 14px;
                font-weight: 600;
            }}
            QPushButton:hover {{
                background-color: #000000;
            }}
            QPushButton:disabled {{
                background-color: {MUTED};
            }}
        """

    def _link_style(self):
        return f"""
            QPushButton {{
                background: transparent;
                color: {MUTED};
                border: none;
                font-family: '{FONT_SANS}', sans-serif;
                font-size: 12px;
            }}
            QPushButton:hover {{
                color: {INK};
            }}
        """

    def _build_login_page(self):
        page = QWidget()
        v = QVBoxLayout(page)
        v.setSpacing(12)

        self.login_username = QLineEdit()
        self.login_username.setPlaceholderText("Username")
        self.login_username.setStyleSheet(self._input_style())

        self.login_password = QLineEdit()
        self.login_password.setPlaceholderText("Password")
        self.login_password.setEchoMode(QLineEdit.EchoMode.Password)
        self.login_password.setStyleSheet(self._input_style())
        self.login_password.returnPressed.connect(self._do_login)

        self.login_btn = QPushButton("Sign in")
        self.login_btn.setStyleSheet(self._button_style())
        self.login_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.login_btn.clicked.connect(self._do_login)

        switch = QPushButton("Don't have an account? Sign up")
        switch.setStyleSheet(self._link_style())
        switch.setCursor(Qt.CursorShape.PointingHandCursor)
        switch.clicked.connect(lambda: self.stack.setCurrentIndex(1))

        v.addWidget(self.login_username)
        v.addWidget(self.login_password)
        v.addSpacing(8)
        v.addWidget(self.login_btn)
        v.addSpacing(8)
        v.addWidget(switch, alignment=Qt.AlignmentFlag.AlignCenter)
        v.addStretch()
        return page

    def _build_register_page(self):
        page = QWidget()
        v = QVBoxLayout(page)
        v.setSpacing(12)

        self.reg_username = QLineEdit()
        self.reg_username.setPlaceholderText("Username (3-32 chars)")
        self.reg_username.setStyleSheet(self._input_style())

        self.reg_email = QLineEdit()
        self.reg_email.setPlaceholderText("Email")
        self.reg_email.setStyleSheet(self._input_style())

        self.reg_password = QLineEdit()
        self.reg_password.setPlaceholderText("Password (min 8 chars)")
        self.reg_password.setEchoMode(QLineEdit.EchoMode.Password)
        self.reg_password.setStyleSheet(self._input_style())
        self.reg_password.returnPressed.connect(self._do_register)

        self.reg_btn = QPushButton("Create account")
        self.reg_btn.setStyleSheet(self._button_style())
        self.reg_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.reg_btn.clicked.connect(self._do_register)

        switch = QPushButton("Already have an account? Sign in")
        switch.setStyleSheet(self._link_style())
        switch.setCursor(Qt.CursorShape.PointingHandCursor)
        switch.clicked.connect(lambda: self.stack.setCurrentIndex(0))

        v.addWidget(self.reg_username)
        v.addWidget(self.reg_email)
        v.addWidget(self.reg_password)
        v.addSpacing(8)
        v.addWidget(self.reg_btn)
        v.addSpacing(8)
        v.addWidget(switch, alignment=Qt.AlignmentFlag.AlignCenter)
        v.addStretch()
        return page

    def _set_error(self, msg: str):
        self.error_label.setText(msg)

    def _set_busy(self, busy: bool):
        self.login_btn.setDisabled(busy)
        self.reg_btn.setDisabled(busy)

    def _do_login(self):
        self._set_error("")
        username = self.login_username.text().strip()
        password = self.login_password.text()
        if not username or not password:
            self._set_error("Please fill all fields.")
            return
        self._set_busy(True)
        try:
            status, data = self.api.login(username, password)
        except Exception:
            self._set_error("Cannot reach server. Is the backend running?")
            self._set_busy(False)
            return
        self._set_busy(False)
        if status == 200:
            self.login_success.emit(data["user"])
        else:
            self._set_error(data.get("error", "Login failed."))

    def _do_register(self):
        self._set_error("")
        username = self.reg_username.text().strip()
        email = self.reg_email.text().strip()
        password = self.reg_password.text()
        if not username or not email or not password:
            self._set_error("Please fill all fields.")
            return
        self._set_busy(True)
        try:
            status, data = self.api.register(username, email, password)
        except Exception:
            self._set_error("Cannot reach server. Is the backend running?")
            self._set_busy(False)
            return
        self._set_busy(False)
        if status == 201:
            self.login_success.emit(data["user"])
        else:
            self._set_error(data.get("error", "Registration failed."))