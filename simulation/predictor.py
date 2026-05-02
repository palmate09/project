from __future__ import annotations

from statistics import mean

from simulation.models import EnvironmentSlot, WorkUnit


class DemandPredictor:
    """A lightweight demand model using recent demand and carbon signals."""

    def predict_slot_pressure(
        self,
        slot: int,
        history_loads: list[float],
        environment: list[EnvironmentSlot],
    ) -> float:
        recent = history_loads[-4:] if history_loads else [40.0]
        recent_mean = mean(recent)
        trend = recent[-1] - recent[0] if len(recent) > 1 else 0.0
        carbon_penalty = environment[slot].carbon_intensity / 18.0
        renewable_bonus = environment[slot].renewable_ratio * 12.0
        return max(0.0, recent_mean + trend * 0.4 + carbon_penalty - renewable_bonus)

    def score_unit(
        self,
        unit: WorkUnit,
        slot: int,
        environment: list[EnvironmentSlot],
    ) -> float:
        env = environment[slot]
        urgency = max(1, unit.deadline_slot - slot)
        latency_boost = 18.0 if unit.latency_sensitive else 0.0
        tier_boost = (5 - unit.priority_tier) * 12.0
        carbon_bonus = (450.0 - env.carbon_intensity) / 9.0
        renewable_bonus = env.renewable_ratio * 22.0
        pue_bonus = (1.35 - env.local_pue) * 140.0
        cooling_bonus = env.cooling_efficiency_gain * 75.0
        gpu_penalty = unit.gpu_tdp_kw * 3.0 if env.gpu_tdp_limit_kw < unit.gpu_tdp_kw * 2 else 0.0
        return (
            tier_boost
            + latency_boost
            + carbon_bonus
            + renewable_bonus
            + pue_bonus
            + cooling_bonus
            + (30.0 / urgency)
            - gpu_penalty
        )
