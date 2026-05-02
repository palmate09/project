from __future__ import annotations

from simulation.data import generate_environment, generate_workloads
from simulation.models import SimulationReport
from simulation.scheduler import BaselineScheduler, OptimizedScheduler, split_workloads_to_units


class DataCenterSimulation:
    def run(self) -> SimulationReport:
        environment = generate_environment()
        workloads = generate_workloads()
        units = split_workloads_to_units(workloads)

        baseline = BaselineScheduler().schedule(units, environment)
        optimized = OptimizedScheduler().schedule(units, environment)

        return SimulationReport(
            environment=environment,
            workloads=workloads,
            baseline=baseline,
            optimized=optimized,
        )
