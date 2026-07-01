"""Monte Carlo regret simulation engine."""

from __future__ import annotations

import random
from collections import defaultdict

from app.schemas.simulation import (
    CriterionInput,
    RegretScore,
    ScenarioInput,
    SensitivityItem,
    SimulationResponse,
    TradeOffItem,
)


def _weighted_total(
    scenario: ScenarioInput,
    criteria: list[CriterionInput],
    noise: dict[str, float] | None = None,
) -> float:
    total = 0.0
    for criterion in criteria:
        base = float(scenario.scores.get(criterion.id, 5))
        if noise is not None:
            base = max(1.0, min(10.0, base + noise.get(criterion.id, 0.0)))
        total += base * criterion.weight
    return total


def _regret_from_total(total: float, max_total: float) -> float:
    if max_total <= 0:
        return 100.0
    return max(0.0, 100.0 - (total / max_total) * 100.0)


def _percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = int(round((pct / 100.0) * (len(ordered) - 1)))
    return ordered[max(0, min(len(ordered) - 1, idx))]


def run_simulation(
    criteria: list[CriterionInput],
    scenarios: list[ScenarioInput],
    runs: int = 2000,
) -> SimulationResponse:
    max_total = sum(10 * c.weight for c in criteria)

    point_totals = {
        s.id: _weighted_total(s, criteria) for s in scenarios
    }
    point_regrets = {
        sid: _regret_from_total(total, max_total) for sid, total in point_totals.items()
    }

    distributions: dict[str, list[float]] = defaultdict(list)
    histograms: dict[str, dict[int, float]] = defaultdict(lambda: defaultdict(float))

    for _ in range(runs):
        for scenario in scenarios:
            noise = {c.id: random.gauss(0, 1.2) for c in criteria}
            total = _weighted_total(scenario, criteria, noise)
            regret = _regret_from_total(total, max_total)
            distributions[scenario.id].append(regret)
            bucket = int(round(regret / 2) * 2)
            histograms[scenario.id][bucket] += 1

    regret_scores: list[RegretScore] = []
    for scenario in scenarios:
        dist = distributions[scenario.id]
        regret_scores.append(
            RegretScore(
                id=scenario.id,
                name=scenario.name or "Unnamed Option",
                regret_score=int(round(point_regrets[scenario.id])),
                raw_total=round(point_totals[scenario.id], 2),
                mean_regret=round(sum(dist) / len(dist), 2) if dist else 0.0,
                p10=round(_percentile(dist, 10), 2),
                p50=round(_percentile(dist, 50), 2),
                p90=round(_percentile(dist, 90), 2),
            )
        )

    regret_scores.sort(key=lambda r: r.regret_score)
    best = regret_scores[0] if regret_scores else None
    best_scenario = next((s for s in scenarios if s.id == best.id), None) if best else None

    sensitivity: list[SensitivityItem] = []
    for criterion in criteria:
        scores = [s.scores.get(criterion.id, 5) for s in scenarios]
        spread = max(scores) - min(scores)
        max_idx = scores.index(max(scores))
        min_idx = scores.index(min(scores))
        sensitivity.append(
            SensitivityItem(
                name=criterion.name or "Unnamed",
                impact=round(spread * criterion.weight, 2),
                weight=criterion.weight,
                max_option=scenarios[max_idx].name or scenarios[max_idx].id,
                min_option=scenarios[min_idx].name or scenarios[min_idx].id,
            )
        )
    sensitivity.sort(key=lambda s: s.impact, reverse=True)

    trade_offs: list[TradeOffItem] = []
    if best and best_scenario:
        for scenario in scenarios:
            if scenario.id == best.id:
                continue
            gains: list[dict[str, str | float]] = []
            losses: list[dict[str, str | float]] = []
            for criterion in criteria:
                diff = (
                    (scenario.scores.get(criterion.id, 5) - best_scenario.scores.get(criterion.id, 5))
                    * criterion.weight
                )
                if diff > 0.5:
                    gains.append({"factor": criterion.name, "diff": round(diff, 1)})
                elif diff < -0.5:
                    losses.append({"factor": criterion.name, "diff": round(abs(diff), 1)})
            gains.sort(key=lambda g: float(g["diff"]), reverse=True)
            losses.sort(key=lambda l: float(l["diff"]), reverse=True)
            trade_offs.append(
                TradeOffItem(
                    name=scenario.name or scenario.id,
                    gains=gains,
                    losses=losses,
                )
            )

    distribution_payload: dict[str, list[dict[str, float]]] = {}
    for scenario in scenarios:
        buckets = histograms[scenario.id]
        distribution_payload[scenario.id] = [
            {"score": float(score), "density": round(count / runs * 100, 2)}
            for score, count in sorted(buckets.items())
        ]

    return SimulationResponse(
        regret_scores=regret_scores,
        best_option_id=best.id if best else None,
        sensitivity=sensitivity,
        trade_offs=trade_offs,
        distribution=distribution_payload,
        runs=runs,
    )
