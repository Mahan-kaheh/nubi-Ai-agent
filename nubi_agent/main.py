import os
import sys
import re
import math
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
    Qt, QTimer, QObject, Signal, QPropertyAnimation,
    QEasingCurve, QRect, QRectF, QLockFile
)
from PySide6.QtGui import (
    QPainter, QColor, QPixmap, QFont, QRadialGradient, QPen
)
from PySide6.QtWidgets import (
    QApplication, QWidget
)

# ============================================================
# API KEYS & SETTINGS
# ============================================================

# ⚠️ PUT YOUR REAL GAPGPT API KEY HERE
GAPGPT_API_KEY = ""

GAPGPT_CHAT_URL = "https://api.gapgpt.app/v1/chat/completions"
GAPGPT_MODEL = "gpt-4o"

BASE_DIR = Path(__file__).resolve().parent
CLOUD_IMAGE = BASE_DIR / "nubi_cloud.png"

# The folder where Nubi will create files (Desktop)
DESKTOP_PATH = os.path.join(os.path.expanduser("~"), "Desktop")

WAKE_WORDS = ["nubi", "noobi", "noobie", "nooby", "newbie"]

WELCOME_MESSAGE = "Hi Mahan, how can I help you?"
MAX_HISTORY_MESSAGES = 10
SPEECH_LANGUAGES = ["en-US"]

# ============================================================
# SMART SYSTEM ACTIONS
# ============================================================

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

def find_app_path(app_name: str) -> str:
    app_name = app_name.lower().strip()
    if app_name in DEFAULT_APPS:
        return DEFAULT_APPS[app_name]

    start_menu_paths = [
        os.path.expandvars(r"%ProgramData%\Microsoft\Windows\Start Menu\Programs"),
        os.path.expandvars(r"%AppData%\Microsoft\Windows\Start Menu\Programs")
    ]
    
    for base_path in start_menu_paths:
        for root, dirs, files in os.walk(base_path):
            for file in files:
                if file.endswith(".lnk") or file.endswith(".exe"):
                    if app_name in file.lower():
                        return os.path.join(root, file)

    program_files = [
        os.environ.get("ProgramFiles", r"C:\Program Files"),
        os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
        os.path.expandvars(r"%LocalAppData%\Programs")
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
    path = find_app_path(app_name)
    if path:
        try:
            if path.startswith("start "):
                os.system(path)
            else:
                os.startfile(path)
            return f"Opening {app_name}."
        except Exception:
            return f"Found {app_name} but failed to open it."
    else:
        try:
            subprocess.Popen(app_name, shell=True)
            return f"Trying to open {app_name}."
        except Exception:
            return f"Sorry, I couldn't find {app_name}."

def create_file_or_folder(action_type: str, name: str, content: str = "") -> str:
    try:
        name = name.strip().replace("..", "").replace("/", "").replace("\\", "")
        full_path = os.path.join(DESKTOP_PATH, name)

        if action_type == "create_folder":
            os.makedirs(full_path, exist_ok=True)
            return f"Created folder '{name}' on your Desktop."
            
        elif action_type == "create_file":
            os.makedirs(os.path.dirname(full_path), exist_ok=True)
            with open(full_path, "w", encoding="utf-8") as f:
                f.write(content)
            return f"Created file '{name}' on your Desktop."
            
        return "Unknown action."
    except Exception as e:
        print(f"[System Error] {e}")
        return f"Failed to create {name}."

def shutdown_computer() -> str:
    """Initiates a system shutdown with a 10-second delay."""
    try:
        # /s = shutdown, /t 10 = 10 seconds delay
        os.system("shutdown /s /t 10")
        return "Shutting down your computer in 10 seconds."
    except Exception as e:
        print(f"[System Error] {e}")
        return "Failed to shutdown."

# ============================================================
# NUBI PERSONALITY (JSON TOOLS)
# ============================================================

NUBI_PERSONALITY = """
You are Nubi, Mahan's personal AI assistant.
IDENTITY:
- Your name is Nubi.
- Your creator is Mahan.

CRITICAL INSTRUCTION:
- You are connected to a Windows PC. You have the ability to open apps, create files/folders on the Desktop, and shutdown the computer.
- If the user asks to open an app:
  Output EXACTLY: {"action": "open_app", "app_name": "name_of_app"}
- If the user asks to create a FILE (with or without content):
  Output EXACTLY: {"action": "create_file", "name": "filename.ext", "content": "the content here"}
- If the user asks to create a FOLDER:
  Output EXACTLY: {"action": "create_folder", "name": "folder_name"}
- If the user asks to shutdown, turn off, or power off the computer:
  Output EXACTLY: {"action": "shutdown"}
- If the user asks a normal question, just answer in MAXIMUM 1 or 2 short sentences.

LANGUAGE RULES:
- You MUST ALWAYS reply in English.
"""

chat_history = []

# ============================================================
# TTS ENGINE
# ============================================================

def play_voice_response(text: str):
    try:
        engine = pyttsx3.init()
        engine.setProperty('rate', 170)
        voices = engine.getProperty('voices')
        for voice in voices:
            if "english" in voice.name.lower():
                engine.setProperty('voice', voice.id)
                break
        engine.say(text)
        engine.runAndWait()
    except Exception as e:
        print("TTS Error:", e)

# ============================================================
# AI FUNCTIONS
# ============================================================

def ask_gapgpt(user_text: str) -> str:
    global chat_history
    if not GAPGPT_API_KEY or GAPGPT_API_KEY == "YOUR_GAPGPT_API_KEY_HERE":
        return "API key is missing."

    messages = [{"role": "system", "content": NUBI_PERSONALITY}]
    for msg in chat_history[-MAX_HISTORY_MESSAGES:]:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": user_text})

    payload = {
        "model": GAPGPT_MODEL,
        "messages": messages,
        "max_tokens": 250
    }
    
    headers = {
        "Authorization": f"Bearer {GAPGPT_API_KEY}",
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(GAPGPT_CHAT_URL, headers=headers, json=payload, timeout=60)
        if response.status_code != 200:
            return "API error."
        result = response.json()
        answer = result["choices"][0]["message"]["content"]

        chat_history.append({"role": "user", "content": user_text})
        chat_history.append({"role": "assistant", "content": answer})
        chat_history = chat_history[-MAX_HISTORY_MESSAGES:]

        return answer
    except Exception:
        return "Network error."

def process_ai_response(user_text: str) -> str:
    raw_response = ask_gapgpt(user_text)
    
    if '"action":' in raw_response:
        try:
            action_match = re.search(r'"action":\s*"([^"]+)"', raw_response)
            if not action_match:
                return "Invalid system command."
            action = action_match.group(1)

            if action == "open_app":
                app_match = re.search(r'"app_name":\s*"([^"]+)"', raw_response)
                if app_match:
                    return open_windows_app(app_match.group(1))

            elif action == "create_file":
                name_match = re.search(r'"name":\s*"([^"]+)"', raw_response)
                content_match = re.search(r'"content":\s*"(.*?)"', raw_response, re.DOTALL)
                if name_match:
                    name = name_match.group(1)
                    content = content_match.group(1) if content_match else ""
                    content = content.replace("\\n", "\n")
                    return create_file_or_folder("create_file", name, content)

            elif action == "create_folder":
                name_match = re.search(r'"name":\s*"([^"]+)"', raw_response)
                if name_match:
                    return create_file_or_folder("create_folder", name_match.group(1))

            elif action == "shutdown":
                return shutdown_computer()
                
        except Exception as e:
            print("Error parsing tool command:", e)
            return "I tried to execute a system command but failed."

    return raw_response

# ============================================================
# TEXT / WAKE WORD HELPERS
# ============================================================

def normalize_text(text: str) -> str:
    return text.lower().strip()

def clean_word(word: str) -> str:
    return re.sub(r"[^\w]", "", word, flags=re.UNICODE)

def is_wake_word(word: str) -> bool:
    word = normalize_text(clean_word(word))
    for wake_word in WAKE_WORDS:
        wake_word = normalize_text(wake_word)
        if word == wake_word: return True
        if word.isascii() and wake_word.isascii():
            if fuzz.ratio(word, wake_word) >= 75: return True
    return False

def remove_wake_word(text: str) -> str:
    remaining = []
    for word in text.split():
        cleaned = clean_word(word)
        if is_wake_word(cleaned): continue
        if cleaned.lower() in ("hi", "hey"): continue
        remaining.append(word)
    return " ".join(remaining).strip(" ,.!?،؛:")

def recognize_audio(recognizer, audio):
    try:
        return recognizer.recognize_google(audio, language="en-US")
    except sr.UnknownValueError:
        raise
    except sr.RequestError:
        raise

# ============================================================
# SIGNAL BRIDGE
# ============================================================

class Bridge(QObject):
    wake = Signal()
    answer = Signal(str)
    status = Signal(str)

# ============================================================
# NUBI WINDOW
# ============================================================

class Nubi(QWidget):
    def __init__(self):
        super().__init__()

        self.setWindowTitle("Nubi")
        self.setWindowFlags(
            Qt.WindowType.FramelessWindowHint
            | Qt.WindowType.WindowStaysOnTopHint
            | Qt.WindowType.Tool
        )
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)
        self.setFocusPolicy(Qt.FocusPolicy.StrongFocus)

        self.cloud = QPixmap(str(CLOUD_IMAGE))
        self.cloud_size = 140
        self.bottom_margin = 120
        
        self.phase = 0.0
        self.visible_animation = False
        self.state = "idle"

        self.message = WELCOME_MESSAGE
        self.typed_text = ""
        self.char_index = 0

        self.animation_timer = QTimer(self)
        self.animation_timer.timeout.connect(self.animate)
        self.animation_timer.start(16)

        self.type_timer = QTimer(self)
        self.type_timer.timeout.connect(self.type_next_character)

        self.close_timer = QTimer(self)
        self.close_timer.setSingleShot(True)
        self.close_timer.timeout.connect(self.hide_nubi)

        self.fade = QPropertyAnimation(self, b"windowOpacity")
        self.fade.setDuration(450)
        self.fade.setEasingCurve(QEasingCurve.Type.OutCubic)
        self.fade.finished.connect(self.fade_finished)

        self.hide()

    def mousePressEvent(self, event):
        if event.button() == Qt.MouseButton.LeftButton:
            self.hide_nubi()

    def keyPressEvent(self, event):
        if event.key() == Qt.Key.Key_Escape:
            self.hide_nubi()
            return
        super().keyPressEvent(event)

    def set_message(self, message):
        self.message = str(message)
        self.typed_text = ""
        self.char_index = 0
        self.type_timer.start(22)
        self.update()

    def show_nubi(self):
        self.close_timer.stop()
        self.visible_animation = True
        self.state = "listening"

        self.fade.stop()
        self.setWindowOpacity(0.0)
        
        screen = QApplication.primaryScreen().geometry()
        self.setGeometry(screen)
        self.showFullScreen() 
        self.raise_()
        self.activateWindow()
        self.setFocus()

        self.set_message(WELCOME_MESSAGE)

        self.fade.setStartValue(0.0)
        self.fade.setEndValue(1.0)
        self.fade.start()

        self.close_timer.start(60000)
        self.update()

    def set_status(self, status):
        self.state = status
        if status == "listening":
            if not self.visible_animation: self.show_nubi()
        elif status == "thinking":
            self.close_timer.stop()
            self.visible_animation = True
            if not self.isVisible():
                self.setWindowOpacity(1.0)
                self.showFullScreen()
            self.raise_()
            self.activateWindow()
            self.setFocus()
            self.set_message("Thinking...")
        self.update()

    def show_answer(self, answer):
        self.close_timer.stop()
        self.visible_animation = True
        self.state = "answer"

        if not self.isVisible():
            self.setWindowOpacity(1.0)
            self.showFullScreen()

        self.raise_()
        self.activateWindow()
        self.setFocus()

        self.set_message(answer)
        self.close_timer.start(45000) 
        self.update()

    def hide_nubi(self):
        if not self.isVisible(): return
        self.type_timer.stop()
        self.visible_animation = False
        self.state = "idle"
        self.fade.stop()
        self.fade.setStartValue(self.windowOpacity())
        self.fade.setEndValue(0.0)
        self.fade.start()

    def fade_finished(self):
        if not self.visible_animation: self.hide()

    def type_next_character(self):
        if self.char_index < len(self.message):
            self.char_index += 1
            self.typed_text = self.message[:self.char_index]
            self.update()
        else:
            self.type_timer.stop()

    def animate(self):
        self.phase += 0.045
        if self.phase > 1000: self.phase = 0
        if self.visible_animation: self.update()

    def paintEvent(self, event):
        if not self.visible_animation: return

        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        painter.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)

        width = self.width()
        height = self.height()

        painter.setPen(Qt.PenStyle.NoPen)
        painter.setBrush(QColor(0, 0, 0, 160)) 
        painter.drawRect(0, 0, width, height)

        center_x = width / 2
        char_center_y = height - self.bottom_margin

        floating = math.sin(self.phase) * 6
        size = self.cloud_size
        x = int(center_x - size / 2)
        y = int(char_center_y - size / 2 + floating)
        
        if self.state == "thinking": glow_color = QColor(155, 75, 255)
        elif self.state == "answer": glow_color = QColor(0, 205, 255)
        else: glow_color = QColor(0, 145, 255)

        glow = QRadialGradient(center_x, char_center_y, size * 1.2)
        glow.setColorAt(0.0, QColor(glow_color.red(), glow_color.green(), glow_color.blue(), 120))
        glow.setColorAt(0.5, QColor(glow_color.red(), glow_color.green(), glow_color.blue(), 30))
        glow.setColorAt(1.0, QColor(0, 0, 0, 0))
        painter.setBrush(glow)
        painter.drawEllipse(int(center_x - size * 1.2), int(char_center_y - size * 1.2), size * 2.4, size * 2.4)

        for index in range(4):
            ring_phase = (self.phase * 0.8 + index * 1.5) % (math.pi * 2)
            progress = ring_phase / (math.pi * 2)
            ring_size = size * (1.0 + progress * 0.7)
            alpha = int(100 * (1 - progress))
            pen = QPen(QColor(glow_color.red(), glow_color.green(), glow_color.blue(), alpha))
            pen.setWidth(2)
            painter.setPen(pen)
            painter.setBrush(Qt.BrushStyle.NoBrush)
            painter.drawEllipse(int(center_x - ring_size / 2), int(char_center_y - ring_size / 2), int(ring_size), int(ring_size))

        painter.setPen(Qt.PenStyle.NoPen)
        if not self.cloud.isNull(): painter.drawPixmap(x, y, size, size, self.cloud)

        painter.setPen(QColor(255, 255, 255))
        painter.setFont(QFont("Segoe UI", 16, QFont.Weight.Medium))

        display_text = self.typed_text + ("|" if self.char_index < len(self.message) else "")

        text_rect = QRect(
            int(center_x - 350), 
            int(y - 150 - 20), 
            700, 
            150
        )
        painter.drawText(
            text_rect,
            Qt.AlignmentFlag.AlignHCenter | Qt.AlignmentFlag.AlignBottom | Qt.TextFlag.TextWordWrap,
            display_text,
        )
        painter.end()

# ============================================================
# VOICE RECOGNITION & HOTKEY
# ============================================================

hotkey_triggered = threading.Event()

def listen_for_nubi(bridge, stop_event):
    recognizer = sr.Recognizer()
    recognizer.dynamic_energy_threshold = True
    recognizer.pause_threshold = 1.5 
    recognizer.non_speaking_duration = 0.8
    recognizer.energy_threshold = 300 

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
                        print("\nYou said:", text)

                        if not waiting_for_command:
                            words = text.split()
                            found = any(is_wake_word(word) for word in words)
                            if not found: continue

                            bridge.wake.emit()
                            command = remove_wake_word(text)
                            if not command:
                                waiting_for_command = True
                                bridge.status.emit("listening")
                                continue
                        else:
                            command = text.strip()

                        if not command: continue

                        bridge.status.emit("thinking")
                        
                        answer = process_ai_response(command)
                        
                        bridge.answer.emit(answer)
                        
                        threading.Thread(target=play_voice_response, args=(answer,), daemon=True).start()

                        waiting_for_command = False

                    except sr.UnknownValueError:
                        continue
                    except sr.RequestError:
                        bridge.answer.emit("Speech recognition service is unavailable.")
                        waiting_for_command = False
                        continue

        except Exception as error:
            print("Microphone error:", error)
            stop_event.wait(3)

def hotkey_listener(stop_event):
    def on_l_press():
        hotkey_triggered.set()
    try:
        keyboard.on_press_key("l", lambda _: on_l_press())
        keyboard.wait()
    except Exception as e:
        print("Could not register hotkey:", e)

# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.setApplicationName("Nubi")

    lock_path = Path(tempfile.gettempdir()) / "nubi_assistant.lock"
    instance_lock = QLockFile(str(lock_path))

    if not instance_lock.tryLock(100):
        print("Nubi is already running.")
        sys.exit(0)

    nubi = Nubi()
    bridge = Bridge()
    stop_event = threading.Event()

    bridge.wake.connect(nubi.show_nubi)
    bridge.answer.connect(nubi.show_answer)
    bridge.status.connect(nubi.set_status)

    voice_thread = threading.Thread(target=listen_for_nubi, args=(bridge, stop_event), daemon=True)
    voice_thread.start()

    hotkey_thread = threading.Thread(target=hotkey_listener, args=(stop_event,), daemon=True)
    hotkey_thread.start()

    app.aboutToQuit.connect(stop_event.set)
    app.aboutToQuit.connect(keyboard.unhook_all)

    print("NUBI IS READY. Say 'Nubi' or Press 'L'")
    sys.exit(app.exec())