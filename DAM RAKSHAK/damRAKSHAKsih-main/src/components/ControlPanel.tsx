import React from 'react';
import {
  ChevronDown,
  Clock,
  Droplets,
  Gauge,
  Info,
  Layers,
  MapPin,
  MoveHorizontal,
  Radio,
  Satellite,
  X,
} from 'lucide-react';
import {
  BreachMode,
  DamSpec,
  GeeFeedMode,
  ScenarioParams,
  SimulationSummary,
} from '../types';
import { DISCLAIMER_TEXT } from './DisclaimerBanner';

interface ControlPanelProps {
  dams: DamSpec[];
  selectedDam: DamSpec;
  onSelectDam: (damId: string) => void;
  scenario: ScenarioParams;
  onScenarioChange: (patch: Partial<ScenarioParams>) => void;
  onApplyPreset: (preset: 'moderate' | 'severe' | 'extreme') => void;
  summary: SimulationSummary;
  geeEnabled: boolean;
  onToggleGee: () => void;
  geeMode: GeeFeedMode;
  onGeeModeChange: (mode: GeeFeedMode) => void;
  geeOpacity: number;
  onGeeOpacityChange: (opacity: number) => void;
  onOpenPipeline: () => void;
  onCloseMobile?: () => void;
}

function sliderTrackBg(value: number, min: number, max: number, color: string): string {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #e2e8f0 ${pct}%, #e2e8f0 100%)`;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  dams,
  selectedDam,
  onSelectDam,
  scenario,
  onScenarioChange,
  onApplyPreset,
  summary,
  geeEnabled,
  onToggleGee,
  geeMode,
  onGeeModeChange,
  geeOpacity,
  onGeeOpacityChange,
  onOpenPipeline,
  onCloseMobile,
}) => {
  const isOvertoppingSurcharge = scenario.reservoirLevelPct > 100;

  return (
    <aside className="flex h-full flex-col overflow-y-auto border-r border-slate-200 bg-white">
      {/* Mobile drawer header */}
      {onCloseMobile && (
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 lg:hidden">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Scenario Controls
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg border border-slate-300 p-1 text-slate-600 hover:text-slate-900"
            aria-label="Close controls"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="space-y-3 p-3">
        {/* 1. Dam Selector */}
        <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="dam-select"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600"
            >
              <MapPin className="h-3.5 w-3.5 text-sky-700" />
              <span>Select Dam</span>
            </label>
            <span className="font-mono text-[10px] font-medium text-slate-500">
              {dams.length} Indian Basins
            </span>
          </div>

          <div className="relative">
            <select
              id="dam-select"
              value={selectedDam.id}
              onChange={(e) => onSelectDam(e.target.value)}
              className="w-full appearance-none truncate rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 pr-7 text-xs font-semibold text-slate-900 shadow-2xs outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-200"
            >
              {dams.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName} — {d.river}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          </div>

          {/* Quick-jump chips */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {dams.slice(0, 4).map((d) => {
              const active = d.id === selectedDam.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDam(d.id)}
                  className={`rounded-md px-2 py-0.5 text-[10.5px] font-medium transition ${
                    active
                      ? 'bg-sky-700 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-800'
                  }`}
                >
                  {d.shortName}
                </button>
              );
            })}
          </div>

          {/* Reservoir specs */}
          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-white p-2 text-center">
            <div>
              <div className="text-[9.5px] uppercase tracking-wide text-slate-500">Height</div>
              <div className="font-mono text-xs font-semibold text-slate-900">
                {selectedDam.heightM} m
              </div>
            </div>
            <div className="border-x border-slate-200">
              <div className="text-[9.5px] uppercase tracking-wide text-slate-500">Storage</div>
              <div className="font-mono text-xs font-semibold text-slate-900">
                {selectedDam.capacityBcm} BCM
              </div>
            </div>
            <div>
              <div className="text-[9.5px] uppercase tracking-wide text-slate-500">FRL</div>
              <div className="font-mono text-xs font-semibold text-slate-900">
                {selectedDam.frlM} m
              </div>
            </div>
          </div>

          <p className="mt-2 text-[11px] leading-snug text-slate-600">
            <span className="font-semibold text-slate-800">{selectedDam.river}</span> •{' '}
            {selectedDam.state}
          </p>
        </section>

        {/* 2. Scenario Controls */}
        <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              <Gauge className="h-3.5 w-3.5 text-sky-700" />
              <span>Scenario Controls</span>
            </span>
            <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-slate-500">
              MOCK
            </span>
          </div>

          {/* One-click presets */}
          <div className="mb-2.5 grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'moderate', label: 'Moderate' },
                { id: 'severe', label: 'Severe' },
                { id: 'extreme', label: 'Extreme' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onApplyPreset(p.id)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-sky-400 hover:bg-sky-50 hover:text-sky-800"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Breach Mode */}
          <div className="mb-3">
            <div className="mb-1 text-[11px] font-medium text-slate-700">Failure Mechanism</div>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              {(['overtopping', 'piping'] as BreachMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onScenarioChange({ breachMode: mode })}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize transition ${
                    scenario.breachMode === mode
                      ? mode === 'overtopping'
                        ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
                        : 'bg-sky-50 text-sky-800 ring-1 ring-sky-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Reservoir Level */}
          <div className="mb-3">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-800">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                Reservoir Level
              </span>
              <span
                className={`font-mono font-semibold ${
                  isOvertoppingSurcharge ? 'text-red-600' : 'text-sky-700'
                }`}
              >
                {scenario.reservoirLevelPct}% FRL
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={110}
              step={1}
              value={scenario.reservoirLevelPct}
              onChange={(e) =>
                onScenarioChange({ reservoirLevelPct: Number(e.target.value) })
              }
              style={{
                background: sliderTrackBg(
                  scenario.reservoirLevelPct,
                  50,
                  110,
                  isOvertoppingSurcharge ? '#dc2626' : '#0369a1'
                ),
              }}
              className="rakshak-slider w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>50%</span>
              <span className="font-medium text-slate-700">{summary.waterLevelM} m MSL</span>
              <span>110%</span>
            </div>
          </div>

          {/* Breach Width */}
          <div className="mb-3">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-800">
                <MoveHorizontal className="h-3.5 w-3.5 text-amber-600" />
                Breach Width
              </span>
              <span className="font-mono font-semibold text-amber-700">
                {scenario.breachWidthM} m
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={selectedDam.maxBreachWidthM}
              step={5}
              value={scenario.breachWidthM}
              onChange={(e) =>
                onScenarioChange({ breachWidthM: Number(e.target.value) })
              }
              style={{
                background: sliderTrackBg(
                  scenario.breachWidthM,
                  30,
                  selectedDam.maxBreachWidthM,
                  '#d97706'
                ),
              }}
              className="rakshak-slider w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>30 m</span>
              <span>Crest: {selectedDam.lengthM.toLocaleString()} m</span>
              <span>{selectedDam.maxBreachWidthM} m</span>
            </div>
          </div>

          {/* Breach Formation Time */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-800">
                <Clock className="h-3.5 w-3.5 text-violet-600" />
                Breach Time
              </span>
              <span className="font-mono font-semibold text-violet-700">
                {scenario.breachTimeMin} min
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={180}
              step={5}
              value={scenario.breachTimeMin}
              onChange={(e) =>
                onScenarioChange({ breachTimeMin: Number(e.target.value) })
              }
              style={{
                background: sliderTrackBg(
                  scenario.breachTimeMin,
                  15,
                  180,
                  '#6d28d9'
                ),
              }}
              className="rakshak-slider w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>15m (rapid)</span>
              <span>180m (gradual)</span>
            </div>
          </div>
        </section>

        {/* 3. Google Earth Engine NRT Feed Layer */}
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/55 p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Satellite className="h-3.5 w-3.5 text-emerald-700" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
                GEE NRT Feed
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleGee}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                geeEnabled
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'border border-slate-300 bg-white text-slate-500 hover:text-slate-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  geeEnabled ? 'bg-emerald-200 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {geeEnabled ? 'ACTIVE' : 'OFF'}
            </button>
          </div>

          <p className="mb-2 text-[10.5px] leading-snug text-slate-600">
            Simulated Sentinel-1 SAR / NDWI surface-water feed{' '}
            <span className="font-medium text-amber-800">(mock raster)</span>.
          </p>

          {/* Feed Mode Pills */}
          <div className="mb-2 grid grid-cols-3 gap-1">
            {(
              [
                { id: 'sar', label: 'SAR VV/VH' },
                { id: 'ndwi', label: 'NDWI' },
                { id: 'anomaly', label: 'Anomaly' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={!geeEnabled}
                onClick={() => onGeeModeChange(m.id)}
                className={`rounded-md px-1.5 py-1 text-[10px] font-semibold transition ${
                  geeMode === m.id && geeEnabled
                    ? 'bg-emerald-700 text-white'
                    : 'border border-emerald-200/90 bg-white text-slate-600 hover:border-emerald-400 disabled:opacity-45'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Opacity slider */}
          <div className="mb-2">
            <div className="mb-1 flex items-center justify-between text-[10.5px]">
              <span className="flex items-center gap-1 text-slate-600">
                <Layers className="h-3 w-3" />
                Overlay Opacity
              </span>
              <span className="font-mono font-semibold text-emerald-800">
                {Math.round(geeOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.95}
              step={0.05}
              disabled={!geeEnabled}
              value={geeOpacity}
              onChange={(e) => onGeeOpacityChange(Number(e.target.value))}
              style={{
                background: sliderTrackBg(geeOpacity, 0.15, 0.95, '#047857'),
              }}
              className="rakshak-slider w-full disabled:opacity-40"
            />
          </div>

          {/* Mock Satellite Scene Metadata */}
          <div className="space-y-1 rounded-lg border border-emerald-200/80 bg-white p-2 font-mono text-[9.5px]">
            <div className="flex items-center justify-between font-semibold text-emerald-800">
              <span className="flex items-center gap-1">
                <Radio className="h-2.5 w-2.5" />
                {selectedDam.gee.orbit.split(' • ')[0]}
              </span>
              <span>{selectedDam.gee.resolutionM}m px</span>
            </div>
            <div className="truncate text-slate-500" title={selectedDam.gee.sceneId}>
              {selectedDam.gee.sceneId}
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-1 text-slate-700">
              <span>{selectedDam.gee.thresholdDb} dB</span>
              <span className="font-semibold text-emerald-700">
                +{selectedDam.gee.detectedAnomalyKm2} km²
              </span>
            </div>
          </div>
        </section>

        {/* 4. Model Coupling Pointer */}
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700" />
            <div className="space-y-1 text-[10.5px] leading-snug text-slate-600">
              <p>
                <strong className="text-slate-900">Mock equations only.</strong> Neither{' '}
                <span className="font-medium text-violet-700">SPH</span> nor{' '}
                <span className="font-medium text-sky-700">Delft3D</span> runs in this prototype.
              </p>
              <button
                type="button"
                onClick={onOpenPipeline}
                className="inline-flex items-center gap-1 font-semibold text-sky-700 underline decoration-sky-300 underline-offset-2 hover:text-sky-900"
              >
                Inspect SPH → Delft3D coupling →
              </button>
            </div>
          </div>
        </section>

        <div className="pb-1 text-center text-[10px] font-medium text-amber-800">
          {DISCLAIMER_TEXT}
        </div>
      </div>
    </aside>
  );
};
