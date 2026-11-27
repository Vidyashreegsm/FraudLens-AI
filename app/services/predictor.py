
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


MODEL_PATH = Path("models/fraud_model.joblib")


class FraudPredictor:
    def __init__(self):
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                "Model not found. Run scripts/train_model.py first."
            )

        saved = joblib.load(MODEL_PATH)

        self.classifier = saved["classifier"]
        self.anomaly_model = saved["anomaly_model"]
        self.numeric_features = saved["numeric_features"]
        self.categorical_features = saved["categorical_features"]

        self.anomaly_min = saved["anomaly_score_min"]
        self.anomaly_threshold = saved["anomaly_score_threshold"]

    def predict(self, transaction: dict) -> dict:
        features = pd.DataFrame([transaction])

        fraud_probability = float(
            self.classifier.predict_proba(features)[0][1]
        )

        numeric_data = features[self.numeric_features]

        raw_anomaly_score = float(
            self.anomaly_model.decision_function(numeric_data)[0]
        )

        # Convert anomaly score into a 0-100 anomaly indicator.
        denominator = self.anomaly_threshold - self.anomaly_min

        if denominator <= 0:
            anomaly_score = 0.0
        else:
            anomaly_score = float(
                np.clip(
                    (
                        self.anomaly_threshold - raw_anomaly_score
                    )
                    / denominator
                    * 100,
                    0,
                    100,
                )
            )

        risk_score = round(
            0.75 * fraud_probability * 100
            + 0.25 * anomaly_score,
            2,
        )

        if risk_score >= 70:
            risk_level = "HIGH"
        elif risk_score >= 35:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        return {
            "fraud_probability": round(fraud_probability, 4),
            "anomaly_score": round(anomaly_score, 2),
            "risk_score": risk_score,
            "risk_level": risk_level,
            "raw_anomaly_score": round(raw_anomaly_score, 4),
        }


if __name__ == "__main__":
    predictor = FraudPredictor()

    sample_transaction = {
        "amount": 25000.0,
        "hour": 2,
        "merchant_category": "electronics",
        "distance_from_usual_km": 180.0,
        "transactions_last_hour": 8,
        "device_trust_score": 0.15,
    }

    result = predictor.predict(sample_transaction)

    print("FraudLens AI Prediction")
    print("-" * 30)

    for key, value in result.items():
        print(f"{key}: {value}")
