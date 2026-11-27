
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["project"] == "FraudLens AI"


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_valid_transaction_prediction():
    payload = {
        "amount": 25000,
        "hour": 2,
        "merchant_category": "electronics",
        "distance_from_usual_km": 180,
        "transactions_last_hour": 8,
        "device_trust_score": 0.15,
    }

    response = client.post(
        "/api/v1/predict",
        json=payload,
    )

    assert response.status_code == 200

    result = response.json()

    assert 0 <= result["fraud_probability"] <= 1
    assert 0 <= result["anomaly_score"] <= 100
    assert 0 <= result["risk_score"] <= 100
    assert result["risk_level"] in ["LOW", "MEDIUM", "HIGH"]


def test_invalid_transaction():
    payload = {
        "amount": -100,
        "hour": 30,
        "merchant_category": "electronics",
        "distance_from_usual_km": 10,
        "transactions_last_hour": 2,
        "device_trust_score": 0.5,
    }

    response = client.post(
        "/api/v1/predict",
        json=payload,
    )

    assert response.status_code == 422


def test_invalid_merchant_category():
    payload = {
        "amount": 500,
        "hour": 12,
        "merchant_category": "unknown",
        "distance_from_usual_km": 10,
        "transactions_last_hour": 2,
        "device_trust_score": 0.5,
    }

    response = client.post(
        "/api/v1/predict",
        json=payload,
    )

    assert response.status_code == 422
