
from pathlib import Path

import joblib
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    average_precision_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline


DATA_PATH = Path("data/transactions.csv")
MODEL_PATH = Path("models/fraud_model.joblib")


def main():
    print("Loading transaction dataset...")
    df = pd.read_csv(DATA_PATH)

    X = df.drop(columns=["transaction_id", "is_fraud"])
    y = df["is_fraud"]

    numeric_features = [
        "amount",
        "hour",
        "distance_from_usual_km",
        "transactions_last_hour",
        "device_trust_score",
    ]

    categorical_features = ["merchant_category"]

    preprocessing = ColumnTransformer(
        transformers=[
            (
                "numeric",
                StandardScaler(),
                numeric_features,
            ),
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                categorical_features,
            ),
        ]
    )

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    print("Training Random Forest classifier...")

    classifier = Pipeline(
        steps=[
            ("preprocessing", preprocessing),
            (
                "classifier",
                RandomForestClassifier(
                    n_estimators=150,
                    class_weight="balanced",
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )

    classifier.fit(X_train, y_train)

    probabilities = classifier.predict_proba(X_test)[:, 1]
    predictions = (probabilities >= 0.5).astype(int)

    print("\n--- Random Forest Evaluation ---")
    print("ROC-AUC:", round(roc_auc_score(y_test, probabilities), 4))
    print(
        "PR-AUC:",
        round(average_precision_score(y_test, probabilities), 4),
    )

    print("\nClassification Report:")
    print(classification_report(y_test, predictions))

    print("Confusion Matrix:")
    print(confusion_matrix(y_test, predictions))

    print("\nTraining Isolation Forest...")

    anomaly_model = IsolationForest(
        n_estimators=150,
        contamination=0.03,
        random_state=42,
    )

    anomaly_model.fit(X_train[numeric_features])

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)

   
    # Calculate anomaly-score reference values from training data
    training_anomaly_scores = anomaly_model.decision_function(
        X_train[numeric_features]
    )

    joblib.dump(
        {
            "classifier": classifier,
            "anomaly_model": anomaly_model,
            "numeric_features": numeric_features,
            "categorical_features": categorical_features,
            "anomaly_score_min": float(training_anomaly_scores.min()),
            "anomaly_score_threshold": float(
                anomaly_model.offset_
            ),
        },
        MODEL_PATH,
    )


    print(f"\nModels saved to: {MODEL_PATH}")
    print("Training completed successfully!")


if __name__ == "__main__":
    main()
