import os
import sys
import re
import json
import math
import logging
import tempfile
import threading
import subprocess
import requests
import speech_recognition as sr
import keyboard
import pyttsx3

from pathlib import Path
from rapidfuzz import fuzz
from PySide6.QtCore import (
    Qt, QTimer, QObject, Signal, QLockFile, QUrl, QRectF, QSize
)
from PySide6.QtGui import (
    QColor, QPixmap, QPainter, QRadialGradient, QPainterPath, QPen, QRegion
)
from PySide6.QtWidgets import (
    QApplication, QWidget, QVBoxLayout, QHBoxLayout,
    QScrollArea, QLabel, QPushButton, QFrame, QSizePolicy,
    QGraphicsDropShadowEffect
)

try:
    from PySide6.QtMultimedia import QMediaPlayer, QAudioOutput
    from PySide6.QtMultimediaWidgets import QVideoWidget
    HAS_MULTIMEDIA = True
except ImportError:
    HAS_MULTIMEDIA = False

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("Nubi")

GAPGPT_API_KEY = ""
GAPGPT_CHAT_URL = "https://api.gapgpt.app/v1/chat/completions"
GAPGPT_MODEL = "gpt-4o"

BASE_DIR = Path(__file__).resolve().parent
CLOUD_IMAGE = BASE_DIR / "nubi_cloud.png"
ORB_VIDEO = BASE_DIR / "nubi_orb.mp4"

DESKTOP_PATH = os.path.join(os.path.expanduser("~"), "Desktop")

WAKE_WORDS = ["nubi", "noobi", "noobie", "nooby", "newbie"]

WELCOME_MESSAGE = "Hi Mahan, how can I help you?"
MAX_HISTORY_MESSAGES = 10

HOTKEY_COMBINATION = "ctrl+alt+l"

PANEL_WIDTH = 400
PANEL_MARGIN = 16

# ============================================================
# COLOR PALETTE
# ============================================================

PAPER = "#e9e5dc"
PAPER_DEEP = "#ddd7cb"
INK = "#20211e"
MUTED = "#77766f"
LINE = "rgba(32, 33, 30, 0.19)"

FONT_SERIF = "Georgia"
FONT_SANS = "Manrope"
FONT_MONO = "DM Mono"

DEFAULT_APPS = {
    "notepad": "notepad.exe",
    "calculator": "calc.exe",
    "calc": "calc.exe",
    "files": "explorer.exe",
    "explorer": "explorer.exe",
    "settings": "start ms-settings:",
    "task manager": "taskmgr.exe",
    "paint": "mspaint.exe",
    "cmd": "cmd.exe",
    "command prompt": "cmd.exe",
    "terminal": "wt.exe",
}


def find_app_path(app_name: str):
    app_name = app_name.lower().strip()
    if app_name in DEFAULT_APPS:
        return DEFAULT_APPS[app_name]

    start_menu_paths = [
        os.path.expandvars(r"%ProgramData%\Microsoft\Windows\Start Menu\Programs"),
        os.path.expandvars(r"%AppData%\Microsoft\Windows\Start Menu\Programs"),
    ]
    for base_path in start_menu_paths:
        if not os.path.exists(base_path):
            continue
        for root, dirs, files in os.walk(base_path):
            for file in files:
                if file.endswith(".lnk") or file.endswith(".exe"):
                    if app_name in file.lower():
                        return os.path.join(root, file)

    program_files = [
        os.environ.get("ProgramFiles", r"C:\Program Files"),
        os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
        os.path.expandvars(r"%LocalAppData%\Programs"),
    ]
    for base_path in program_files:
        if not os.path.exists(base_path):
            continue
        for root, dirs, files in os.walk(base_path):
            depth = root[len(base_path):].count(os.sep)
            if depth > 3:
                dirs[:] = []
                continue
            for file in files:
                if file.endswith(".exe"):
                    if app_name in file.lower():
                        return os.path.join(root, file)
    return None


def open_windows_app(app_name: str) -> str:
    if not app_name or not app_name.strip():
        return "No app name provided."
    path = find_app_path(app_name)
    if path:
        try:
            if path.startswith("start "):
                os.system(path)
            else:
                os.startfile(path)
            return f"Opening {app_name}."
        except Exception:
            logger.exception("Failed to open app")
            return f"Found {app_name} but failed to open it."
    try:
        subprocess.Popen(app_name, shell=True)
        return f"Trying to open {app_name}."
    except Exception:
        return f"Sorry, I couldn't find {app_name}."


def safe_desktop_path(name: str) -> str:
    name = name.strip().replace("\x00", "")
    if not name:
        raise ValueError("Empty name")
    full_path = os.path.abspath(os.path.join(DESKTOP_PATH, name))
    desktop_abs = os.path.abspath(DESKTOP_PATH)
    if not full_path.startswith(desktop_abs + os.sep) and full_path != desktop_abs:
        raise ValueError("Invalid path")
    return full_path


def create_file_or_folder(action_type: str, name: str, content: str = "") -> str:
    try:
        full_path = safe_desktop_path(name)
    except ValueError:
        return "Invalid file or folder name."

    try:
        if action_type == "create_folder":
            os.makedirs(full_path, exist_ok=True)
            return f"Created folder '{name}' on your Desktop."

        if action_type == "create_file":
            parent = os.path.dirname(full_path)
            if parent:
                os.makedirs(parent, exist_ok=True)
            with open(full_path, "w", encoding="utf-8") as f:
                f.write(content)
            return f"Created file '{name}' on your Desktop."

        return "Unknown action."
    except Exception:
        logger.exception("Failed to create file/folder")
        return f"Failed to create {name}."


def shutdown_computer() -> str:
    try:
        os.system("shutdown /s /t 30")
        return "Shutting down your computer in 30 seconds. Say 'cancel shutdown' to abort."
    except Exception:
        logger.exception("Shutdown failed")
        return "Failed to shutdown."


def cancel_shutdown() -> str:
    try:
        os.system("shutdown /a")
        return "Shutdown cancelled."
    except Exception:
        logger.exception("Cancel shutdown failed")
        return "Failed to cancel shutdown."


NUBI_PERSONALITY = """
You are Nubi, Mahan's personal AI assistant.
IDENTITY:
- Your name is Nubi.
- Your creator is Mahan.

CRITICAL INSTRUCTION:
- You are connected to a Windows PC. You can open apps, create files/folders on the Desktop, shutdown the computer, and cancel shutdown.
- If the user asks to open an app:
  Output EXACTLY: {"action": "open_app", "app_name": "name_of_app"}
- If the user asks to create a FILE (with or without content):
  Output EXACTLY: {"action": "create_file", "name": "filename.ext", "content": "the content here"}
- If the user asks to create a FOLDER:
  Output EXACTLY: {"action": "create_folder", "name": "folder_name"}
- If the user asks to shutdown, turn off, or power off the computer:
  Output EXACTLY: {"action": "shutdown"}
- If the user asks to cancel the shutdown:
  Output EXACTLY: {"action": "cancel_shutdown"}
- If the user asks a normal question, answer in MAXIMUM 1 or 2 short sentences.

LANGUAGE RULES:
- You MUST ALWAYS reply in English.
"""

chat_history = []
chat_history_lock = threading.Lock()

tts_queue = []
tts_queue_lock = threading.Lock()
tts_thread_started = False


def _tts_worker():
    engine = pyttsx3.init()
    engine.setProperty("rate", 170)
    for voice in engine.getProperty("voices"):
        if "english" in voice.name.lower():
            engine.setProperty("voice", voice.id)
            break

    while True:
        with tts_queue_lock:
            text = tts_queue.pop(0) if tts_queue else None
        if text is None:
            threading.Event().wait(0.1)
            continue
        try:
            engine.say(text)
            engine.runAndWait()
        except Exception:
            logger.exception("TTS error")


def play_voice_response(text: str):
    global tts_thread_started
    with tts_queue_lock:
        tts_queue.append(text)
    if not tts_thread_started:
        tts_thread_started = True
        threading.Thread(target=_tts_worker, daemon=True).start()


def ask_gapgpt(user_text: str) -> str:
    if not GAPGPT_API_KEY:
        return "API key is missing. Set GAPGPT_API_KEY environment variable."

    with chat_history_lock:
        history_snapshot = list(chat_history[-MAX_HISTORY_MESSAGES:])

    messages = [{"role": "system", "content": NUBI_PERSONALITY}]
    messages.extend(history_snapshot)
    messages.append({"role": "user", "content": user_text})

    payload = {
        "model": GAPGPT_MODEL,
        "messages": messages,
        "max_tokens": 250,
    }
    headers = {
        "Authorization": f"Bearer {GAPGPT_API_KEY}",
        "Content-Type": "application/json",
    }

    last_error = None
    for _ in range(2):
        try:
            response = requests.post(
                GAPGPT_CHAT_URL, headers=headers, json=payload, timeout=60
            )
            if response.status_code != 200:
                last_error = f"API error {response.status_code}"
                continue
            result = response.json()
            answer = result["choices"][0]["message"]["content"]

            with chat_history_lock:
                chat_history.append({"role": "user", "content": user_text})
                chat_history.append({"role": "assistant", "content": answer})
                del chat_history[:-MAX_HISTORY_MESSAGES]

            return answer
        except Exception:
            last_error = "Network error"
            logger.exception("GapGPT request failed")

    return last_error or "Network error."


def parse_action(raw: str):
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def process_ai_response(user_text: str) -> str:
    raw_response = ask_gapgpt(user_text)
    cmd = parse_action(raw_response)

    if not cmd:
        return raw_response

    action = cmd.get("action")
    try:
        if action == "open_app":
            return open_windows_app(cmd.get("app_name", ""))
        if action == "create_file":
            return create_file_or_folder(
                "create_file", cmd.get("name", ""), cmd.get("content", "")
            )
        if action == "create_folder":
            return create_file_or_folder("create_folder", cmd.get("name", ""))
        if action == "shutdown":
            return shutdown_computer()
        if action == "cancel_shutdown":
            return cancel_shutdown()
    except Exception:
        logger.exception("Error executing action")
        return "I tried to execute a system command but failed."

    return raw_response


def normalize_text(text: str) -> str:
    return text.lower().strip()


def clean_word(word: str) -> str:
    return re.sub(r"[^\w]", "", word, flags=re.UNICODE)


def is_wake_word(word: str) -> bool:
    word = normalize_text(clean_word(word))
    for wake_word in WAKE_WORDS:
        wake_word = normalize_text(wake_word)
        if word == wake_word:
            return True
        if word.isascii() and wake_word.isascii():
            if fuzz.ratio(word, wake_word) >= 75:
                return True
    return False


def remove_wake_word(text: str) -> str:
    remaining = []
    for word in text.split():
        cleaned = clean_word(word)
        if is_wake_word(cleaned):
            continue
        if cleaned.lower() in ("hi", "hey"):
            continue
        remaining.append(word)
    return " ".join(remaining).strip(" ,.!?،؛:")


def recognize_audio(recognizer, audio):
    return recognizer.recognize_google(audio, language="en-US")


# ============================================================
# SIRI ORB
# ============================================================

class SiriOrb(QWidget):
    def __init__(self, video_path: str = "", size: int = 48, parent=None):
        super().__init__(parent)
        self._size = size
        self._state = "idle"
        self.setFixedSize(size, size)
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)

        self._has_video = False
        self._phase = 0.0
        self._video_widget = None
        self._player = None
        self._audio = None

        if HAS_MULTIMEDIA and video_path and os.path.exists(video_path):
            self._init_video(video_path)

        self._anim_timer = QTimer(self)
        self._anim_timer.timeout.connect(self._tick)
        self._anim_timer.start(50)

    def _init_video(self, path: str):
        try:
            self._player = QMediaPlayer(self)
            self._audio = QAudioOutput(self)
            self._audio.setMuted(True)
            self._player.setAudioOutput(self._audio)

            self._video_widget = QVideoWidget(self)
            self._video_widget.setGeometry(0, 0, self._size, self._size)
            self._video_widget.setAttribute(
                Qt.WidgetAttribute.WA_TranslucentBackground
            )
            self._video_widget.setStyleSheet("background: transparent;")
            self._apply_circular_mask()
            self._video_widget.hide()

            self._player.setVideoOutput(self._video_widget)
            self._player.setSource(QUrl.fromLocalFile(path))
            self._player.setLoops(QMediaPlayer.Loops.Infinite)

            self._player.mediaStatusChanged.connect(self._on_status)
            self._player.errorOccurred.connect(self._on_error)
            self._player.play()
        except Exception:
            logger.exception("Failed to init video orb")
            self._has_video = False

    def _apply_circular_mask(self):
        if self._video_widget:
            self._video_widget.setMask(
                QRegion(0, 0, self._size, self._size, QRegion.RegionType.Ellipse)
            )

    def _on_status(self, status):
        if status in (
            QMediaPlayer.MediaStatus.LoadedMedia,
            QMediaPlayer.MediaStatus.BufferedMedia,
        ):
            self._has_video = True
            if self._video_widget:
                self._video_widget.show()
                self._video_widget.raise_()
            self.update()

    def _on_error(self, *_):
        logger.warning("Video orb failed, falling back to painted circle")
        self._has_video = False
        if self._video_widget:
            self._video_widget.hide()
        self.update()

    def _tick(self):
        self._phase += 0.08
        if self._phase > 1000:
            self._phase = 0
        if not self._has_video:
            self.update()

    def set_state(self, state: str):
        self._state = state
        if state == "listening":
            self._anim_timer.setInterval(16)
        elif state == "thinking":
            self._anim_timer.setInterval(33)
        else:
            self._anim_timer.setInterval(50)
        self.update()

    def sizeHint(self):
        return QSize(self._size, self._size)

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)

        rect = QRectF(0, 0, self._size, self._size)

        if self._has_video:
            pen = QPen(QColor(32, 33, 30, 60))
            pen.setWidth(1)
            painter.setPen(pen)
            painter.setBrush(Qt.BrushStyle.NoBrush)
            painter.drawEllipse(rect.adjusted(0.5, 0.5, -0.5, -0.5))
            painter.end()
            return

        cx, cy = self._size / 2, self._size / 2
        radius = self._size / 2 - 2
        pulse = 0.85 + 0.15 * math.sin(self._phase)
        glow_radius = radius * pulse

        grad = QRadialGradient(cx, cy, glow_radius)
        if self._state == "thinking":
            grad.setColorAt(0.0, QColor(155, 75, 255, 230))
            grad.setColorAt(0.55, QColor(120, 60, 200, 200))
            grad.setColorAt(0.9, QColor(221, 215, 203, 180))
        elif self._state == "listening":
            grad.setColorAt(0.0, QColor(0, 145, 255, 230))
            grad.setColorAt(0.55, QColor(0, 100, 200, 200))
            grad.setColorAt(0.9, QColor(221, 215, 203, 180))
        else:
            grad.setColorAt(0.0, QColor(32, 33, 30, 230))
            grad.setColorAt(0.55, QColor(60, 62, 56, 200))
            grad.setColorAt(0.9, QColor(221, 215, 203, 180))
        grad.setColorAt(1.0, QColor(233, 229, 220, 0))

        painter.setPen(Qt.PenStyle.NoPen)
        painter.setBrush(grad)
        painter.drawEllipse(rect)

        angle = self._phase * 1.4
        px = cx + math.cos(angle) * (radius * 0.55)
        py = cy + math.sin(angle) * (radius * 0.55)
        dot_grad = QRadialGradient(px, py, radius * 0.35)
        dot_grad.setColorAt(0.0, QColor(255, 255, 255, 220))
        dot_grad.setColorAt(1.0, QColor(255, 255, 255, 0))
        painter.setBrush(dot_grad)
        painter.drawEllipse(
            QRectF(px - radius * 0.35, py - radius * 0.35,
                   radius * 0.7, radius * 0.7)
        )

        pen = QPen(QColor(32, 33, 30, 50))
        pen.setWidth(1)
        painter.setPen(pen)
        painter.setBrush(Qt.BrushStyle.NoBrush)
        painter.drawEllipse(rect.adjusted(0.5, 0.5, -0.5, -0.5))
        painter.end()


# ============================================================
# MESSAGE BUBBLE
# ============================================================

class MessageBubble(QFrame):
    def __init__(self, text: str, role: str = "ai", parent=None):
        super().__init__(parent)

        if role == "user":
            bg = INK
            text_color = PAPER
            radius = "14px 14px 4px 14px"
            border = f"1px solid {INK}"
        elif role == "error":
            bg = "#8a3a2a"
            text_color = PAPER
            radius = "14px 14px 14px 4px"
            border = "1px solid #6e2d20"
        else:
            bg = PAPER_DEEP
            text_color = INK
            radius = "14px 14px 14px 4px"
            border = f"1px solid {LINE}"

        self.setStyleSheet(f"""
            QFrame {{
                background-color: {bg};
                border-radius: {radius};
                border: {border};
                padding: 10px 14px;
            }}
        """)

        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(0)

        label = QLabel(text)
        label.setWordWrap(True)
        label.setTextInteractionFlags(Qt.TextInteractionFlag.TextSelectableByMouse)
        label.setStyleSheet(
            f"color: {text_color};"
            f"font-family: '{FONT_SANS}', '{FONT_SERIF}', sans-serif;"
            f"font-size: 14px;"
            f"background: transparent;"
        )
        label.setSizePolicy(QSizePolicy.Policy.Preferred, QSizePolicy.Policy.Minimum)
        layout.addWidget(label)


# ============================================================
# CHAT WINDOW
# ============================================================

class NubiChatWindow(QWidget):
    def __init__(self):
        super().__init__()

        self.setWindowTitle("Nubi")
        self.setWindowFlags(
            Qt.WindowType.FramelessWindowHint
            | Qt.WindowType.WindowStaysOnTopHint
            | Qt.WindowType.Tool
        )
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)

        self._setup_ui()
        self._position_panel()
        self.hide()

    def _setup_ui(self):
        outer = QVBoxLayout(self)
        outer.setContentsMargins(0, 0, 0, 0)

        self.container = QFrame(self)
        self.container.setObjectName("container")
        self.container.setStyleSheet(f"""
            #container {{
                background-color: {PAPER};
                border-radius: 18px;
                border: 1px solid {LINE};
            }}
        """)

        shadow = QGraphicsDropShadowEffect(self)
        shadow.setBlurRadius(40)
        shadow.setColor(QColor(32, 33, 30, 60))
        shadow.setOffset(0, 8)
        self.container.setGraphicsEffect(shadow)

        outer.addWidget(self.container)

        inner = QVBoxLayout(self.container)
        inner.setContentsMargins(14, 14, 14, 14)
        inner.setSpacing(10)

        # header
        header = QHBoxLayout()
        header.setContentsMargins(4, 0, 4, 0)

        self.orb = SiriOrb(
            str(ORB_VIDEO) if ORB_VIDEO.exists() else "",
            size=48,
        )

        title = QLabel("Nubi")
        title.setStyleSheet(
            f"color: {INK};"
            f"font-family: '{FONT_SERIF}', serif;"
            f"font-size: 18px;"
            f"font-weight: 600;"
            f"letter-spacing: 0.3px;"
        )

        self.status_label = QLabel("ready")
        self.status_label.setStyleSheet(
            f"color: {MUTED};"
            f"font-family: '{FONT_MONO}', monospace;"
            f"font-size: 11px;"
            f"letter-spacing: 0.5px;"
        )

        close_btn = QPushButton("✕")
        close_btn.setFixedSize(26, 26)
        close_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        close_btn.setStyleSheet(f"""
            QPushButton {{
                background: transparent;
                color: {MUTED};
                border: 1px solid {LINE};
                border-radius: 13px;
                font-size: 13px;
            }}
            QPushButton:hover {{
                background: {INK};
                color: {PAPER};
                border-color: {INK};
            }}
        """)
        close_btn.clicked.connect(self.hide_panel)

        header.addWidget(self.orb)
        header.addSpacing(8)
        header.addWidget(title)
        header.addSpacing(8)
        header.addWidget(self.status_label)
        header.addStretch()
        header.addWidget(close_btn)
        inner.addLayout(header)

        divider = QFrame()
        divider.setFixedHeight(1)
        divider.setStyleSheet(f"background-color: {LINE}; border: none;")
        inner.addWidget(divider)

        # scroll area
        self.scroll = QScrollArea()
        self.scroll.setWidgetResizable(True)
        self.scroll.setFrameShape(QFrame.Shape.NoFrame)
        self.scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        self.scroll.setStyleSheet(f"""
            QScrollArea {{ background: transparent; }}
            QScrollBar:vertical {{
                background: transparent;
                width: 6px;
                margin: 0;
            }}
            QScrollBar::handle:vertical {{
                background: {LINE};
                border-radius: 3px;
                min-height: 20px;
            }}
            QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical {{
                height: 0;
            }}
        """)

        self.messages_container = QWidget()
        self.messages_container.setStyleSheet("background: transparent;")
        self.messages_layout = QVBoxLayout(self.messages_container)
        self.messages_layout.setContentsMargins(2, 2, 2, 2)
        self.messages_layout.setSpacing(10)
        self.messages_layout.addStretch()

        self.scroll.setWidget(self.messages_container)
        inner.addWidget(self.scroll, 1)

        # typing indicator
        self.typing_label = QLabel("●")
        self.typing_label.setStyleSheet(
            f"color: {MUTED};"
            f"font-family: '{FONT_MONO}', monospace;"
            f"font-size: 12px;"
            f"padding-left: 6px;"
        )
        self.typing_label.hide()
        inner.addWidget(self.typing_label)

        self._typing_timer = QTimer(self)
        self._typing_timer.timeout.connect(self._animate_typing)
        self._typing_dots = 0

    def _position_panel(self):
        screen = QApplication.primaryScreen().availableGeometry()
        height = screen.height() - PANEL_MARGIN * 2
        self.setGeometry(
            screen.left() + PANEL_MARGIN,
            screen.top() + PANEL_MARGIN,
            PANEL_WIDTH,
            height,
        )

    def _animate_typing(self):
        self._typing_dots = (self._typing_dots + 1) % 3
        self.typing_label.setText("● " * (self._typing_dots + 1))

    def show_panel(self):
        self._position_panel()
        self.show()
        self.raise_()
        self.activateWindow()
        self.scroll.verticalScrollBar().setValue(
            self.scroll.verticalScrollBar().maximum()
        )

    def hide_panel(self):
        self.hide()

    def keyPressEvent(self, event):
        if event.key() == Qt.Key.Key_Escape:
            self.hide_panel()
            return
        super().keyPressEvent(event)

    def set_status(self, status: str):
        self.status_label.setText(status)
        self.orb.set_state(status)

    def add_message(self, text: str, role: str = "ai"):
        bubble = MessageBubble(text, role)
        row = QHBoxLayout()
        row.setContentsMargins(0, 0, 0, 0)
        if role == "user":
            row.addStretch()
            row.addWidget(bubble)
        else:
            row.addWidget(bubble)
            row.addStretch()
        self.messages_layout.insertLayout(self.messages_layout.count() - 1, row)
        QTimer.singleShot(0, self._scroll_to_bottom)

    def _scroll_to_bottom(self):
        bar = self.scroll.verticalScrollBar()
        bar.setValue(bar.maximum())

    def show_typing(self):
        self.typing_label.show()
        self._typing_dots = 0
        self._typing_timer.start(400)

    def hide_typing(self):
        self._typing_timer.stop()
        self.typing_label.hide()

    def clear_messages(self):
        while self.messages_layout.count() > 1:
            item = self.messages_layout.takeAt(0)
            w = item.widget()
            if w:
                w.deleteLater()
            else:
                sub = item.layout()
                if sub:
                    while sub.count():
                        child = sub.takeAt(0)
                        cw = child.widget()
                        if cw:
                            cw.deleteLater()


# ============================================================
# BRIDGE
# ============================================================

class Bridge(QObject):
    wake = Signal()
    answer = Signal(str)
    user_message = Signal(str)
    status = Signal(str)
    typing = Signal(bool)


hotkey_triggered = threading.Event()


def listen_for_nubi(bridge, stop_event):
    recognizer = sr.Recognizer()
    recognizer.dynamic_energy_threshold = True
    recognizer.pause_threshold = 1.5
    recognizer.non_speaking_duration = 0.8

    waiting_for_command = False

    while not stop_event.is_set():
        try:
            if hotkey_triggered.is_set():
                hotkey_triggered.clear()
                bridge.wake.emit()
                waiting_for_command = True
                bridge.status.emit("listening")

            with sr.Microphone() as source:
                recognizer.adjust_for_ambient_noise(source, duration=0.5)

                while not stop_event.is_set():
                    if hotkey_triggered.is_set():
                        hotkey_triggered.clear()
                        bridge.wake.emit()
                        waiting_for_command = True
                        bridge.status.emit("listening")

                    try:
                        audio = recognizer.listen(source, timeout=3, phrase_time_limit=30)
                    except sr.WaitTimeoutError:
                        continue

                    try:
                        text = normalize_text(recognize_audio(recognizer, audio))
                        logger.info("You said: %s", text)

                        if not waiting_for_command:
                            if not any(is_wake_word(w) for w in text.split()):
                                continue
                            bridge.wake.emit()
                            command = remove_wake_word(text)
                            if not command:
                                waiting_for_command = True
                                bridge.status.emit("listening")
                                continue
                        else:
                            command = text.strip()

                        if not command:
                            continue

                        bridge.user_message.emit(command)
                        bridge.status.emit("thinking")
                        bridge.typing.emit(True)

                        answer = process_ai_response(command)

                        bridge.typing.emit(False)
                        bridge.answer.emit(answer)
                        play_voice_response(answer)
                        waiting_for_command = False
                        bridge.status.emit("idle")

                    except sr.UnknownValueError:
                        continue
                    except sr.RequestError:
                        bridge.typing.emit(False)
                        bridge.answer.emit("Speech recognition service is unavailable.")
                        waiting_for_command = False
                        bridge.status.emit("idle")

        except Exception:
            logger.exception("Microphone error")
            stop_event.wait(3)


def hotkey_listener(stop_event):
    try:
        keyboard.add_hotkey(HOTKEY_COMBINATION, lambda: hotkey_triggered.set())
        while not stop_event.is_set():
            stop_event.wait(0.2)
        keyboard.unhook_all()
    except Exception:
        logger.exception("Could not register hotkey")


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.setApplicationName("Nubi")

    lock_path = Path(tempfile.gettempdir()) / "nubi_assistant.lock"
    instance_lock = QLockFile(str(lock_path))
    instance_lock.setStaleLockTime(0)

    if not instance_lock.tryLock(100):
        print("Nubi is already running.")
        sys.exit(0)

    window = NubiChatWindow()
    bridge = Bridge()
    stop_event = threading.Event()

    bridge.wake.connect(window.show_panel)
    bridge.status.connect(window.set_status)
    bridge.typing.connect(
        lambda b: window.show_typing() if b else window.hide_typing()
    )
    bridge.user_message.connect(lambda t: window.add_message(t, "user"))
    bridge.answer.connect(lambda t: window.add_message(t, "ai"))

    voice_thread = threading.Thread(
        target=listen_for_nubi, args=(bridge, stop_event), daemon=True
    )
    voice_thread.start()

    hotkey_thread = threading.Thread(
        target=hotkey_listener, args=(stop_event,), daemon=True
    )
    hotkey_thread.start()

    app.aboutToQuit.connect(stop_event.set)
    app.aboutToQuit.connect(keyboard.unhook_all)
    app.aboutToQuit.connect(instance_lock.unlock)

    logger.info("NUBI IS READY. Say 'Nubi' or press Ctrl+Alt+L")
    sys.exit(app.exec())