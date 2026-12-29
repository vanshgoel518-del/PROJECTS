import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HydrographPoint } from '../types';
import { formatMinutes } from '../simulation/engine';

interface HydrographChartProps {
  data: HydrographPoint[];
  simTimeMin: number;
  maxDurationMin: number;
}

export const HydrographChart: React.FC<HydrographChartProps> = ({
  data,
  simTimeMin,
  maxDurationMin,
}) => {
  const [mode, setMode] = useState<'depth' | 'discharge'>('depth');

  const closestPoint = data.reduce((best, pt) =>
    Math.abs(pt.timeMin - simTimeMin) < Math.abs(best.timeMin - simTimeMin) ? pt : best
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-900">
            {mode === 'depth' ? 'Water Depth Profile' : 'Breach Hydrograph Q(t)'}
          </h3>
          <p className="text-[10px] text-slate-500">
            {mode === 'depth'
              ? 'Mock near-field (SPH) & downstream (Delft3D)'
              : 'Illustrative discharge in thousand m³/s'}
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() => setMode('depth')}
            className={`rounded-md px-2 py-1 font-semibold transition ${
              mode === 'depth'
                ? 'bg-sky-700 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Depth
          </button>
          <button
            type="button"
            onClick={() => setMode('discharge')}
            className={`rounded-md px-2 py-1 font-semibold transition ${
              mode === 'discharge'
                ? 'bg-sky-700 text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Q(t)
          </button>
        </div>
      </div>

      <div className="h-[172px] w-full rounded-lg border border-slate-200/80 bg-white pt-2 pr-1">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'discharge' ? (
            <AreaChart data={data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="qGradLight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                tick={{ fill: '#64748b', fontSize: 10 }}
                interval={Math.max(4, Math.floor(data.length / 5))}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                unit="k"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#cbd5e1',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#0f172a',
                  boxShadow: '0 8px 20px rgba(15,23,42,0.12)',
                }}
                formatter={(value: number) => [`${value}k m³/s`, 'Discharge (mock)']}
                labelFormatter={(lbl) => `T+ ${lbl}`}
              />
              <ReferenceLine
                x={closestPoint.timeLabel}
                stroke="#d97706"
                strokeWidth={1.75}
                strokeDasharray="3 3"
              />
              <Area
                type="monotone"
                dataKey="dischargeKCumecs"
                stroke="#0369a1"
                strokeWidth={2}
                fill="url(#qGradLight)"
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <LineChart data={data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                tick={{ fill: '#64748b', fontSize: 10 }}
                interval={Math.max(4, Math.floor(data.length / 5))}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                unit="m"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#cbd5e1',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: '#0f172a',
                  boxShadow: '0 8px 20px rgba(15,23,42,0.12)',
                }}
                formatter={(value: number, name: string) => [
                  `${value} m`,
                  name === 'nearFieldDepthM'
                    ? 'Near-field (SPH proxy)'
                    : name === 'midRiverDepthM'
                      ? 'Mid-reach (Delft3D proxy)'
                      : 'Far-reach (Delft3D proxy)',
                ]}
                labelFormatter={(lbl) => `T+ ${lbl}`}
              />
              <ReferenceLine
                x={closestPoint.timeLabel}
                stroke="#d97706"
                strokeWidth={1.75}
                strokeDasharray="3 3"
              />
              <Line
                type="monotone"
                dataKey="nearFieldDepthM"
                stroke="#dc2626"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="midRiverDepthM"
                stroke="#d97706"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="farReachDepthM"
                stroke="#0284c7"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        {mode === 'depth' ? (
          <div className="flex flex-wrap items-center gap-2.5 text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-3 rounded-full bg-red-600" /> Near-field
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-3 rounded-full bg-amber-600" /> Mid-reach
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-3 rounded-full bg-sky-600" /> Far-reach
            </span>
          </div>
        ) : (
          <span className="text-slate-600">
            Horizon: {formatMinutes(maxDurationMin)} • Dashed = current T+
          </span>
        )}
        <span className="font-mono font-medium text-amber-800">Illustrative only</span>
      </div>
    </div>
  );
};
