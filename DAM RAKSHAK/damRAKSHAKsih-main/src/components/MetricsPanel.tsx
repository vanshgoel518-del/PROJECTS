import React, { useState } from 'react';
import {
  AlertCircle,
  Clock,
  Droplets,
  MapPin,
  Route,
  Sprout,
  Users,
  Waves,
} from 'lucide-react';
import { DamSpec, SeverityLevel, SimulationSummary, TownSimulationResult } from '../types';
import { formatDischarge, formatMinutes } from '../simulation/engine';
import { HydrographChart } from './HydrographChart';
import { DisclaimerBanner } from './DisclaimerBanner';

interface MetricsPanelProps {
  dam: DamSpec;
  summary: SimulationSummary;
  simTimeMin: number;
  selectedTownId: string | null;
  onSelectTown: (townId: string) => void;
}

function severityStyles(sev: SeverityLevel): string {
  switch (sev) {
    case 'critical':
      return 'border-red-300 bg-red-50 text-red-700';
    case 'high':
      return 'border-amber-300 bg-amber-50 text-amber-800';
    case 'moderate':
      return 'border-sky-300 bg-sky-50 text-sky-800';
    default:
      return 'border-emerald-300 bg-emerald-50 text-emerald-800';
  }
}

function townStatusBadge(status: TownSimulationResult['status']): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'peak':
      return {
        label: 'PEAK',
        classes: 'bg-red-100 text-red-800 ring-1 ring-red-200',
      };
    case 'flooding':
      return {
        label: 'RISING',
        classes: 'bg-orange-100 text-orange-800 ring-1 ring-orange-200',
      };
    case 'approaching':
      return {
        label: 'ETA <30m',
        classes: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
      };
    case 'receding':
      return {
        label: 'RECEDING',
        classes: 'bg-sky-100 text-sky-800 ring-1 ring-sky-200',
      };
    default:
      return {
        label: 'CLEAR',
        classes: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
      };
  }
}

export const MetricsPanel: React.FC<MetricsPanelProps> = ({
  dam,
  summary,
  simTimeMin,
  selectedTownId,
  onSelectTown,
}) => {
  const [sectionTab, setSectionTab] = useState<'overview' | 'areas'>('overview');

  const selectedTown =
    summary.towns.find((t) => t.id === selectedTownId) ?? summary.towns[0];

  const floodedCount = summary.towns.filter(
    (t) => t.status === 'flooding' || t.status === 'peak' || t.status === 'receding'
  ).length;

  return (
    <aside className="flex h-full flex-col overflow-y-auto border-l border-slate-200 bg-white">
      <div className="space-y-3 p-3">
        {/* Top Header + Severity Pill */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Impact &amp; Telemetry
            </h2>
            <p className="text-[10.5px] text-slate-500">
              {dam.shortName} • {dam.river}
            </p>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${severityStyles(
              summary.severity
            )}`}
          >
            {summary.severity}
          </span>
        </div>

        {/* 2x2 KPI Grid */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-2.5">
            <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <Clock className="h-3 w-3 text-amber-600" />
              <span>1st Arrival</span>
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-slate-900">
              {formatMinutes(summary.earliestArrivalMin)}
            </div>
            <div className="truncate text-[10px] text-slate-500">
              {summary.towns[0]?.name} ({summary.towns[0]?.distanceKm} km)
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-2.5">
            <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <Droplets className="h-3 w-3 text-sky-600" />
              <span>Peak Depth</span>
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-sky-800">
              {summary.peakDepthOverallM} m
            </div>
            <div className="truncate text-[10px] text-slate-500">
              Max Q: {formatDischarge(summary.peakDischargeCumecs)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-2.5">
            <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <Users className="h-3 w-3 text-red-600" />
              <span>Exposed Pop.</span>
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-red-700">
              {(summary.totalExposedPopulation / 1000).toFixed(1)}k
            </div>
            <div className="truncate text-[10px] text-slate-500">
              {floodedCount}/{summary.towns.length} towns reached
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-2.5">
            <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <Waves className="h-3 w-3 text-teal-700" />
              <span>Max Extent</span>
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-teal-800">
              {summary.maxInundatedAreaKm2} km²
            </div>
            <div className="truncate text-[10px] text-slate-500">
              Vol: {summary.releasedVolumeMcm.toLocaleString()} MCM
            </div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSectionTab('overview')}
            className={`rounded-md py-1.5 font-semibold transition ${
              sectionTab === 'overview'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Arrival &amp; Depth
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('areas')}
            className={`rounded-md py-1.5 font-semibold transition ${
              sectionTab === 'areas'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Affected Areas
          </button>
        </div>

        {sectionTab === 'overview' ? (
          <>
            <HydrographChart
              data={summary.hydrograph}
              simTimeMin={simTimeMin}
              maxDurationMin={summary.maxDurationMin}
            />

            {/* Flood Arrival Timeline */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Clock className="h-3.5 w-3.5 text-amber-600" />
                  <span>Flood Arrival Timeline</span>
                </h3>
                <span className="font-mono text-[9.5px] text-slate-500">
                  Click to highlight
                </span>
              </div>

              <div className="space-y-1.5">
                {summary.towns.map((town) => {
                  const badge = townStatusBadge(town.status);
                  const isSelected = town.id === selectedTown?.id;
                  const etaDelta = town.arrivalTimeMin - simTimeMin;
                  const depthPct = Math.min(
                    100,
                    (town.currentDepthM / Math.max(1, town.peakDepthM)) * 100
                  );

                  return (
                    <button
                      key={town.id}
                      type="button"
                      onClick={() => onSelectTown(town.id)}
                      className={`w-full rounded-lg border p-2 text-left transition ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50/80 shadow-2xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-slate-900">
                              {town.name}
                            </span>
                            <span className="font-mono text-[9.5px] text-slate-500">
                              {town.distanceKm}km
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-600">
                            ETA{' '}
                            <span className="font-mono font-semibold text-slate-800">
                              T+{formatMinutes(town.arrivalTimeMin)}
                            </span>
                            {etaDelta > 0 ? (
                              <span className="ml-1 font-medium text-amber-700">
                                (in {formatMinutes(etaDelta)})
                              </span>
                            ) : (
                              <span className="ml-1 font-medium text-red-700">
                                (Peak {formatMinutes(town.peakTimeMin)})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-sky-800">
                            {town.currentDepthM.toFixed(1)} / {town.peakDepthM.toFixed(1)} m
                          </span>
                        </div>
                      </div>

                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            town.status === 'peak'
                              ? 'bg-red-600'
                              : town.status === 'flooding'
                                ? 'bg-orange-500'
                                : town.status === 'receding'
                                  ? 'bg-sky-500'
                                  : 'bg-slate-400'
                          }`}
                          style={{ width: `${Math.max(0, depthPct)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-900">
                  <Sprout className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Farmland</span>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-emerald-800">
                  {summary.totalAgKm2} km²
                </div>
                <div className="text-[10px] text-emerald-900/70">Est. inundated crops</div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-900">
                  <Route className="h-3.5 w-3.5 text-amber-700" />
                  <span>Road Network</span>
                </div>
                <div className="mt-1 font-mono text-base font-bold text-amber-800">
                  {summary.totalRoadKm} km
                </div>
                <div className="text-[10px] text-amber-900/70">Est. submerged roads</div>
              </div>
            </div>

            <div className="space-y-2">
              {summary.towns.map((town) => {
                const isSelected = town.id === selectedTown?.id;
                return (
                  <div
                    key={town.id}
                    onClick={() => onSelectTown(town.id)}
                    className={`cursor-pointer rounded-xl border p-2.5 transition ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/70 shadow-2xs'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3 w-3 text-sky-700" />
                          <span className="text-xs font-semibold text-slate-900">
                            {town.name}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {town.district} • Elev {town.elevationM}m • Spread ~{town.spreadKm} km
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase ${severityStyles(
                          town.severity
                        )}`}
                      >
                        {town.severity}
                      </span>
                    </div>

                    <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-white p-1.5 text-center font-mono text-[10px]">
                      <div>
                        <div className="text-slate-500">Pop.</div>
                        <div className="font-bold text-red-700">
                          {(town.exposedPopulation / 1000).toFixed(1)}k
                        </div>
                      </div>
                      <div className="border-x border-slate-200">
                        <div className="text-slate-500">Depth</div>
                        <div className="font-bold text-sky-800">{town.peakDepthM} m</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Vel.</div>
                        <div className="font-bold text-amber-700">{town.peakVelocityMs} m/s</div>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {town.criticalAssets.map((asset) => (
                        <span
                          key={asset}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9.5px] font-medium text-slate-700"
                        >
                          <AlertCircle className="h-2.5 w-2.5 text-amber-600" />
                          {asset}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <DisclaimerBanner variant="strip" />
      </div>
    </aside>
  );
};
