from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List


@dataclass(frozen=True)
class Workload:
    workload_id: str
    name: str
    arrival_slot: int
    total_units: int
    unit_duration: int
    cpu_kw: float
    gpu_kw: float
    gpu_tdp_kw: float
    priority_tier: int
    deadline_slot: int
    latency_sensitive: bool
    splittable: bool


@dataclass(frozen=True)
class WorkUnit:
    unit_id: str
    parent_workload_id: str
    arrival_slot: int
    duration: int
    cpu_kw: float
    gpu_kw: float
    gpu_tdp_kw: float
    priority_tier: int
    deadline_slot: int
    latency_sensitive: bool


@dataclass(frozen=True)
class EnvironmentSlot:
    slot: int
    energy_price: float
    renewable_ratio: float
    carbon_intensity: float
    local_pue: float
    central_pue: float
    local_capacity_kw: float
    central_capacity_kw: float
    gpu_tdp_limit_kw: float
    cooling_strategy: str
    cooling_efficiency_gain: float


@dataclass
class ScheduledUnit:
    unit_id: str
    workload_id: str
    location: str
    start_slot: int
    duration: int
    cpu_kw: float
    gpu_kw: float
    gpu_tdp_kw: float
    priority_tier: int
    carbon_score: float
    deferred: bool = False


@dataclass
class ScheduleMetrics:
    total_it_energy_kwh: float = 0.0
    total_facility_energy_kwh: float = 0.0
    total_carbon_kg: float = 0.0
    average_pue: float = 0.0
    total_cost: float = 0.0
    deferred_units: int = 0
    edge_units: int = 0
    central_units: int = 0
    sla_violations: int = 0
    average_carbon_intensity: float = 0.0


@dataclass
class ScheduleResult:
    strategy_name: str
    scheduled_units: List[ScheduledUnit] = field(default_factory=list)
    timeline_rows: List[Dict[str, object]] = field(default_factory=list)
    metrics: ScheduleMetrics = field(default_factory=ScheduleMetrics)
    carbon_decisions: List[str] = field(default_factory=list)


@dataclass
class SimulationReport:
    environment: List[EnvironmentSlot]
    workloads: List[Workload]
    baseline: ScheduleResult
    optimized: ScheduleResult
