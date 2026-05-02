from __future__ import annotations

from simulation.models import SimulationReport


def _print_section(title: str) -> None:
    print(f"\n{title}")
    print("-" * len(title))


def _format_delta(before: float, after: float, suffix: str = "") -> str:
    change = after - before
    pct = 0.0 if before == 0 else (change / before) * 100
    return f"{before:.2f}{suffix} -> {after:.2f}{suffix} ({pct:+.1f}%)"


def print_dashboard(report: SimulationReport) -> None:
    baseline = report.baseline.metrics
    optimized = report.optimized.metrics

    print("AI-Based Energy Optimization for Data Centers")
    print("=" * 45)
    print(f"Simulated workloads: {len(report.workloads)}")
    print(f"Modular work units: {len(report.baseline.scheduled_units)} scheduled in baseline")
    print(f"Optimization strategy: {report.optimized.strategy_name}")

    _print_section("Energy Consumption")
    print(f"IT energy (kWh):          {_format_delta(baseline.total_it_energy_kwh, optimized.total_it_energy_kwh)}")
    print(
        f"Facility energy (kWh):    {_format_delta(baseline.total_facility_energy_kwh, optimized.total_facility_energy_kwh)}"
    )
    print(f"Energy cost ($):          {_format_delta(baseline.total_cost, optimized.total_cost)}")

    _print_section("Carbon and Efficiency")
    print(f"Carbon emissions (kg):    {_format_delta(baseline.total_carbon_kg, optimized.total_carbon_kg)}")
    print(f"Average PUE:              {_format_delta(baseline.average_pue, optimized.average_pue)}")
    print(
        f"Avg carbon intensity:     {_format_delta(baseline.average_carbon_intensity, optimized.average_carbon_intensity, ' gCO2/kWh')}"
    )
    print(f"Deferred units:           {optimized.deferred_units}")
    print(f"SLA violations:           baseline={baseline.sla_violations}, optimized={optimized.sla_violations}")

    _print_section("Hybrid Allocation")
    print(f"Baseline edge/local units:    {baseline.edge_units}")
    print(f"Baseline central units:       {baseline.central_units}")
    print(f"Optimized edge/local units:   {optimized.edge_units}")
    print(f"Optimized central units:      {optimized.central_units}")

    _print_section("Carbon-Aware Decisions")
    decisions = report.optimized.carbon_decisions[:8]
    if decisions:
        for decision in decisions:
            print(f"- {decision}")
    else:
        print("No deferrals or routing adjustments were needed.")

    _print_section("Task Scheduling Timeline")
    print("slot | unit        | workload | tier | location | power | carbon | pue  | cooling")
    print("-----+-------------+----------+------+----------+-------+--------+------+-----------------")
    for row in report.optimized.timeline_rows[:18]:
        print(
            f"{row['slot']:>4} | {row['unit_id']:<11} | {row['workload_id']:<8} | "
            f"{row['tier']:^4} | {row['location']:<8} | {row['power_kw']:>5} | "
            f"{row['carbon']:>6} | {row['pue']:>4} | {row['cooling']}"
        )

    _print_section("Cooling Strategy Impact")
    print("Free-air cooling yields the best modeled PUE improvement during favorable hours.")
    print("Liquid cooling provides stable efficiency for daytime mixed CPU/GPU demand.")
    print("Immersion cooling is modeled as ideal for dense overnight GPU windows with lower cooling overhead.")
