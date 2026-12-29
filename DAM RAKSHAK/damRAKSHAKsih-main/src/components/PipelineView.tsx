import React, { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Database,
  Droplets,
  Layers,
  Satellite,
  ShieldAlert,
  Sparkles,
  Waves,
  Wind,
} from 'lucide-react';
import { DamSpec, ScenarioParams, SimulationSummary } from '../types';
import { DisclaimerBanner } from './DisclaimerBanner';

interface PipelineViewProps {
  dam: DamSpec;
  scenario: ScenarioParams;
  summary: SimulationSummary;
  onReturnToSim: () => void;
}

type StageId = 'trigger' | 'sph' | 'coupling' | 'delft3d' | 'gee';

interface PipelineStage {
  id: StageId;
  step: string;
  title: string;
  subtitle: string;
  zone: string;
  status: string;
  color: string;
  activeCard: string;
  icon: React.FC<{ className?: string }>;
  physics: string;
  inputs: string[];
  outputs: string[];
  whyItFits: string;
  prototypeNote: string;
}

const STAGES: PipelineStage[] = [
  {
    id: 'trigger',
    step: '01',
    title: 'Breach Trigger & Bathymetry',
    subtitle: 'Reservoir State & Failure Initiation',
    zone: 'Reservoir / Dam Crest',
    status: 'Mocked in UI',
    color: 'text-sky-700',
    activeCard: 'border-sky-500 bg-sky-50 ring-2 ring-sky-200',
    icon: Droplets,
    physics:
      'Captures initial reservoir head (MSL), embankment/masonry geometry, spillway gate status, and failure mode (overtopping erosion vs. internal piping).',
    inputs: ['FRL / live reservoir elevation', 'High-res DEM & reservoir bathymetry', 'Breach width & formation time assumptions'],
    outputs: ['Initial free-surface level', 'Dynamic breach opening geometry B(t)', 'Upstream inflow boundary'],
    whyItFits:
      'Sets physically consistent boundary conditions for both near-field particle simulation and mass-balance tracking.',
    prototypeNote:
      'This dashboard lets users adjust level, width, and time sliders to drive deterministic mock formulas.',
  },
  {
    id: 'sph',
    step: '02',
    title: 'SPH Near-Field Solver',
    subtitle: 'Smoothed Particle Hydrodynamics (0–2 km)',
    zone: 'Immediate Breach Zone',
    status: 'Conceptual — Not Run',
    color: 'text-violet-700',
    activeCard: 'border-violet-500 bg-violet-50 ring-2 ring-violet-200',
    icon: Wind,
    physics:
      'Mesh-free Lagrangian Navier-Stokes formulation (e.g., DualSPHysics on GPU) resolves violent 3D free-surface fragmentation, splashing, debris impact, hydraulic jumps, and steep spillway/gorge turbulence right at the breach.',
    inputs: ['3D dam & spillway CAD/DEM mesh', 'Particle spacing (dx ≈ 0.25–1.0 m)', 'Erosion / sediment-coupling parameters'],
    outputs: ['3D pressure & impact loads on near-dam structures', 'High-frequency velocity vectors', 'Time-varying breach outflow hydrograph Q(t)'],
    whyItFits:
      'Conventional shallow-water grids break down under strong vertical accelerations and breaking waves at the breach face; SPH captures them naturally without mesh distortion.',
    prototypeNote:
      'Not executed here. The violet ring near the dam on the map and the "Near-field" depth curve only illustrate where SPH outputs would feed in.',
  },
  {
    id: 'coupling',
    step: '03',
    title: 'Boundary Coupling Interface',
    subtitle: 'One-Way Q(t) & h(t) Transfer',
    zone: 'Cross-Section (~2 km d/s)',
    status: 'Mock JSON Preview',
    color: 'text-amber-700',
    activeCard: 'border-amber-500 bg-amber-50 ring-2 ring-amber-200',
    icon: Layers,
    physics:
      'Integrates SPH particle flux across a tranquil downstream gauge plane to export smoothed discharge Q(t), water-surface elevation h(t), and cross-sectional momentum flux into Delft3D-FM.',
    inputs: ['SPH particle flux planes (1–5 s cadence)', 'Cross-section bathymetry alignment', 'Mass-conservation sanity check'],
    outputs: ['Time-series boundary file (.bc / JSON)', 'Peak Q, volume conserved, & arrival offset', 'Sediment concentration handoff (optional)'],
    whyItFits:
      'Avoids paying GPU 3D particle cost over 100+ km of valley while preserving physically accurate breach hydrograph peaks.',
    prototypeNote:
      'Below is a live mock JSON payload showing the shape of a coupled handoff for the currently selected dam and slider settings.',
  },
  {
    id: 'delft3d',
    step: '04',
    title: 'Delft3D-FM Downstream Routing',
    subtitle: '2D Shallow-Water Unstructured Mesh (2–150 km)',
    zone: 'River Basin & Floodplains',
    status: 'Conceptual — Not Run',
    color: 'text-teal-700',
    activeCard: 'border-teal-500 bg-teal-50 ring-2 ring-teal-200',
    icon: Waves,
    physics:
      'Solves 2D depth-averaged Shallow Water Equations (Saint-Venant) on flexible unstructured triangular/quad grids covering river bends, barrages, levees, bridges, and urban floodplains over hours to days.',
    inputs: ['Coupled Q(t), h(t) hydrograph from SPH', '1–10 m LiDAR/DEM + Manning roughness n', 'Bridges, weirs, levees & tidal downstream BC'],
    outputs: ['Flood arrival time rasters (T_arr)', 'Max water depth h_max & velocity v_max grids', 'Town-level hazard & evacuation polygons'],
    whyItFits:
      'Computationally efficient over 100+ km basins like Sutlej, Tapi, and Krishna—turning an exact breach wave into actionable inundation maps.',
    prototypeNote:
      'Not executed here. All animated polygons, arrival times, and depth profiles in this app are synthetic surrogate calculations.',
  },
  {
    id: 'gee',
    step: '05',
    title: 'Google Earth Engine NRT Feed',
    subtitle: 'Satellite Assimilation & Validation',
    zone: 'Basin-Wide Observation',
    status: 'Mock Overlay',
    color: 'text-emerald-700',
    activeCard: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200',
    icon: Satellite,
    physics:
      'Ingests Sentinel-1 C-SAR (cloud-penetrating VV/VH backscatter), Sentinel-2 NDWI/MNDWI, and GPM precipitation composites to detect real-time surface-water anomalies and validate modeled flood extents.',
    inputs: ['COPERNICUS/S1_GRD & S2_SR_HARMONIZED', '30-day pre-event rolling baseline', 'Terrain shadow & permanent-water masks'],
    outputs: ['Binary flood-anomaly mask (GeoTIFF/tiles)', 'Critical Success Index (CSI) vs. Delft3D', 'Post-event extent calibration updates'],
    whyItFits:
      'Satellite radar penetrates monsoon clouds to verify where water actually reached and continuously tighten roughness/breach assumptions.',
    prototypeNote:
      'The map’s "GEE NRT Feed" layer uses static mock vectors and sample scene IDs — it makes zero calls to Earth Engine APIs.',
  },
];

export const PipelineView: React.FC<PipelineViewProps> = ({
  dam,
  scenario,
  summary,
  onReturnToSim,
}) => {
  const [activeId, setActiveId] = useState<StageId>('sph');
  const activeStage = STAGES.find((s) => s.id === activeId) ?? STAGES[1];

  const mockCouplingPayload = {
    disclaimer: 'Illustrative simulation, not for emergency use',
    status: 'MOCK_PAYLOAD_NOT_LIVE_SOLVER',
    basin: dam.basin,
    dam: dam.name,
    river: dam.river,
    upstream_trigger: {
      failure_mode: scenario.breachMode,
      reservoir_level_pct_frl: scenario.reservoirLevelPct,
      water_level_msl_m: summary.waterLevelM,
      breach_width_m: scenario.breachWidthM,
      breach_time_min: scenario.breachTimeMin,
    },
    planned_sph_near_field: {
      solver_example: 'DualSPHysics (GPU) — NOT EXECUTED',
      domain_km: '0.0 – 2.5',
      gauge_plane_km: 2.0,
      mock_peak_q_cumecs: summary.peakDischargeCumecs,
      mock_released_volume_mcm: summary.releasedVolumeMcm,
    },
    planned_delft3d_downstream: {
      solver_example: 'Delft3D-FM 2D SWE — NOT EXECUTED',
      domain_km: `2.0 – ${summary.riverLengthKm}`,
      earliest_town_arrival_min: summary.earliestArrivalMin,
      mock_max_inundated_km2: summary.maxInundatedAreaKm2,
    },
    gee_validation_hook: {
      collection: dam.gee.collection,
      scene_id_mock: dam.gee.sceneId,
      threshold_db: dam.gee.thresholdDb,
    },
  };

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-5 overflow-y-auto bg-[#f4f6f8] p-4 sm:p-6">
      {/* Top Hero Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                <Cpu className="h-3 w-3" />
                Target Hybrid Architecture
              </span>
              <DisclaimerBanner variant="pill" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              How SPH &amp; Delft3D Would Fit Into Dam Rakshak
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              In a production engineering workflow, no single model efficiently handles both violent
              3D breach hydraulics and 100+ km floodplain routing. This prototype illustrates how{' '}
              <span className="font-semibold text-violet-700">SPH (near-field)</span> couples into{' '}
              <span className="font-semibold text-teal-700">Delft3D-FM (far-field)</span>, validated by{' '}
              <span className="font-semibold text-emerald-700">Google Earth Engine</span> feeds.
            </p>
          </div>

          <button
            type="button"
            onClick={onReturnToSim}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-800"
          >
            <Waves className="h-4 w-4" />
            <span>Back to Live Simulation</span>
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="leading-relaxed">
            <strong className="text-amber-900">Transparency Note:</strong> This frontend-only web app{' '}
            <strong>does not run SPH, Delft3D, or live Google Earth Engine queries.</strong>{' '}
            All charts, flood arrival times, inundation shapes, and JSON values below are deterministic
            mock surrogates designed solely for stakeholder walkthroughs and SIH demos.
          </p>
        </div>
      </div>

      {/* Interactive 5-Stage Coupling Flow */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Interactive Coupling Flow (Click any stage to inspect)
          </h3>
          <span className="font-mono text-[10.5px] font-medium text-slate-500">
            Active Dam: {dam.shortName}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const selected = stage.id === activeId;
            return (
              <div key={stage.id} className="relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => setActiveId(stage.id)}
                  className={`flex w-full flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? stage.activeCard
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-slate-500">
                        STAGE {stage.step}
                      </span>
                      <Icon className={`h-4 w-4 ${stage.color}`} />
                    </div>
                    <div className="text-xs font-bold text-slate-900">{stage.title}</div>
                    <div className="mt-1 text-[10.5px] leading-snug text-slate-600">
                      {stage.subtitle}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-1 border-t border-slate-200/80 pt-2">
                    <span className="truncate font-mono text-[9.5px] text-slate-500">
                      {stage.zone}
                    </span>
                  </div>
                </button>
                {idx < STAGES.length - 1 && (
                  <ArrowRight className="absolute -right-2.5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-0.5 text-slate-500 shadow-2xs md:block" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage Inspector + Mock Coupling JSON */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className={`font-mono text-[11px] font-bold ${activeStage.color}`}>
                STAGE {activeStage.step} • {activeStage.zone}
              </div>
              <h3 className="mt-0.5 text-lg font-bold text-slate-900">{activeStage.title}</h3>
            </div>
            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-900">
              {activeStage.status}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-slate-700">{activeStage.physics}</p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Key Inputs
              </div>
              <ul className="space-y-1 text-xs text-slate-700">
                {activeStage.inputs.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Outputs / Handoff
              </div>
              <ul className="space-y-1 text-xs text-slate-700">
                {activeStage.outputs.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs leading-relaxed text-slate-700">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-sky-900">
                <Sparkles className="h-3.5 w-3.5 text-sky-700" />
                Why this solver fits
              </div>
              {activeStage.whyItFits}
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs leading-relaxed text-amber-950">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-900">
                <Database className="h-3.5 w-3.5 text-amber-700" />
                In this prototype
              </div>
              {activeStage.prototypeNote}
            </div>
          </div>
        </div>

        {/* Live Mock Boundary Payload JSON */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Mock Coupling Payload Schema
            </h3>
            <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-900">
              SAMPLE JSON
            </span>
          </div>
          <p className="mb-3 text-[11px] text-slate-500">
            Updates dynamically from your selected dam ({dam.shortName}) and scenario sliders to
            illustrate the planned handoff contract.
          </p>
          <pre className="flex-1 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono text-[10.5px] leading-relaxed text-sky-100">
            {JSON.stringify(mockCouplingPayload, null, 2)}
          </pre>
        </div>
      </div>

      {/* SPH vs Delft3D Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Physics Division of Labor — SPH vs. Delft3D-FM
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Dimension</th>
                <th className="px-5 py-2.5 font-semibold text-violet-800">
                  SPH (Near-Field Breach)
                </th>
                <th className="px-5 py-2.5 font-semibold text-teal-800">
                  Delft3D-FM (Downstream Routing)
                </th>
                <th className="px-5 py-2.5 font-semibold text-amber-800">This Prototype</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="px-5 py-2.5 font-semibold text-slate-900">Spatial Scale</td>
                <td className="px-5 py-2.5">0–2 km around breach &amp; spillway</td>
                <td className="px-5 py-2.5">2–150+ km river corridor &amp; plains</td>
                <td className="px-5 py-2.5 font-medium text-amber-800">Corridor visualization only</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-semibold text-slate-900">Governing Equations</td>
                <td className="px-5 py-2.5">3D weakly compressible Navier-Stokes</td>
                <td className="px-5 py-2.5">2D depth-averaged Shallow Water (SWE)</td>
                <td className="px-5 py-2.5 font-medium text-amber-800">Mock algebraic surrogate</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-semibold text-slate-900">Discretization</td>
                <td className="px-5 py-2.5">Mesh-free Lagrangian particles</td>
                <td className="px-5 py-2.5">Unstructured flexible mesh</td>
                <td className="px-5 py-2.5 font-medium text-amber-800">Client-side polyline buffers</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-semibold text-slate-900">Typical Runtime</td>
                <td className="px-5 py-2.5">Hours on multi-GPU node</td>
                <td className="px-5 py-2.5">Minutes–hours on CPU/HPC cluster</td>
                <td className="px-5 py-2.5 font-semibold text-emerald-700">&lt; 5 ms in browser</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-semibold text-slate-900">Primary Output</td>
                <td className="px-5 py-2.5">Impact loads, splash &amp; Q(t) curve</td>
                <td className="px-5 py-2.5">Arrival time, h_max, flood extent</td>
                <td className="px-5 py-2.5 font-medium text-amber-800">Illustrative UI demo values</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <DisclaimerBanner variant="strip" />
    </div>
  );
};
