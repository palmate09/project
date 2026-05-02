export type CoolingStrategy = "free-air cooling" | "liquid cooling" | "immersion cooling";

export type WorkloadTemplate = {
  id: string;
  name: string;
  arrivalSlot: number;
  totalUnits: number;
  cpuKw: number;
  gpuKw: number;
  gpuTdpKw: number;
  priorityTier: number;
  deadlineSlot: number;
  latencySensitive: boolean;
};

export type WorkUnit = {
  unitId: string;
  workloadId: string;
  workloadName: string;
  arrivalSlot: number;
  cpuKw: number;
  gpuKw: number;
  gpuTdpKw: number;
  priorityTier: number;
  deadlineSlot: number;
  latencySensitive: boolean;
};

export type EnvironmentSlot = {
  slot: number;
  renewableRatio: number;
  carbonIntensity: number;
  energyPrice: number;
  localPue: number;
  centralPue: number;
  localCapacityKw: number;
  centralCapacityKw: number;
  gpuTdpLimitKw: number;
  coolingStrategy: CoolingStrategy;
  coolingEfficiencyGain: number;
};

export type TimelineRow = {
  slot: number;
  unitId: string;
  workloadName: string;
  tier: number;
  location: "local" | "central";
  powerKw: number;
  gpuTdpKw: number;
  carbon: number;
  pue: number;
  cooling: CoolingStrategy;
};

export type ScheduleMetrics = {
  totalItEnergyKwh: number;
  totalFacilityEnergyKwh: number;
  totalCarbonKg: number;
  averagePue: number;
  totalCost: number;
  deferredUnits: number;
  edgeUnits: number;
  centralUnits: number;
  slaViolations: number;
  averageCarbonIntensity: number;
};

export type ScheduleResult = {
  strategyName: string;
  metrics: ScheduleMetrics;
  timelineRows: TimelineRow[];
  decisions: string[];
};

export type SimulationResult = {
  baseline: ScheduleResult;
  optimized: ScheduleResult;
  environment: EnvironmentSlot[];
};

export type SimulationInput = {
  timeSlots: number;
  workloadScale: number;
  renewableBias: number;
  localCapacityKw: number;
  centralCapacityKw: number;
  gpuTdpLimitKw: number;
  carbonSensitivity: number;
  edgePreference: number;
};

const coolingByHour: Record<number, [CoolingStrategy, number]> = {
  0: ["immersion cooling", 0.08],
  1: ["immersion cooling", 0.08],
  2: ["immersion cooling", 0.08],
  3: ["immersion cooling", 0.08],
  4: ["free-air cooling", 0.12],
  5: ["free-air cooling", 0.12],
  6: ["free-air cooling", 0.12],
  7: ["free-air cooling", 0.12],
  8: ["liquid cooling", 0.1],
  9: ["liquid cooling", 0.1],
  10: ["liquid cooling", 0.1],
  11: ["liquid cooling", 0.1],
  12: ["liquid cooling", 0.1],
  13: ["liquid cooling", 0.1],
  14: ["liquid cooling", 0.1],
  15: ["liquid cooling", 0.1],
  16: ["free-air cooling", 0.12],
  17: ["free-air cooling", 0.12],
  18: ["free-air cooling", 0.12],
  19: ["free-air cooling", 0.12],
  20: ["immersion cooling", 0.08],
  21: ["immersion cooling", 0.08],
  22: ["immersion cooling", 0.08],
  23: ["immersion cooling", 0.08],
};

const workloadTemplates: WorkloadTemplate[] = [
  { id: "wl-001", name: "Realtime Fraud Detection", arrivalSlot: 0, totalUnits: 5, cpuKw: 9, gpuKw: 2, gpuTdpKw: 2.5, priorityTier: 1, deadlineSlot: 6, latencySensitive: true },
  { id: "wl-002", name: "LLM Batch Fine-Tuning", arrivalSlot: 2, totalUnits: 6, cpuKw: 5, gpuKw: 8, gpuTdpKw: 6, priorityTier: 3, deadlineSlot: 20, latencySensitive: false },
  { id: "wl-003", name: "Streaming Analytics", arrivalSlot: 4, totalUnits: 4, cpuKw: 7, gpuKw: 3, gpuTdpKw: 2, priorityTier: 1, deadlineSlot: 10, latencySensitive: true },
  { id: "wl-004", name: "Backup Compression", arrivalSlot: 5, totalUnits: 8, cpuKw: 4, gpuKw: 0, gpuTdpKw: 0, priorityTier: 4, deadlineSlot: 23, latencySensitive: false },
  { id: "wl-005", name: "Vision Model Inference", arrivalSlot: 7, totalUnits: 5, cpuKw: 3, gpuKw: 7, gpuTdpKw: 5.5, priorityTier: 2, deadlineSlot: 14, latencySensitive: true },
  { id: "wl-006", name: "Risk Monte Carlo", arrivalSlot: 8, totalUnits: 6, cpuKw: 6, gpuKw: 4, gpuTdpKw: 3, priorityTier: 2, deadlineSlot: 18, latencySensitive: false },
  { id: "wl-007", name: "IoT Edge Aggregation", arrivalSlot: 10, totalUnits: 4, cpuKw: 5, gpuKw: 0, gpuTdpKw: 0, priorityTier: 1, deadlineSlot: 13, latencySensitive: true },
  { id: "wl-008", name: "ETL Warehouse Refresh", arrivalSlot: 12, totalUnits: 7, cpuKw: 6, gpuKw: 1, gpuTdpKw: 0.5, priorityTier: 3, deadlineSlot: 23, latencySensitive: false },
  { id: "wl-009", name: "GPU Render Queue", arrivalSlot: 14, totalUnits: 5, cpuKw: 2, gpuKw: 9, gpuTdpKw: 7, priorityTier: 4, deadlineSlot: 23, latencySensitive: false },
  { id: "wl-010", name: "Customer API Scoring", arrivalSlot: 16, totalUnits: 4, cpuKw: 8, gpuKw: 2, gpuTdpKw: 1, priorityTier: 1, deadlineSlot: 19, latencySensitive: true },
];

function round(value: number, digits = 2): number {
  return Number(value.toFixed(digits));
}

function buildEnvironment(input: SimulationInput): EnvironmentSlot[] {
  return Array.from({ length: input.timeSlots }, (_, slot) => {
    const hour = slot % 24;
    const solarCurve = Math.max(0, 1 - Math.abs(hour - 13) / 7);
    const windCurve = 0.35 + (hour < 7 || hour > 20 ? 0.15 : 0);
    const renewableRatio = Math.min(0.96, 0.18 + solarCurve * 0.66 + windCurve * 0.24 + input.renewableBias / 100);
    const [coolingStrategy, coolingGain] = coolingByHour[hour];
    const carbonIntensity = Math.max(95, 520 - renewableRatio * 320 - solarCurve * 120 - input.carbonSensitivity * 0.6);
    const energyPrice = 0.07 + (hour >= 17 && hour <= 20 ? 0.09 : hour >= 10 && hour <= 15 ? 0.02 : hour <= 5 ? 0.04 : 0.06);
    const localPue = 1.34 - renewableRatio * 0.12 - coolingGain * 0.35;
    const centralPue = 1.5 - renewableRatio * 0.06 - coolingGain * 0.14;
    const localCapacityKw = (hour >= 11 && hour <= 15 ? input.localCapacityKw + 28 : input.localCapacityKw) - (hour >= 9 && hour <= 18 ? 12 : 0);
    const gpuTdpLimitKw = hour >= 11 && hour <= 15 ? input.gpuTdpLimitKw + 14 : hour >= 10 && hour <= 17 ? input.gpuTdpLimitKw - 6 : input.gpuTdpLimitKw;

    return {
      slot,
      renewableRatio: round(renewableRatio, 3),
      carbonIntensity: round(carbonIntensity),
      energyPrice: round(energyPrice, 3),
      localPue: round(localPue, 3),
      centralPue: round(centralPue, 3),
      localCapacityKw: round(localCapacityKw, 1),
      centralCapacityKw: input.centralCapacityKw,
      gpuTdpLimitKw: round(gpuTdpLimitKw, 1),
      coolingStrategy,
      coolingEfficiencyGain: coolingGain,
    };
  });
}

function buildUnits(input: SimulationInput): WorkUnit[] {
  const units: WorkUnit[] = [];

  for (const workload of workloadTemplates) {
    const scaledUnits = Math.max(1, Math.round(workload.totalUnits * input.workloadScale));
    for (let index = 0; index < scaledUnits; index += 1) {
      units.push({
        unitId: `${workload.id}-u${index + 1}`,
        workloadId: workload.id,
        workloadName: workload.name,
        arrivalSlot: Math.min(workload.arrivalSlot, input.timeSlots - 1),
        cpuKw: workload.cpuKw,
        gpuKw: workload.gpuKw,
        gpuTdpKw: workload.gpuTdpKw,
        priorityTier: workload.priorityTier,
        deadlineSlot: Math.min(workload.deadlineSlot, input.timeSlots - 1),
        latencySensitive: workload.latencySensitive,
      });
    }
  }
  return units;
}

function createMetrics(): ScheduleMetrics {
  return {
    totalItEnergyKwh: 0,
    totalFacilityEnergyKwh: 0,
    totalCarbonKg: 0,
    averagePue: 0,
    totalCost: 0,
    deferredUnits: 0,
    edgeUnits: 0,
    centralUnits: 0,
    slaViolations: 0,
    averageCarbonIntensity: 0,
  };
}

function finalizeResult(
  strategyName: string,
  scheduled: TimelineRow[],
  deferredUnits: number,
  slaViolations: number,
  decisions: string[],
  environment: EnvironmentSlot[],
): ScheduleResult {
  const metrics = createMetrics();
  let pueSum = 0;
  let carbonSum = 0;

  for (const row of scheduled) {
    const itEnergy = row.powerKw;
    const facilityEnergy = row.powerKw * row.pue * (1 - environment[row.slot].coolingEfficiencyGain);
    const carbon = facilityEnergy * row.carbon / 1000;
    const cost = facilityEnergy * environment[row.slot].energyPrice;

    metrics.totalItEnergyKwh += itEnergy;
    metrics.totalFacilityEnergyKwh += facilityEnergy;
    metrics.totalCarbonKg += carbon;
    metrics.totalCost += cost;
    pueSum += row.pue;
    carbonSum += row.carbon;
    if (row.location === "local") {
      metrics.edgeUnits += 1;
    } else {
      metrics.centralUnits += 1;
    }
  }

  const count = Math.max(1, scheduled.length);
  metrics.averagePue = round(pueSum / count, 3);
  metrics.averageCarbonIntensity = round(carbonSum / count, 2);
  metrics.deferredUnits = deferredUnits;
  metrics.slaViolations = slaViolations;
  metrics.totalItEnergyKwh = round(metrics.totalItEnergyKwh);
  metrics.totalFacilityEnergyKwh = round(metrics.totalFacilityEnergyKwh);
  metrics.totalCarbonKg = round(metrics.totalCarbonKg);
  metrics.totalCost = round(metrics.totalCost);

  return {
    strategyName,
    metrics,
    timelineRows: scheduled.sort((a, b) => a.slot - b.slot || a.tier - b.tier),
    decisions,
  };
}

function baselineSchedule(units: WorkUnit[], environment: EnvironmentSlot[]): ScheduleResult {
  const localUsage = new Map<number, number>();
  const centralUsage = new Map<number, number>();
  const gpuUsage = new Map<number, number>();
  const scheduled: TimelineRow[] = [];
  let slaViolations = 0;

  for (const unit of [...units].sort((a, b) => a.arrivalSlot - b.arrivalSlot || a.priorityTier - b.priorityTier)) {
    let placed = false;
    for (let slot = unit.arrivalSlot; slot <= unit.deadlineSlot; slot += 1) {
      const env = environment[slot];
      const totalKw = unit.cpuKw + unit.gpuKw;
      const currentLocal = localUsage.get(slot) ?? 0;
      const currentCentral = centralUsage.get(slot) ?? 0;
      const currentGpu = gpuUsage.get(slot) ?? 0;

      if (currentLocal + totalKw <= env.localCapacityKw && currentGpu + unit.gpuTdpKw <= env.gpuTdpLimitKw) {
        localUsage.set(slot, currentLocal + totalKw);
        gpuUsage.set(slot, currentGpu + unit.gpuTdpKw);
        scheduled.push({
          slot,
          unitId: unit.unitId,
          workloadName: unit.workloadName,
          tier: unit.priorityTier,
          location: "local",
          powerKw: totalKw,
          gpuTdpKw: unit.gpuTdpKw,
          carbon: env.carbonIntensity,
          pue: env.localPue,
          cooling: env.coolingStrategy,
        });
        placed = true;
        break;
      }

      if (currentCentral + totalKw <= env.centralCapacityKw) {
        centralUsage.set(slot, currentCentral + totalKw);
        scheduled.push({
          slot,
          unitId: unit.unitId,
          workloadName: unit.workloadName,
          tier: unit.priorityTier,
          location: "central",
          powerKw: totalKw,
          gpuTdpKw: unit.gpuTdpKw,
          carbon: env.carbonIntensity,
          pue: env.centralPue,
          cooling: env.coolingStrategy,
        });
        placed = true;
        break;
      }
    }
    if (!placed) {
      slaViolations += 1;
    }
  }

  return finalizeResult("Baseline FIFO", scheduled, 0, slaViolations, [], environment);
}

function optimizedSchedule(units: WorkUnit[], environment: EnvironmentSlot[], input: SimulationInput): ScheduleResult {
  const pending = [...units].sort((a, b) => a.arrivalSlot - b.arrivalSlot || a.priorityTier - b.priorityTier);
  const localUsage = new Map<number, number>();
  const centralUsage = new Map<number, number>();
  const gpuUsage = new Map<number, number>();
  const historyLoads: number[] = [];
  const deferred = new Set<string>();
  const deferredReasons = new Map<string, { fromSlot: number; reason: string }>();
  const scheduled: TimelineRow[] = [];
  const eventDecisions: string[] = [];
  let slaViolations = 0;
  let cloudDueToCapacity = 0;
  let cloudDueToGpu = 0;
  let cloudDueToPolicy = 0;
  let deferredForCarbon = 0;
  let deferredForPressure = 0;
  let deferredForBetterWindow = 0;

  const predictPressure = (slot: number): number => {
    const recent = historyLoads.slice(-4);
    const recentMean = recent.length > 0 ? recent.reduce((sum, value) => sum + value, 0) / recent.length : 40;
    const trend = recent.length > 1 ? recent[recent.length - 1] - recent[0] : 0;
    return recentMean + trend * 0.4 + environment[slot].carbonIntensity / 18 - environment[slot].renewableRatio * 12;
  };

  const scoreUnit = (unit: WorkUnit, slot: number): number => {
    const env = environment[slot];
    const urgency = Math.max(1, unit.deadlineSlot - slot);
    const tierBoost = (5 - unit.priorityTier) * 12;
    const latencyBoost = unit.latencySensitive ? 18 : 0;
    const carbonBonus = (450 - env.carbonIntensity) / 9;
    const renewableBonus = env.renewableRatio * 22;
    const pueBonus = (1.35 - env.localPue) * 140;
    const coolingBonus = env.coolingEfficiencyGain * 75;
    const gpuPenalty = env.gpuTdpLimitKw < unit.gpuTdpKw * 2 ? unit.gpuTdpKw * 3 : 0;
    return tierBoost + latencyBoost + carbonBonus + renewableBonus + pueBonus + coolingBonus + 30 / urgency - gpuPenalty;
  };

  const findBestSlot = (unit: WorkUnit, currentSlot: number): { slot: number; location: "local" | "central" } => {
    let bestScore = Number.NEGATIVE_INFINITY;
    let best: { slot: number; location: "local" | "central" } = { slot: currentSlot, location: "local" };
    const totalKw = unit.cpuKw + unit.gpuKw;

    for (let slot = currentSlot; slot <= unit.deadlineSlot; slot += 1) {
      const env = environment[slot];
      const baseScore = scoreUnit(unit, slot) - env.carbonIntensity / 12 + env.coolingEfficiencyGain * 90 + (1.35 - env.localPue) * 200;
      const delayPenalty = slot > currentSlot ? (slot - currentSlot) * (unit.priorityTier <= 2 ? 6 : 2.5) : 0;

      const localFits =
        (localUsage.get(slot) ?? 0) + totalKw <= env.localCapacityKw &&
        (gpuUsage.get(slot) ?? 0) + unit.gpuTdpKw <= env.gpuTdpLimitKw;
      const centralFits = (centralUsage.get(slot) ?? 0) + totalKw <= env.centralCapacityKw;

      if (localFits) {
        const localScore = baseScore - delayPenalty + input.edgePreference * 0.35 + 10;
        if (localScore > bestScore) {
          bestScore = localScore;
          best = { slot, location: "local" };
        }
      }

      if (centralFits) {
        const centralScore = baseScore - delayPenalty - input.edgePreference * 0.2 - 14 - (env.centralPue - env.localPue) * 100;
        if (centralScore > bestScore) {
          bestScore = centralScore;
          best = { slot, location: "central" };
        }
      }
    }

    return best;
  };

  for (let slot = 0; slot < environment.length; slot += 1) {
    const available = pending.filter((unit) => unit.arrivalSlot <= slot);
    const env = environment[slot];
    const pressure = predictPressure(slot);

    available
      .sort((a, b) => scoreUnit(b, slot) - scoreUnit(a, slot) || a.deadlineSlot - b.deadlineSlot)
      .forEach((unit) => {
        if (!pending.includes(unit)) {
          return;
        }

        const best = findBestSlot(unit, slot);
        const totalKw = unit.cpuKw + unit.gpuKw;
        const canDefer = !unit.latencySensitive && unit.priorityTier >= 3 && unit.deadlineSlot - slot > 2;
        const highPressure = pressure > 58 || (localUsage.get(slot) ?? 0) > env.localCapacityKw * 0.7;

        if (canDefer && (best.slot > slot || env.carbonIntensity > 290 || highPressure)) {
          if (!deferred.has(unit.unitId)) {
            deferred.add(unit.unitId);
            const reasons: string[] = [];
            if (best.slot > slot) {
              reasons.push(`a better future slot at ${String(best.slot).padStart(2, "0")}`);
              deferredForBetterWindow += 1;
            }
            if (env.carbonIntensity > 290) {
              reasons.push(`high carbon intensity of ${env.carbonIntensity}`);
              deferredForCarbon += 1;
            }
            if (highPressure) {
              reasons.push(`high slot pressure`);
              deferredForPressure += 1;
            }

            deferredReasons.set(
              unit.unitId,
              {
                fromSlot: slot,
                reason: reasons.length > 0 ? reasons.join(", ") : "a cleaner scheduling window",
              },
            );
          }
          return;
        }

        const targetEnv = environment[best.slot];
        if (best.slot !== slot) {
          return;
        }

        const currentLocalLoad = localUsage.get(slot) ?? 0;
        const currentGpuLoad = gpuUsage.get(slot) ?? 0;
        const localCapacityBlocked = currentLocalLoad + totalKw > env.localCapacityKw;
        const gpuBlocked = currentGpuLoad + unit.gpuTdpKw > env.gpuTdpLimitKw;

        if (best.location === "local") {
          localUsage.set(slot, (localUsage.get(slot) ?? 0) + totalKw);
          gpuUsage.set(slot, (gpuUsage.get(slot) ?? 0) + unit.gpuTdpKw);
        } else {
          centralUsage.set(slot, (centralUsage.get(slot) ?? 0) + totalKw);
          let routingReason = "the cloud was the better fit for this slot";
          if (localCapacityBlocked && gpuBlocked) {
            routingReason = `local capacity (${round(env.localCapacityKw, 1)}kW) and GPU headroom (${round(env.gpuTdpLimitKw, 1)}kW) were both constrained`;
            cloudDueToCapacity += 1;
            cloudDueToGpu += 1;
          } else if (localCapacityBlocked) {
            routingReason = `local capacity was constrained at ${round(env.localCapacityKw, 1)}kW`;
            cloudDueToCapacity += 1;
          } else if (gpuBlocked) {
            routingReason = `the GPU TDP limit of ${round(env.gpuTdpLimitKw, 1)}kW blocked local placement`;
            cloudDueToGpu += 1;
          } else {
            routingReason = `the current edge preference (${input.edgePreference}) allowed cloud routing with comparable efficiency`;
            cloudDueToPolicy += 1;
          }

          eventDecisions.push(
            `Slot ${String(slot).padStart(2, "0")}: Routed ${unit.unitId} to cloud because ${routingReason}.`,
          );
        }

        if (deferredReasons.has(unit.unitId)) {
          const deferredReason = deferredReasons.get(unit.unitId)!;
          eventDecisions.push(
            `Slot ${String(slot).padStart(2, "0")}: Scheduled ${unit.unitId} after delaying it from slot ${String(deferredReason.fromSlot).padStart(2, "0")} due to ${deferredReason.reason}.`,
          );
          deferredReasons.delete(unit.unitId);
        }

        scheduled.push({
          slot,
          unitId: unit.unitId,
          workloadName: unit.workloadName,
          tier: unit.priorityTier,
          location: best.location,
          powerKw: totalKw,
          gpuTdpKw: unit.gpuTdpKw,
          carbon: targetEnv.carbonIntensity,
          pue: best.location === "local" ? targetEnv.localPue : targetEnv.centralPue,
          cooling: targetEnv.coolingStrategy,
        });
        pending.splice(pending.indexOf(unit), 1);
      });

    for (const unit of [...pending]) {
      if (slot >= unit.deadlineSlot) {
        slaViolations += 1;
        pending.splice(pending.indexOf(unit), 1);
      }
    }

    historyLoads.push((localUsage.get(slot) ?? 0) + (centralUsage.get(slot) ?? 0));
  }

  const previewMetrics = finalizeResult("preview", [...scheduled], deferred.size, slaViolations, [], environment).metrics;

  const summaryDecisions: string[] = [
    `Workload scale ${input.workloadScale.toFixed(1)}x produced ${scheduled.length} scheduled units, ${deferred.size} deferrals, and ${slaViolations} SLA violations across ${input.timeSlots} slots.`,
    `Renewable bias ${input.renewableBias}% and carbon sensitivity ${input.carbonSensitivity} yielded an average optimized carbon intensity of ${previewMetrics.averageCarbonIntensity} and average PUE of ${previewMetrics.averagePue.toFixed(3)}.`,
    `Edge preference ${input.edgePreference} kept ${scheduled.filter((row) => row.location === "local").length} units local and sent ${scheduled.filter((row) => row.location === "central").length} units to cloud.`,
  ];

  if (cloudDueToCapacity > 0 || cloudDueToGpu > 0 || cloudDueToPolicy > 0) {
    summaryDecisions.push(
      `Cloud routing drivers: ${cloudDueToCapacity} due to local capacity pressure, ${cloudDueToGpu} due to GPU TDP limits, and ${cloudDueToPolicy} due to edge-policy flexibility.`,
    );
  }

  if (deferred.size > 0) {
    summaryDecisions.push(
      `Deferral drivers: ${deferredForBetterWindow} for better future windows, ${deferredForCarbon} for high-carbon slots, and ${deferredForPressure} for local pressure relief.`,
    );
  }

  const decisions = [...summaryDecisions, ...eventDecisions];

  return finalizeResult("AI Carbon-Aware Optimized", scheduled, deferred.size, slaViolations, decisions, environment);
}

export function runSimulation(input: SimulationInput): SimulationResult {
  const environment = buildEnvironment(input);
  const units = buildUnits(input);
  return {
    environment,
    baseline: baselineSchedule(units, environment),
    optimized: optimizedSchedule(units, environment, input),
  };
}

export const defaultInput: SimulationInput = {
  timeSlots: 24,
  workloadScale: 1,
  renewableBias: 10,
  localCapacityKw: 92,
  centralCapacityKw: 120,
  gpuTdpLimitKw: 40,
  carbonSensitivity: 60,
  edgePreference: 70,
};
