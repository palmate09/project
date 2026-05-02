# AI-Based Energy Optimization Dashboard

## Overview

This project is an interactive simulation dashboard that demonstrates how AI-inspired scheduling can reduce energy consumption, carbon emissions, and operational cost in a compute environment.

The system models a hybrid infrastructure where workloads can run on local edge resources or on a central cloud. Instead of scheduling every task immediately, the optimizer evaluates multiple conditions such as renewable energy availability, carbon intensity, cooling efficiency, GPU limits, workload priority, and capacity pressure. Based on those factors, it decides whether a workload should run locally, run in the cloud, or be deferred to a better time slot.

This makes the project useful for explaining concepts related to:

- Green computing
- Sustainable AI infrastructure
- Carbon-aware scheduling
- Edge-cloud orchestration
- Data center energy optimization

## Objective

The main objective of this project is to show that workload scheduling can be improved when energy and sustainability signals are considered together with system constraints.

Traditional scheduling often focuses only on whether a task can run. This project adds a second layer of intelligence:

- When should the task run?
- Where should it run?
- Will that slot use cleaner energy?
- Is local cooling efficient at that time?
- Is there enough GPU headroom?
- Should low-priority work be delayed for a greener window?

The project compares two scheduling strategies:

1. Baseline FIFO scheduling
2. AI carbon-aware optimized scheduling

## Problem Statement

Modern AI, analytics, and cloud workloads consume large amounts of electricity. In real systems:

- Renewable energy availability changes over time.
- Carbon intensity is not constant.
- Cooling efficiency varies by operating condition.
- Local capacity is limited.
- Cloud capacity is limited.
- GPU power constraints affect AI workloads.
- Some workloads are urgent, while others can be delayed.

If all workloads are executed immediately without considering these factors, the system may:

- consume more energy,
- emit more carbon,
- increase cost,
- overload local resources,
- or waste cleaner execution windows.

This project simulates a smarter alternative.

## Core Idea

The dashboard creates a time-based environment and runs a scheduling simulation over that environment.

For each time slot, the system estimates:

- renewable energy ratio,
- carbon intensity,
- energy price,
- local PUE,
- cloud PUE,
- local capacity,
- cloud capacity,
- GPU TDP limit,
- active cooling strategy.

Then it creates workloads and tries to place them using either a simple baseline scheduler or an optimized scheduler.

The optimized scheduler uses scoring and rule-based decision logic to favor cleaner, more efficient, and more feasible scheduling windows.

## Project Features

- Interactive slider-based simulation inputs
- Live dashboard updates as parameters change
- Baseline FIFO scheduler for comparison
- Optimized AI-inspired scheduler
- Carbon-aware workload deferral
- Edge versus cloud placement decisions
- GPU TDP-aware workload handling
- Cooling strategy impact on facility efficiency
- PUE-based energy tracking
- Carbon, cost, and energy metrics
- Timeline and decision visualization

## Technology Stack

- React
- TypeScript
- Vite
- CSS

## Project Structure

```text
ai-based-energy-optimization/
|-- src/
|   |-- App.tsx            # Main dashboard UI and live graph rendering
|   |-- simulation.ts      # Simulation engine, workload model, scheduling logic
|   |-- styles.css         # Dashboard styling
|   |-- main.tsx           # React app bootstrap
|-- index.html
|-- package.json
|-- tsconfig.json
|-- vite.config.ts
|-- README.md
```

## How the System Works

### 1. User Inputs

The dashboard allows the user to control key simulation parameters using sliders.

These inputs are:

- `Time Slots`
- `Workload Scale`
- `Renewable Bias`
- `Local Capacity`
- `Cloud Capacity`
- `GPU TDP Limit`
- `Carbon Sensitivity`
- `Edge Preference`

When the user changes any of these values, the simulation runs again immediately and updates the dashboard.

### 2. Environment Generation

The file `src/simulation.ts` builds the environment using the current input values.

For every time slot, it calculates:

- `renewableRatio`: how much renewable energy is available
- `carbonIntensity`: how carbon-heavy the power source is
- `energyPrice`: estimated energy cost for that time period
- `localPue`: local facility efficiency
- `centralPue`: cloud facility efficiency
- `localCapacityKw`: available local compute power
- `centralCapacityKw`: available cloud compute power
- `gpuTdpLimitKw`: available GPU power ceiling
- `coolingStrategy`: current cooling type
- `coolingEfficiencyGain`: improvement due to cooling

The simulation uses solar and wind style curves to create realistic daily behavior. It also adjusts capacity and GPU limits based on time-of-day patterns.

### 3. Workload Generation

The system includes a set of predefined workload templates such as:

- Realtime Fraud Detection
- LLM Batch Fine-Tuning
- Streaming Analytics
- Backup Compression
- Vision Model Inference
- Risk Monte Carlo
- IoT Edge Aggregation
- ETL Warehouse Refresh
- GPU Render Queue
- Customer API Scoring

Each workload has:

- arrival slot
- number of units
- CPU demand
- GPU demand
- GPU TDP requirement
- priority tier
- deadline slot
- latency sensitivity

The `Workload Scale` slider multiplies the number of units, making the environment lighter or heavier.

### 4. Baseline Scheduler

The baseline scheduler follows a simple FIFO-style scheduling process.

It tries to schedule units in arrival order:

1. Try local placement if local capacity and GPU TDP constraints allow it.
2. If local placement fails, try cloud placement.
3. If neither local nor cloud can place the workload before the deadline, count it as an SLA violation.

This scheduler is intentionally simple so that the optimized scheduler can be compared against it.

### 5. Optimized Scheduler

The optimized scheduler is the main highlight of the project.

It does not use machine learning training, but it behaves like an intelligent scheduling system by evaluating many signals together.

It considers:

- workload urgency,
- deadline distance,
- priority tier,
- latency sensitivity,
- carbon intensity,
- renewable availability,
- cooling efficiency,
- PUE,
- GPU TDP fit,
- local and cloud capacity,
- edge preference.

It can make three major decisions:

1. Schedule locally
2. Schedule in the cloud
3. Defer the workload to a later slot

Deferral is mainly used for non-latency-sensitive, lower-priority work when a better future slot is available.

## Cooling Model

The project includes three conceptual cooling strategies:

- Free-air cooling
- Liquid cooling
- Immersion cooling

These are assigned based on hour of day and influence the `coolingEfficiencyGain`.

Cooling affects the final facility energy because facility energy is derived from:

```text
facility energy = IT energy x PUE x (1 - cooling efficiency gain)
```

This is a simplified but useful way to show that cooling design impacts total energy consumption.

## Important Metrics

The dashboard reports the following key metrics for both baseline and optimized scheduling.

### Facility Energy

Total facility-level energy use after including cooling and infrastructure overhead.

### Carbon Emissions

Estimated carbon emitted based on facility energy and carbon intensity.

### Energy Cost

Estimated operating cost using time-based energy price values.

### Average PUE

Average power usage effectiveness of the resulting schedule.

### Deferred Units

How many schedulable units were intentionally delayed by the optimized scheduler.

### Edge vs Cloud

Shows how many units ran locally versus in the cloud.

### SLA Violations

Shows how many workloads could not be completed before their deadline.

## Meaning of Each Input Parameter

### 1. Time Slots

Controls the simulation length.

- Lower values mean a shorter planning horizon.
- Higher values allow the scheduler to explore more deferred placements.

### 2. Workload Scale

Controls overall workload intensity.

- Higher values create more work units.
- This increases demand, congestion, and scheduling pressure.

### 3. Renewable Bias

Increases the renewable ratio in each time slot.

- Higher values simulate a greener energy environment.
- This usually reduces carbon intensity.

### 4. Local Capacity

Controls how much local compute power is available.

- Higher values allow more workloads to stay on edge or local infrastructure.
- Lower values can force more cloud routing.

### 5. Cloud Capacity

Controls how much central or cloud compute capacity is available.

- Higher values allow more fallback cloud execution.
- Lower values increase competition for central placement.

### 6. GPU TDP Limit

Controls the maximum allowed GPU power envelope for local execution.

- Important for GPU-heavy AI workloads.
- Lower values make local GPU scheduling more restrictive.

### 7. Carbon Sensitivity

Controls how strongly the environment reacts to carbon-related behavior.

- Higher values lower carbon intensity more aggressively in the model.
- This changes the optimizer's slot preferences.

### 8. Edge Preference

Represents how strongly the optimizer prefers local/edge execution over cloud routing.

- Higher values favor edge placement.
- Lower values make cloud execution more acceptable.

## Dashboard Sections

### Control Panel

Located on the left side of the interface.

It includes:

- all simulation sliders,
- live value display,
- cooling model summary.

### Hero Summary

Shows quick optimized results:

- deferred units,
- SLA violations,
- edge vs cloud ratio.

### Metric Cards

Compares baseline and optimized values for:

- facility energy,
- carbon emissions,
- energy cost,
- average PUE.

### Optimization Signal Timeline

Shows a simplified live graph of:

- demand,
- renewable availability,
- carbon pressure,
- edge actual,
- edge target.

It also displays summary badges for:

- local capacity,
- cloud capacity,
- GPU limit,
- carbon sensitivity,
- edge preference.

### Carbon-Aware Decisions

Displays a sample of textual decisions made by the optimized scheduler.

Examples:

- a workload was deferred to a greener slot,
- a workload was routed to cloud due to local constraints.

### Optimized Timeline

Shows where each scheduled unit was placed over time.

This makes it easier to explain execution placement visually.

### Execution Table

Displays schedule details including:

- slot
- unit ID
- priority tier
- location
- power
- carbon
- PUE
- cooling strategy

## AI Logic Explanation

If someone asks why this project is called AI-based, the best explanation is:

This project uses AI-inspired decision logic rather than a trained machine learning model. The optimizer analyzes multiple signals at once and makes adaptive decisions about scheduling, rerouting, and deferral. That behavior is more intelligent than fixed first-come-first-served execution.

In simple words:

- It observes the system state.
- It scores possible placements.
- It chooses the better option.
- It adapts when inputs change.

That is why the project is described as AI-based energy optimization.

## Formula-Level Summary

The simulation uses simplified formulas to keep the logic understandable.

Examples:

- renewable ratio depends on solar curve, wind curve, and renewable bias
- carbon intensity decreases as renewable energy increases
- local and cloud PUE vary with cooling and renewable conditions
- facility energy depends on IT energy, PUE, and cooling gain
- workload selection depends on priority, urgency, carbon context, and hardware fit

This is a simulation model, not a production-grade energy market model. The goal is educational clarity and interactive analysis.

## How to Run the Project

### Prerequisites

- Node.js
- npm

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## How to Use the Dashboard

1. Start the app.
2. Open the dashboard in the browser.
3. Change the slider values.
4. Observe how the graph, metrics, decisions, and timeline change.
5. Compare baseline and optimized results.

## Expected Learning Outcomes

This project helps demonstrate:

- how energy-aware scheduling works,
- how carbon-aware decision-making can improve sustainability,
- how capacity and GPU limits affect workload placement,
- how edge-cloud balancing changes with policy inputs,
- how cooling efficiency impacts facility energy.

## Example Explanation for Teachers or Evaluators

You can explain the project like this:

This project simulates a smart workload scheduler for energy optimization. It compares a simple baseline scheduler with an AI-inspired optimized scheduler. The optimized scheduler considers renewable energy, carbon intensity, cooling efficiency, local and cloud capacity, GPU limits, and workload priority before deciding where and when a task should run. The dashboard allows us to change these parameters live and observe how the scheduling results, energy use, carbon emissions, and routing behavior change.

## Limitations

This project is a simulation and should be presented as such.

It does not:

- connect to real cloud APIs,
- collect real-time energy grid data,
- train a machine learning model,
- execute actual compute jobs.

Instead, it provides a realistic educational model for demonstrating optimization ideas.

## Possible Future Improvements

- Add real-time electricity or carbon data APIs
- Add workload import from external files
- Add charts for baseline vs optimized slot-by-slot comparison
- Add downloadable reports
- Add a trained ML model for demand forecasting
- Add battery storage or solar generation modeling
- Add workload categories defined by the user

## Conclusion

This project shows that workload scheduling becomes more effective when energy, carbon, cooling, and capacity signals are considered together. Even without a complex ML pipeline, an intelligent scheduler can make better decisions than a simple FIFO approach.

The dashboard makes those decisions visible and interactive, which makes the project suitable for academic demonstration, discussion, and extension.
