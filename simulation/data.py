from __future__ import annotations

from simulation.models import EnvironmentSlot, Workload


def generate_environment(slots: int = 24) -> list[EnvironmentSlot]:
    environment: list[EnvironmentSlot] = []
    cooling_by_hour = {
        0: ("immersion cooling", 0.08),
        1: ("immersion cooling", 0.08),
        2: ("immersion cooling", 0.08),
        3: ("immersion cooling", 0.08),
        4: ("free-air cooling", 0.12),
        5: ("free-air cooling", 0.12),
        6: ("free-air cooling", 0.12),
        7: ("free-air cooling", 0.12),
        8: ("liquid cooling", 0.1),
        9: ("liquid cooling", 0.1),
        10: ("liquid cooling", 0.1),
        11: ("liquid cooling", 0.1),
        12: ("liquid cooling", 0.1),
        13: ("liquid cooling", 0.1),
        14: ("liquid cooling", 0.1),
        15: ("liquid cooling", 0.1),
        16: ("free-air cooling", 0.12),
        17: ("free-air cooling", 0.12),
        18: ("free-air cooling", 0.12),
        19: ("free-air cooling", 0.12),
        20: ("immersion cooling", 0.08),
        21: ("immersion cooling", 0.08),
        22: ("immersion cooling", 0.08),
        23: ("immersion cooling", 0.08),
    }

    for slot in range(slots):
        hour = slot % 24
        solar_curve = max(0.0, 1 - abs(hour - 13) / 7)
        wind_curve = 0.35 + (0.15 if hour < 7 or hour > 20 else 0.0)
        renewable_ratio = min(0.96, 0.18 + solar_curve * 0.66 + wind_curve * 0.24)
        cooling_strategy, cooling_gain = cooling_by_hour[hour]
        carbon_intensity = max(95.0, 520.0 - renewable_ratio * 320.0 - solar_curve * 120.0)
        energy_price = 0.07 + (0.09 if 17 <= hour <= 20 else 0.02 if 10 <= hour <= 15 else 0.04 if 0 <= hour <= 5 else 0.06)
        local_pue = 1.34 - renewable_ratio * 0.12 - cooling_gain * 0.35
        central_pue = 1.5 - renewable_ratio * 0.06 - cooling_gain * 0.14
        local_capacity_kw = 140.0 if 11 <= hour <= 15 else 78.0 if 9 <= hour <= 18 else 92.0
        central_capacity_kw = 120.0
        gpu_tdp_limit_kw = 52.0 if 11 <= hour <= 15 else 32.0 if 10 <= hour <= 17 else 40.0

        environment.append(
            EnvironmentSlot(
                slot=slot,
                energy_price=round(energy_price, 3),
                renewable_ratio=round(renewable_ratio, 3),
                carbon_intensity=round(carbon_intensity, 2),
                local_pue=round(local_pue, 3),
                central_pue=round(central_pue, 3),
                local_capacity_kw=local_capacity_kw,
                central_capacity_kw=central_capacity_kw,
                gpu_tdp_limit_kw=gpu_tdp_limit_kw,
                cooling_strategy=cooling_strategy,
                cooling_efficiency_gain=cooling_gain,
            )
        )
    return environment


def generate_workloads() -> list[Workload]:
    return [
        Workload("wl-001", "Realtime Fraud Detection", 0, 5, 1, 9.0, 2.0, 2.5, 1, 6, True, True),
        Workload("wl-002", "LLM Batch Fine-Tuning", 2, 6, 1, 5.0, 8.0, 6.0, 3, 20, False, True),
        Workload("wl-003", "Streaming Analytics", 4, 4, 1, 7.0, 3.0, 2.0, 1, 10, True, True),
        Workload("wl-004", "Backup Compression", 5, 8, 1, 4.0, 0.0, 0.0, 4, 23, False, True),
        Workload("wl-005", "Vision Model Inference", 7, 5, 1, 3.0, 7.0, 5.5, 2, 14, True, True),
        Workload("wl-006", "Risk Monte Carlo", 8, 6, 1, 6.0, 4.0, 3.0, 2, 18, False, True),
        Workload("wl-007", "IoT Edge Aggregation", 10, 4, 1, 5.0, 0.0, 0.0, 1, 13, True, True),
        Workload("wl-008", "ETL Warehouse Refresh", 12, 7, 1, 6.0, 1.0, 0.5, 3, 23, False, True),
        Workload("wl-009", "GPU Render Queue", 14, 5, 1, 2.0, 9.0, 7.0, 4, 23, False, True),
        Workload("wl-010", "Customer API Scoring", 16, 4, 1, 8.0, 2.0, 1.0, 1, 19, True, True),
    ]
