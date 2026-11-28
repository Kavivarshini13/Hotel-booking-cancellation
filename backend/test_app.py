"""Automated integration test suite for the Hotel Booking Cancellation Prediction API & UI."""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app import app  # noqa: E402


def run_tests():
    client = app.test_client()

    # 1. Health & SPA serving
    r = client.get("/api/health")
    assert r.status_code == 200, r.data
    assert r.get_json()["status"] == "ok"

    r_home = client.get("/")
    assert r_home.status_code == 200
    assert b"Hotel Booking Cancellation Prediction" in r_home.data

    # 2. Dashboard overview, revenue, model performance
    r = client.get("/api/dashboard")
    assert r.status_code == 200
    dash = r.get_json()
    assert dash["overview"]["totalBookings"] == 12000
    assert dash["overview"]["totalFeatures"] == 32
    assert len(dash["overview"]["previewRows"]) == 10
    assert len(dash["revenue"]["topHighRiskBookings"]) == 10
    assert len(dash["revenue"]["revenueTrendByMonth"]) == 12
    assert "logistic_regression" in dash["modelPerformance"]["models"]
    assert "decision_tree" in dash["modelPerformance"]["models"]
    assert len(dash["modelPerformance"]["featureImportance"]) == 10
    assert len(dash["modelPerformance"]["rocCurve"]) > 10

    # 3. Cancellation prediction (both models, distinct profiles)
    high_risk = {
        "hotel": "City Hotel",
        "lead_time": 210,
        "arrival_date_year": 2016,
        "arrival_date_month": "July",
        "arrival_date_week_number": 28,
        "adults": 2,
        "children": 0,
        "babies": 0,
        "meal": "BB",
        "country": "PRT",
        "market_segment": "Online TA",
        "distribution_channel": "TA/TO",
        "reserved_room_type": "A",
        "assigned_room_type": "A",
        "previous_cancellations": 2,
        "previous_bookings_not_canceled": 0,
        "customer_type": "Transient",
        "total_of_special_requests": 0,
        "model": "decision_tree",
    }
    low_risk = {
        **high_risk,
        "hotel": "Resort Hotel",
        "lead_time": 5,
        "market_segment": "Direct",
        "distribution_channel": "Direct",
        "assigned_room_type": "D",
        "previous_cancellations": 0,
        "previous_bookings_not_canceled": 3,
        "total_of_special_requests": 2,
    }

    r_high = client.post("/api/predict", json=high_risk)
    r_low = client.post("/api/predict", json=low_risk)
    assert r_high.status_code == 200 and r_low.status_code == 200
    p_high = r_high.get_json()
    p_low = r_low.get_json()
    assert p_high["probability"] > p_low["probability"], (p_high, p_low)
    assert len(p_high["recommendedActions"]) >= 3

    r_lr = client.post("/api/predict", json={**high_risk, "model": "logistic_regression"})
    assert r_lr.status_code == 200
    assert r_lr.get_json()["selectedModel"] == "logistic_regression"

    # 4. Revenue Exposure Calculator
    r_calc = client.post(
        "/api/revenue/calculate",
        json={"cancellationProbability": 78, "roomPricePerNight": 2000, "totalNights": 3},
    )
    assert r_calc.status_code == 200
    calc = r_calc.get_json()
    assert calc["totalBookingValue"] == 6000.0
    assert calc["estimatedRevenueExposure"] == 4680.0
    assert calc["riskLevel"] == "High"

    r_bad_calc = client.post(
        "/api/revenue/calculate",
        json={"cancellationProbability": 150, "roomPricePerNight": 2000, "totalNights": 3},
    )
    assert r_bad_calc.status_code == 400

    # 5. Dataset explorer search, filter, sort
    r_ds = client.get("/api/dataset?page=1&pageSize=15&hotel=Resort+Hotel&status=cancelled&sortBy=lead_time&sortDir=desc")
    assert r_ds.status_code == 200
    ds = r_ds.get_json()
    assert len(ds["rows"]) == 15
    assert all(row["hotel"] == "Resort Hotel" for row in ds["rows"])
    assert len(ds["schema"]) == 32

    # 6. Upload validation & valid custom CSV upload + reset
    r_bad_ext = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(b"hello"), "notes.txt")},
        content_type="multipart/form-data",
    )
    assert r_bad_ext.status_code == 400

    r_bad_csv = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(b"col1,col2,col3\n1,2,3\n4,5,6\n"), "bad.csv")},
        content_type="multipart/form-data",
    )
    assert r_bad_csv.status_code == 400

    # Upload subset of valid CSV
    sample_csv = Path(__file__).resolve().parent / "data" / "hotel_bookings.csv"
    with sample_csv.open("rb") as f:
        lines = [f.readline() for _ in range(251)]
    r_up = client.post(
        "/api/upload",
        data={"file": (io.BytesIO(b"".join(lines)), "custom_bookings.csv")},
        content_type="multipart/form-data",
    )
    assert r_up.status_code == 200, r_up.data
    up_json = r_up.get_json()
    assert up_json["data"]["datasetInfo"]["filename"] == "custom_bookings.csv"
    assert up_json["data"]["datasetInfo"]["rows"] == 250

    r_reset = client.post("/api/reset-dataset")
    assert r_reset.status_code == 200
    assert r_reset.get_json()["data"]["datasetInfo"]["rows"] == 12000

    print("ALL API & UI INTEGRATION TESTS PASSED!")


if __name__ == "__main__":
    run_tests()
