
from pathlib import Path

import numpy as np
import pandas as pd


def generate_transactions(
    n_samples: int = 10_000,
    fraud_ratio: float = 0.03,
    random_state: int = 42,
) -> pd.DataFrame:
    rng = np.random.default_rng(random_state)

    is_fraud = rng.random(n_samples) < fraud_ratio

    amount = rng.lognormal(mean=4.0, sigma=1.0, size=n_samples)
    hour = rng.integers(0, 24, size=n_samples)
    distance = rng.exponential(scale=15, size=n_samples)
    recent_transactions = rng.poisson(lam=2, size=n_samples)
    device_trust = rng.uniform(0.5, 1.0, size=n_samples)

    # Simulated fraud patterns
    amount[is_fraud] *= rng.uniform(2, 8, is_fraud.sum())
    distance[is_fraud] *= rng.uniform(3, 10, is_fraud.sum())
    recent_transactions[is_fraud] += rng.integers(
        3, 12, is_fraud.sum()
    )
    device_trust[is_fraud] = rng.uniform(
        0.0, 0.4, is_fraud.sum()
    )

    merchant_categories = [
        "grocery",
        "electronics",
        "travel",
        "food",
        "clothing",
        "online",
    ]

    merchant = rng.choice(
        merchant_categories,
        size=n_samples,
    )

    data = pd.DataFrame(
        {
            "transaction_id": [
                f"TXN-{i:06d}" for i in range(n_samples)
            ],
            "amount": np.round(amount, 2),
            "hour": hour,
            "merchant_category": merchant,
            "distance_from_usual_km": np.round(distance, 2),
            "transactions_last_hour": recent_transactions,
            "device_trust_score": np.round(device_trust, 3),
            "is_fraud": is_fraud.astype(int),
        }
    )

    return data


if __name__ == "__main__":
    output_path = Path("data/transactions.csv")
    output_path.parent.mkdir(parents=True, exist_ok=True)

    df = generate_transactions()
    df.to_csv(output_path, index=False)

    print("FraudLens AI - Dataset Generated")
    print("-" * 35)
    print(f"Total transactions: {len(df)}")
    print(f"Fraud transactions: {df['is_fraud'].sum()}")
    print(
        f"Fraud percentage: "
        f"{df['is_fraud'].mean() * 100:.2f}%"
    )
    print(f"Dataset saved to: {output_path}")
