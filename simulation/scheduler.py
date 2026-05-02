from __future__ import annotations

from collections import defaultdict

from simulation.models import EnvironmentSlot, ScheduleMetrics, ScheduleResult, ScheduledUnit, WorkUnit
from simulation.predictor import DemandPredictor


def split_workloads_to_units(workloads) -> list[WorkUnit]:
    units: list[WorkUnit] = []
    for workload in workloads:
        for index in range(workload.total_units):
            units.append(
                WorkUnit(
                    unit_id=f"{workload.workload_id}-u{index + 1}",
                    parent_workload_id=workload.workload_id,
                    arrival_slot=workload.arrival_slot,
                    duration=workload.unit_duration,
                    cpu_kw=workload.cpu_kw,
                    gpu_kw=workload.gpu_kw,
                    gpu_tdp_kw=workload.gpu_tdp_kw,
                    priority_tier=workload.priority_tier,
                    deadline_slot=workload.deadline_slot,
                    latency_sensitive=workload.latency_sensitive,
                )
            )
    return units


class BaselineScheduler:
    def schedule(self, units: list[WorkUnit], environment: list[EnvironmentSlot]) -> ScheduleResult:
        result = ScheduleResult(strategy_name="Baseline FIFO")
        local_usage = defaultdict(float)
        central_usage = defaultdict(float)
        gpu_usage = defaultdict(float)

        for unit in sorted(units, key=lambda item: (item.arrival_slot, item.priority_tier)):
            scheduled = False
            for slot in range(unit.arrival_slot, min(len(environment), unit.deadline_slot + 1)):
                env = environment[slot]
                location = "local"
                total_kw = unit.cpu_kw + unit.gpu_kw
                if (
                    local_usage[slot] + total_kw <= env.local_capacity_kw
                    and gpu_usage[slot] + unit.gpu_tdp_kw <= env.gpu_tdp_limit_kw
                ):
                    local_usage[slot] += total_kw
                    gpu_usage[slot] += unit.gpu_tdp_kw
                elif central_usage[slot] + total_kw <= env.central_capacity_kw:
                    location = "central"
                    central_usage[slot] += total_kw
                else:
                    continue

                result.scheduled_units.append(
                    ScheduledUnit(
                        unit_id=unit.unit_id,
                        workload_id=unit.parent_workload_id,
                        location=location,
                        start_slot=slot,
                        duration=unit.duration,
                        cpu_kw=unit.cpu_kw,
                        gpu_kw=unit.gpu_kw,
                        gpu_tdp_kw=unit.gpu_tdp_kw,
                        priority_tier=unit.priority_tier,
                        carbon_score=env.carbon_intensity,
                    )
                )
                scheduled = True
                break

            if not scheduled:
                result.metrics.sla_violations += 1
        _finalize_metrics(result, environment)
        return result


class OptimizedScheduler:
    def __init__(self) -> None:
        self.predictor = DemandPredictor()

    def schedule(self, units: list[WorkUnit], environment: list[EnvironmentSlot]) -> ScheduleResult:
        result = ScheduleResult(strategy_name="AI Carbon-Aware Optimized")
        local_usage = defaultdict(float)
        central_usage = defaultdict(float)
        gpu_usage = defaultdict(float)
        history_loads: list[float] = []
        deferral_record: set[str] = set()

        pending = sorted(units, key=lambda item: (item.arrival_slot, item.priority_tier, item.deadline_slot))

        for slot in range(len(environment)):
            available = [unit for unit in pending if unit.arrival_slot <= slot]
            if not available:
                history_loads.append(local_usage[slot] + central_usage[slot])
                continue

            scored_units = sorted(
                available,
                key=lambda unit: (
                    -self.predictor.score_unit(unit, slot, environment),
                    unit.deadline_slot,
                    unit.priority_tier,
                ),
            )
            predicted_pressure = self.predictor.predict_slot_pressure(slot, history_loads, environment)
            env = environment[slot]

            for unit in scored_units:
                total_kw = unit.cpu_kw + unit.gpu_kw
                time_left = unit.deadline_slot - slot
                carbon_favorable = env.carbon_intensity < 260.0 and env.renewable_ratio > 0.55
                can_defer = (not unit.latency_sensitive) and time_left > 2 and unit.priority_tier >= 3
                high_pressure = predicted_pressure > 58.0 or local_usage[slot] > env.local_capacity_kw * 0.7
                best_slot, preferred_location = self._best_execution_slot(
                    unit,
                    slot,
                    environment,
                    local_usage,
                    central_usage,
                    gpu_usage,
                )

                if can_defer and (best_slot > slot or not carbon_favorable or high_pressure):
                    if unit.unit_id not in deferral_record:
                        deferral_record.add(unit.unit_id)
                        result.metrics.deferred_units += 1
                        reason = "to avoid high-carbon conditions" if best_slot > slot else "because the grid was constrained"
                        result.carbon_decisions.append(
                            f"Slot {slot:02d}: Deferred {unit.unit_id} {reason}; target window is slot {best_slot:02d}."
                        )
                    continue

                location = "local"
                fits_local = (
                    local_usage[slot] + total_kw <= env.local_capacity_kw
                    and gpu_usage[slot] + unit.gpu_tdp_kw <= env.gpu_tdp_limit_kw
                )
                fits_central = central_usage[slot] + total_kw <= env.central_capacity_kw

                if unit.latency_sensitive or unit.priority_tier <= 2:
                    preferred_locations = ["local", "central"]
                elif preferred_location == "central" and fits_central:
                    preferred_locations = ["central", "local"]
                elif env.carbon_intensity > 320.0 and fits_central:
                    preferred_locations = ["central", "local"]
                    result.carbon_decisions.append(
                        f"Slot {slot:02d}: Routed {unit.unit_id} to central cloud because local carbon intensity reached {env.carbon_intensity:.0f} gCO2/kWh."
                    )
                else:
                    preferred_locations = ["local", "central"]

                scheduled = False
                for preferred in preferred_locations:
                    if preferred == "local" and fits_local:
                        local_usage[slot] += total_kw
                        gpu_usage[slot] += unit.gpu_tdp_kw
                        location = "local"
                        scheduled = True
                        break
                    if preferred == "central" and fits_central:
                        central_usage[slot] += total_kw
                        location = "central"
                        scheduled = True
                        break

                if scheduled:
                    result.scheduled_units.append(
                        ScheduledUnit(
                            unit_id=unit.unit_id,
                            workload_id=unit.parent_workload_id,
                            location=location,
                            start_slot=slot,
                            duration=unit.duration,
                            cpu_kw=unit.cpu_kw,
                            gpu_kw=unit.gpu_kw,
                            gpu_tdp_kw=unit.gpu_tdp_kw,
                            priority_tier=unit.priority_tier,
                            carbon_score=env.carbon_intensity,
                        )
                    )
                    pending.remove(unit)
                elif slot >= unit.deadline_slot:
                    result.metrics.sla_violations += 1
                    pending.remove(unit)

            history_loads.append(local_usage[slot] + central_usage[slot])

        _finalize_metrics(result, environment)
        return result

    def _best_execution_slot(
        self,
        unit: WorkUnit,
        current_slot: int,
        environment: list[EnvironmentSlot],
        local_usage,
        central_usage,
        gpu_usage,
    ) -> tuple[int, str]:
        best_slot = current_slot
        best_location = "local"
        best_score = float("-inf")
        end_slot = min(unit.deadline_slot, len(environment) - 1)
        total_kw = unit.cpu_kw + unit.gpu_kw

        for slot in range(current_slot, end_slot + 1):
            env = environment[slot]
            score = self.predictor.score_unit(unit, slot, environment)
            score -= env.carbon_intensity / 12.0
            score += env.cooling_efficiency_gain * 90.0
            score += (1.35 - env.local_pue) * 200.0
            if slot > current_slot:
                score -= (slot - current_slot) * (6.0 if unit.priority_tier <= 2 else 2.5)
            local_fit = (
                local_usage[slot] + total_kw <= env.local_capacity_kw
                and gpu_usage[slot] + unit.gpu_tdp_kw <= env.gpu_tdp_limit_kw
            )
            central_fit = central_usage[slot] + total_kw <= env.central_capacity_kw

            if local_fit:
                local_score = score + 10.0
                if local_score > best_score:
                    best_score = local_score
                    best_slot = slot
                    best_location = "local"
            if central_fit:
                central_score = score - 14.0 - (env.central_pue - env.local_pue) * 100.0
                if central_score > best_score:
                    best_score = central_score
                    best_slot = slot
                    best_location = "central"
        return best_slot, best_location


def _finalize_metrics(result: ScheduleResult, environment: list[EnvironmentSlot]) -> None:
    timeline_rows = []
    pue_sum = 0.0
    carbon_sum = 0.0

    for scheduled in result.scheduled_units:
        env = environment[scheduled.start_slot]
        total_kw = scheduled.cpu_kw + scheduled.gpu_kw
        pue = env.local_pue if scheduled.location == "local" else env.central_pue
        facility_energy = total_kw * pue * scheduled.duration * (1 - env.cooling_efficiency_gain)
        it_energy = total_kw * scheduled.duration
        carbon = facility_energy * env.carbon_intensity / 1000.0
        cost = facility_energy * env.energy_price

        result.metrics.total_it_energy_kwh += it_energy
        result.metrics.total_facility_energy_kwh += facility_energy
        result.metrics.total_carbon_kg += carbon
        result.metrics.total_cost += cost
        pue_sum += pue
        carbon_sum += env.carbon_intensity

        if scheduled.location == "local":
            result.metrics.edge_units += 1
        else:
            result.metrics.central_units += 1

        timeline_rows.append(
            {
                "slot": scheduled.start_slot,
                "unit_id": scheduled.unit_id,
                "workload_id": scheduled.workload_id,
                "tier": scheduled.priority_tier,
                "location": scheduled.location,
                "power_kw": round(total_kw, 1),
                "carbon": round(env.carbon_intensity, 1),
                "pue": round(pue, 3),
                "cooling": env.cooling_strategy,
            }
        )

    count = len(result.scheduled_units) or 1
    result.metrics.average_pue = pue_sum / count
    result.metrics.average_carbon_intensity = carbon_sum / count
    result.timeline_rows = sorted(timeline_rows, key=lambda row: (row["slot"], row["tier"]))
