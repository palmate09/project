import { startTransition, useEffect, useState } from "react";
import { defaultInput, runSimulation, SimulationInput, SimulationResult } from "./simulation";

type InputField = {
  key: keyof SimulationInput;
  label: string;
  min: number;
  max: number;
  step: number;
  suffix: string;
};

type MetricCard = {
  label: string;
  baseline: number;
  optimized: number;
  digits: number;
  unit: string;
};

const inputFields: InputField[] = [
  { key: "timeSlots", label: "Time Slots", min: 12, max: 48, step: 1, suffix: "hours" },
  { key: "workloadScale", label: "Workload Scale", min: 0.5, max: 2.5, step: 0.1, suffix: "x" },
  { key: "renewableBias", label: "Renewable Bias", min: 0, max: 30, step: 1, suffix: "%" },
  { key: "localCapacityKw", label: "Local Capacity", min: 60, max: 160, step: 1, suffix: "kW" },
  { key: "centralCapacityKw", label: "Cloud Capacity", min: 80, max: 220, step: 1, suffix: "kW" },
  { key: "gpuTdpLimitKw", label: "GPU TDP Limit", min: 20, max: 80, step: 1, suffix: "kW" },
  { key: "carbonSensitivity", label: "Carbon Sensitivity", min: 0, max: 100, step: 1, suffix: "score" },
  { key: "edgePreference", label: "Edge Preference", min: 0, max: 100, step: 1, suffix: "score" },
];

function formatDelta(before: number, after: number, digits = 2): string {
  const diff = after - before;
  const pct = before === 0 ? 0 : (diff / before) * 100;
  return `${before.toFixed(digits)} -> ${after.toFixed(digits)} (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)`;
}

function getMetricSummary(before: number, after: number): { delta: number; percent: number; improved: boolean } {
  const delta = after - before;
  const percent = before === 0 ? 0 : (delta / before) * 100;
  return {
    delta,
    percent,
    improved: delta <= 0,
  };
}

function formatMetricValue(value: number, digits: number, unit: string): string {
  return `${value.toFixed(digits)}${unit}`;
}

function formatInputValue(value: number, step: number, suffix: string): string {
  const digits = step < 1 ? String(step).split(".")[1]?.length ?? 0 : 0;
  return `${value.toFixed(digits)}${suffix}`;
}

function toPercent(value: number, max: number): number {
  if (max <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, (value / max) * 100));
}

function roundValue(value: number, digits = 1): number {
  return Number(value.toFixed(digits));
}

function formatSlot(slot: number): string {
  return `S${String(slot).padStart(2, "0")}`;
}

function getTimelinePillStyle(slot: number, timeSlots: number): { marginLeft: string; width: string } {
  const width = Math.max(14, Math.min(28, 220 / timeSlots));
  const marginLeft = Math.min((slot / timeSlots) * 100, 100 - width);

  return {
    marginLeft: `${Math.max(0, marginLeft)}%`,
    width: `${width}%`,
  };
}

function App() {
  const [input, setInput] = useState<SimulationInput>(defaultInput);
  const [result, setResult] = useState<SimulationResult>(() => runSimulation(defaultInput));

  useEffect(() => {
    startTransition(() => {
      setResult(runSimulation(input));
    });
  }, [input]);

  const maxCarbonIntensity = Math.max(...result.environment.map((slot) => slot.carbonIntensity), 1);
  const maxLocalCapacity = Math.max(...result.environment.map((slot) => slot.localCapacityKw), 1);
  const maxCentralCapacity = Math.max(...result.environment.map((slot) => slot.centralCapacityKw), 1);
  const maxGpuLimit = Math.max(...result.environment.map((slot) => slot.gpuTdpLimitKw), 1);

  const signalTimeline = result.environment.map((slot) => {
    const scheduledRows = result.optimized.timelineRows.filter((row) => row.slot === slot.slot);
    const localLoad = scheduledRows
      .filter((row) => row.location === "local")
      .reduce((sum, row) => sum + row.powerKw, 0);
    const centralLoad = scheduledRows
      .filter((row) => row.location === "central")
      .reduce((sum, row) => sum + row.powerKw, 0);
    const localGpuLoad = scheduledRows
      .filter((row) => row.location === "local")
      .reduce((sum, row) => sum + row.gpuTdpKw, 0);
    const totalLoad = localLoad + centralLoad;
    const totalCapacity = slot.localCapacityKw + slot.centralCapacityKw;
    const edgeShare = totalLoad > 0 ? localLoad / totalLoad : input.edgePreference / 100;

    return {
      slot: slot.slot,
      demandPct: toPercent(totalLoad, totalCapacity),
      renewablePct: roundValue(slot.renewableRatio * 100, 1),
      carbonPct: toPercent(slot.carbonIntensity, maxCarbonIntensity),
      localCapacityPct: toPercent(slot.localCapacityKw, maxLocalCapacity),
      centralCapacityPct: toPercent(slot.centralCapacityKw, maxCentralCapacity),
      gpuLimitPct: toPercent(slot.gpuTdpLimitKw, maxGpuLimit),
      gpuLoadPct: toPercent(localGpuLoad, maxGpuLimit),
      edgeActualPct: Math.max(0, Math.min(100, edgeShare * 100)),
      edgeTargetPct: input.edgePreference,
    };
  });

  const metricCards: MetricCard[] = [
    {
      label: "Facility Energy",
      baseline: result.baseline.metrics.totalFacilityEnergyKwh,
      optimized: result.optimized.metrics.totalFacilityEnergyKwh,
      digits: 2,
      unit: " kWh",
    },
    {
      label: "Carbon Emissions",
      baseline: result.baseline.metrics.totalCarbonKg,
      optimized: result.optimized.metrics.totalCarbonKg,
      digits: 2,
      unit: " kg",
    },
    {
      label: "Energy Cost",
      baseline: result.baseline.metrics.totalCost,
      optimized: result.optimized.metrics.totalCost,
      digits: 2,
      unit: "",
    },
    {
      label: "Average PUE",
      baseline: result.baseline.metrics.averagePue,
      optimized: result.optimized.metrics.averagePue,
      digits: 3,
      unit: "",
    },
  ];

  const timelineRows = result.optimized.timelineRows;
  const timelinePreview = timelineRows.slice(0, 20);
  const tablePreview = timelineRows.slice(0, 18);
  const localScheduled = timelineRows.filter((row) => row.location === "local").length;
  const cloudScheduled = timelineRows.filter((row) => row.location === "central").length;
  const avgScheduledPower =
    timelineRows.length > 0 ? timelineRows.reduce((sum, row) => sum + row.powerKw, 0) / timelineRows.length : 0;
  const avgScheduledCarbon =
    timelineRows.length > 0 ? timelineRows.reduce((sum, row) => sum + row.carbon, 0) / timelineRows.length : 0;

  return (
    <div className="app-shell">
      <aside className="control-panel">
        <div className="panel-header">
          <p className="eyebrow">React Interface</p>
          <h1>AI Energy Scheduler</h1>
          <p className="panel-copy">
            Tune workload pressure, energy availability, cloud capacity, and carbon sensitivity to update the
            simulation live from the interface.
          </p>
        </div>

        <form className="control-form">
          {inputFields.map((field) => (
            <label className="field" key={field.key}>
              <span>{field.label}</span>
              <div className="field-row">
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={input[field.key]}
                  onChange={(event) =>
                    setInput((current) => ({
                      ...current,
                      [field.key]: Number(event.target.value),
                    }))
                  }
                />
                <strong>
                  {formatInputValue(input[field.key], field.step, field.suffix)}
                </strong>
              </div>
            </label>
          ))}
        </form>

        <div className="concept-card">
          <h2>Cooling Models</h2>
          <ul>
            <li>Free-air cooling improves PUE during favorable ambient windows.</li>
            <li>Liquid cooling stabilizes mixed CPU/GPU daytime demand.</li>
            <li>Immersion cooling supports dense overnight GPU workloads.</li>
          </ul>
        </div>
      </aside>

      <main className="dashboard">
        <section className="hero-card">
          <div>
            <p className="eyebrow">Simulation Dashboard</p>
            <h2>Carbon-aware scheduling with modular workload orchestration</h2>
          </div>
          <div className="hero-stats">
            <div>
              <span>Deferred Units</span>
              <strong>{result.optimized.metrics.deferredUnits}</strong>
            </div>
            <div>
              <span>Optimized SLA Violations</span>
              <strong>{result.optimized.metrics.slaViolations}</strong>
            </div>
            <div>
              <span>Edge vs Cloud</span>
              <strong>
                {result.optimized.metrics.edgeUnits}/{result.optimized.metrics.centralUnits}
              </strong>
            </div>
          </div>
        </section>

        <section className="metrics-grid">
          {metricCards.map((metric) => {
            const summary = getMetricSummary(metric.baseline, metric.optimized);

            return (
              <article className="metric-card" key={metric.label}>
                <div className="metric-head">
                  <span>{metric.label}</span>
                  <b className={`metric-status ${summary.improved ? "improved" : "worse"}`}>
                    {summary.improved ? "Improved" : "Higher"}
                  </b>
                </div>
                <div className="metric-values">
                  <div>
                    <small>Baseline</small>
                    <strong>{formatMetricValue(metric.baseline, metric.digits, metric.unit)}</strong>
                  </div>
                  <div>
                    <small>Optimized</small>
                    <strong>{formatMetricValue(metric.optimized, metric.digits, metric.unit)}</strong>
                  </div>
                </div>
                <p className="metric-change">
                  Change: {summary.delta >= 0 ? "+" : ""}
                  {summary.delta.toFixed(metric.digits)}
                  {metric.unit} ({summary.percent >= 0 ? "+" : ""}
                  {summary.percent.toFixed(1)}%)
                </p>
              </article>
            );
          })}
        </section>

        <section className="content-grid">
          <article className="surface-card">
            <div className="section-head">
              <h3>Optimization Signal Timeline</h3>
              <p>Simple live view of demand, renewable supply, carbon pressure, and edge routing.</p>
            </div>
            <div className="signal-summary">
              <span>Local Cap: {input.localCapacityKw}kW</span>
              <span>Cloud Cap: {input.centralCapacityKw}kW</span>
              <span>GPU Limit: {input.gpuTdpLimitKw}kW</span>
              <span>Carbon Sensitivity: {input.carbonSensitivity}</span>
              <span>Edge Preference: {input.edgePreference}</span>
            </div>
            <div className="signal-legend">
              <span><i className="legend-swatch demand" /> Demand</span>
              <span><i className="legend-swatch renewable" /> Renewable</span>
              <span><i className="legend-swatch carbon" /> Carbon</span>
              <span><i className="legend-swatch edge-actual" /> Edge Actual</span>
              <span><i className="legend-swatch edge-target" /> Edge Target</span>
            </div>
            <div
              className="sparkline"
              style={{ gridTemplateColumns: `repeat(${result.environment.length}, minmax(0, 1fr))` }}
            >
              {signalTimeline.map((slot) => (
                <div className="spark-column" key={slot.slot}>
                  <div className="signal-track">
                    <div className="signal-fill demand" style={{ height: `${Math.max(8, slot.demandPct)}%` }} />
                    <div className="signal-fill renewable" style={{ height: `${Math.max(8, slot.renewablePct)}%` }} />
                    <div className="signal-line carbon" style={{ bottom: `${slot.carbonPct}%` }} />
                    <div className="signal-line edge-actual" style={{ bottom: `${slot.edgeActualPct}%` }} />
                    <div className="signal-line edge-target" style={{ bottom: `${slot.edgeTargetPct}%` }} />
                  </div>
                  <span>{slot.slot}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="surface-card">
            <div className="section-head">
              <h3>Carbon-Aware Decisions</h3>
              <p>Scheduling logic delays or reroutes work when cleaner capacity is available.</p>
            </div>
            <div className="decision-list">
              {result.optimized.decisions.length > 0 ? (
                result.optimized.decisions.slice(0, 8).map((decision) => (
                  <div className="decision-item" key={decision}>
                    {decision}
                  </div>
                ))
              ) : (
                <div className="decision-item">The current input profile did not require any workload deferrals or cloud reroutes.</div>
              )}
            </div>
          </article>
        </section>

        <section className="surface-card">
          <div className="section-head">
            <h3>Optimized Timeline</h3>
            <p>Simple schedule view with five essentials: slot, workload, unit, location, and power.</p>
          </div>
          <div className="schedule-summary">
            <span>Scheduled Units: {timelineRows.length}</span>
            <span>Local: {localScheduled}</span>
            <span>Cloud: {cloudScheduled}</span>
            <span>Avg Power: {avgScheduledPower.toFixed(1)}kW</span>
            <span>Avg Carbon: {avgScheduledCarbon.toFixed(0)}</span>
          </div>
          <div className="timeline">
            {timelinePreview.length > 0 ? (
              timelinePreview.map((row) => (
                <div className="timeline-row" key={`${row.unitId}-${row.slot}`}>
                  <div className="timeline-meta">
                    <strong>{row.workloadName}</strong>
                    <span>{row.unitId}</span>
                    <span>
                      {formatSlot(row.slot)} | {row.unitId} | {row.location === "local" ? "Edge" : "Cloud"} | {row.powerKw.toFixed(1)}kW
                    </span>
                  </div>
                  <div className="timeline-track">
                    <div
                      className={`timeline-pill ${row.location}`}
                      style={getTimelinePillStyle(row.slot, input.timeSlots)}
                    >
                      <span>
                        {formatSlot(row.slot)} | {row.location === "local" ? "Edge" : "Cloud"} | {row.powerKw.toFixed(1)}kW
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">No optimized schedule rows were generated for the current input settings.</div>
            )}
          </div>
          {timelineRows.length > timelinePreview.length ? (
            <p className="section-note">Showing first {timelinePreview.length} scheduled units out of {timelineRows.length}.</p>
          ) : null}
        </section>

        <section className="surface-card">
          <div className="section-head">
            <h3>Execution Table</h3>
            <p>Simple table with the same five schedule fields.</p>
          </div>
          <div className="schedule-summary">
            <span>Time Slots: {input.timeSlots}</span>
            <span>Workload Scale: {input.workloadScale.toFixed(1)}x</span>
            <span>GPU Limit: {input.gpuTdpLimitKw}kW</span>
            <span>Edge Preference: {input.edgePreference}</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Slot</th>
                  <th>Workload</th>
                  <th>Unit</th>
                  <th>Location</th>
                  <th>Power</th>
                </tr>
              </thead>
              <tbody>
                {tablePreview.length > 0 ? (
                  tablePreview.map((row) => (
                    <tr key={`${row.unitId}-${row.slot}`}>
                      <td>{formatSlot(row.slot)}</td>
                      <td>{row.workloadName}</td>
                      <td>{row.unitId}</td>
                      <td>
                        <span className={`location-chip ${row.location}`}>{row.location === "local" ? "Edge" : "Cloud"}</span>
                      </td>
                      <td>{row.powerKw.toFixed(1)}kW</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="empty-table" colSpan={5}>No execution rows are available for the current input settings.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {timelineRows.length > tablePreview.length ? (
            <p className="section-note">Showing first {tablePreview.length} execution rows out of {timelineRows.length}.</p>
          ) : null}
        </section>
      </main>
    </div>
  );
}

export default App;
