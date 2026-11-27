
from typing import Literal

from pydantic import BaseModel, Field


class TransactionRequest(BaseModel):
    amount: float = Field(gt=0, le=10_000_000)
    hour: int = Field(ge=0, le=23)

    merchant_category: Literal[
        "grocery",
        "electronics",
        "travel",
        "food",
        "clothing",
        "online",
    ]

    distance_from_usual_km: float = Field(ge=0, le=50_000)
    transactions_last_hour: int = Field(ge=0, le=10_000)
    device_trust_score: float = Field(ge=0, le=1)


class PredictionResponse(BaseModel):
    fraud_probability: float
    anomaly_score: float
    risk_score: float
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    raw_anomaly_score: float
