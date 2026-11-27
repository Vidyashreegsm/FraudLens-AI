from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException, Depends
from sqlalchemy.orm import Session

from app.schemas.transaction import (
    TransactionRequest,
    PredictionResponse,
)
from app.services.predictor import FraudPredictor
from app.core.database import Base, engine, SessionLocal
from app.core.models import TransactionRecord


# Create database tables
Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="FraudLens AI",
    description="Machine-learning-powered financial fraud detection API.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    predictor = FraudPredictor()
except FileNotFoundError:
    predictor = None


# Database session dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
def root():
    return {
        "project": "FraudLens AI",
        "version": "1.0.0",
        "message": "Fraud detection API is running",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model_loaded": predictor is not None,
    }


@app.post(
    "/api/v1/predict",
    response_model=PredictionResponse,
)
def predict_transaction(
    transaction: TransactionRequest,
    db: Session = Depends(get_db),
):
    if predictor is None:
        raise HTTPException(
            status_code=503,
            detail="ML model is not loaded.",
        )

    try:
        result = predictor.predict(transaction.model_dump())

        record = TransactionRecord(
            amount=transaction.amount,
            merchant_category=transaction.merchant_category,
            fraud_probability=result["fraud_probability"],
            anomaly_score=result["anomaly_score"],
            risk_score=result["risk_score"],
            risk_level=result["risk_level"],
        )

        db.add(record)
        db.commit()
        db.refresh(record)

        return result

    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Prediction or database storage failed.",
        ) from exc


@app.get("/api/v1/transactions")
def get_transactions(db: Session = Depends(get_db)):
    records = (
        db.query(TransactionRecord)
        .order_by(TransactionRecord.id.desc())
        .limit(100)
        .all()
    )

    return [
        {
            "id": record.id,
            "amount": record.amount,
            "merchant_category": record.merchant_category,
            "fraud_probability": record.fraud_probability,
            "anomaly_score": record.anomaly_score,
            "risk_score": record.risk_score,
            "risk_level": record.risk_level,
            "created_at": record.created_at.isoformat(),
        }
        for record in records
    ]
