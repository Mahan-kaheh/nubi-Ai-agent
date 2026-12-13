import os
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required, get_jwt_identity
)

from config import Config
from models import init_db, create_user, get_user_by_username, get_user_by_id
from auth import hash_password, verify_password, validate_register

app = Flask(__name__)
app.config.from_object(Config)
CORS(app, origins=["*"])

jwt = JWTManager(app)


@app.route("/")
def index():
    return jsonify({
        "app": "Nubi Backend",
        "version": "1.0",
        "endpoints": [
            "GET  /health",
            "POST /api/register",
            "POST /api/login",
            "GET  /api/me",
        ],
    })


@app.route("/health")
def health():
    return jsonify({"status": "ok", "time": datetime.utcnow().isoformat()})


@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    error = validate_register(username, email, password)
    if error:
        return jsonify({"error": error}), 400

    if get_user_by_username(username):
        return jsonify({"error": "Username already exists."}), 409

    try:
        user_id = create_user(username, email, hash_password(password))
    except Exception:
        return jsonify({"error": "Email already exists."}), 409

    token = create_access_token(identity=str(user_id))
    return jsonify({
        "message": "User created.",
        "token": token,
        "user": {"id": user_id, "username": username, "email": email},
    }), 201


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if not username or not password:
        return jsonify({"error": "Username and password required."}), 400

    user = get_user_by_username(username)
    if not user or not verify_password(password, user["password_hash"]):
        return jsonify({"error": "Invalid username or password."}), 401

    token = create_access_token(identity=str(user["id"]))
    return jsonify({
        "message": "Login successful.",
        "token": token,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
        },
    }), 200


@app.route("/api/me", methods=["GET"])
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = get_user_by_id(int(user_id))
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify({"user": user}), 200


@jwt.unauthorized_loader
def missing_token(reason):
    return jsonify({"error": "Missing token."}), 401


@jwt.invalid_token_loader
def invalid_token(reason):
    return jsonify({"error": "Invalid token."}), 401


@jwt.expired_token_loader
def expired_token(jwt_header, jwt_payload):
    return jsonify({"error": "Token expired."}), 401


if __name__ == "__main__":
    init_db()
    print("Backend running on http://127.0.0.1:5000")
    app.run(host="0.0.0.0", port=5000, debug=False)