"""Flask Backend API for Hotel Booking Cancellation Prediction & Revenue Analysis System."""
from __future__ import annotations

import os
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory

from ml_engine import HotelMLEngine

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DATASET_PATH = BASE_DIR / "data" / "hotel_bookings.csv"
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"

app = Flask(__name__, static_folder=str(FRONTEND_DIST_DIR), static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024 * 1024  # 100 MB CSV limit

engine = HotelMLEngine(DEFAULT_DATASET_PATH)


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return response


@app.route("/api/<path:_any>", methods=["OPTIONS"])
def handle_options(_any):
    return ("", 204)


@app.errorhandler(413)
def handle_file_too_large(_err):
    return jsonify({"error": "File is too large. Maximum supported size is 100 MB."}), 413


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "ok",
            "datasetLoaded": engine.session is not None,
            "filename": engine.session.filename if engine.session else None,
        }
    )


@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    if engine.session is None:
        return jsonify({"error": "No dataset loaded."}), 404
    return jsonify(engine.session.dashboard_payload)


@app.route("/api/upload", methods=["POST"])
def upload_dataset():
    if "file" not in request.files:
        return jsonify({"error": "No file part provided in upload request."}), 400

    file = request.files["file"]
    filename = (file.filename or "").strip()
    if not filename:
        return jsonify({"error": "Please select a CSV file before loading."}), 400

    if not filename.lower().endswith(".csv"):
        return jsonify({"error": "Invalid file format. Please upload a valid .csv file."}), 400

    try:
        content = file.read()
        payload = engine.load_from_bytes(content, filename=filename)
        return jsonify({"message": "Dataset loaded successfully!", "data": payload})
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Failed to process CSV file: {exc}"}), 500


@app.route("/api/reset-dataset", methods=["POST"])
def reset_dataset():
    try:
        payload = engine.load_default()
        return jsonify({"message": "Default dataset restored.", "data": payload})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/api/predict", methods=["POST"])
def predict_cancellation():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Invalid JSON booking payload."}), 400

    try:
        result = engine.predict(payload)
        return jsonify(result)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Prediction failed: {exc}"}), 500


@app.route("/api/revenue/calculate", methods=["POST"])
def calculate_revenue_exposure():
    payload = request.get_json(silent=True) or {}
    try:
        prob_pct = float(payload.get("cancellationProbability", 0))
        price = float(payload.get("roomPricePerNight", 0))
        nights = float(payload.get("totalNights", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Please enter valid numeric values for probability, price, and nights."}), 400

    if prob_pct < 0 or prob_pct > 100:
        return jsonify({"error": "Cancellation probability must be between 0% and 100%."}), 400
    if price < 0 or nights < 0:
        return jsonify({"error": "Room price and total nights must be non-negative."}), 400

    total_booking_value = round(price * nights, 2)
    estimated_exposure = round((prob_pct / 100.0) * price * nights, 2)

    if prob_pct >= 65:
        risk_level = "High"
    elif prob_pct >= 35:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    return jsonify(
        {
            "cancellationProbability": round(prob_pct, 2),
            "roomPricePerNight": round(price, 2),
            "totalNights": round(nights, 2),
            "totalBookingValue": total_booking_value,
            "estimatedRevenueExposure": estimated_exposure,
            "riskLevel": risk_level,
        }
    )


@app.route("/api/dataset", methods=["GET"])
def get_dataset():
    try:
        page = int(request.args.get("page", 1))
        page_size = int(request.args.get("pageSize", 25))
        search = request.args.get("search", "")
        hotel = request.args.get("hotel", "all")
        status = request.args.get("status", "all")
        sort_by = request.args.get("sortBy", "")
        sort_dir = request.args.get("sortDir", "asc")
        result = engine.query_dataset(
            page=page,
            page_size=page_size,
            search=search,
            hotel=hotel,
            status=status,
            sort_by=sort_by,
            sort_dir=sort_dir,
        )
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": f"Failed to query dataset: {exc}"}), 500


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path: str):
    if FRONTEND_DIST_DIR.exists():
        target = FRONTEND_DIST_DIR / path
        if path and target.is_file():
            return send_from_directory(str(FRONTEND_DIST_DIR), path)
        index_file = FRONTEND_DIST_DIR / "index.html"
        if index_file.exists():
            return send_from_directory(str(FRONTEND_DIST_DIR), "index.html")
    return jsonify(
        {
            "message": "Hotel Booking Cancellation Prediction API is running.",
            "docs": "/api/health",
        }
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
