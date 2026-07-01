"""Analyze predicted vs actual regret from synced decision payloads."""

from __future__ import annotations

from statistics import mean


def compute_outcome_summary(decisions: list[dict]) -> dict:
    tracked: list[dict] = []
    accuracy_deltas: list[float] = []

    for d in decisions:
        snapshot = d.get("predictionSnapshot")
        checkins = d.get("outcomeCheckIns") or []
        if not snapshot or not checkins:
            continue

        predicted = snapshot.get("predictedRegret")
        if predicted is None:
            continue

        latest = max(checkins, key=lambda c: c.get("createdAt", ""))
        actual = latest.get("actualRegret")
        if actual is None:
            continue

        delta = abs(float(predicted) - float(actual))
        accuracy_deltas.append(delta)
        tracked.append(
            {
                "decision_id": d.get("id"),
                "title": d.get("title", "Untitled"),
                "predicted_regret": predicted,
                "actual_regret": actual,
                "delta": round(delta, 1),
                "satisfaction": latest.get("satisfaction"),
                "check_in_at": latest.get("createdAt"),
                "followed_recommendation": snapshot.get("chosenScenarioId")
                == snapshot.get("bestScenarioId"),
            }
        )

    avg_delta = round(mean(accuracy_deltas), 1) if accuracy_deltas else None
    accuracy_score = max(0, min(100, round(100 - (avg_delta or 0)))) if avg_delta is not None else None

    return {
        "decisions_with_outcomes": len(tracked),
        "total_committed": sum(1 for d in decisions if d.get("predictionSnapshot")),
        "average_prediction_error": avg_delta,
        "accuracy_score": accuracy_score,
        "items": sorted(tracked, key=lambda x: x["check_in_at"], reverse=True)[:20],
    }
