import React from 'react';
import {
  Activity,
  GitBranch,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { DisclaimerBanner } from './DisclaimerBanner';

export type ActiveTab = 'simulation' | 'pipeline';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onQuickDemo: () => void;
  onReset: () => void;
  isPlaying: boolean;
  onToggleMobileControls: () => void;
}

/** Custom vector illustration brand mark: stylized concrete dam & reservoir waves */
const DamLogoMark: React.FC = () => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-9 w-9 shrink-0 rounded-xl shadow-xs ring-1 ring-sky-200"
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="9" fill="#E0F2FE" />
    {/* Distant hill silhouette */}
    <path d="M0 24L9 14L17 22L27 12L36 21V36H0V24Z" fill="#BAE6FD" />
    {/* Reservoir water */}
    <path d="M0 20H18V36H0V20Z" fill="#0284C7" fillOpacity="0.88" />
    <path d="M2 23.5C4.5 22.3 7 22.3 9.5 23.5C12 24.7 14.5 24.7 17 23.5" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" />
    {/* Illustrated concrete gravity dam */}
    <path d="M16 11H21L26 30H16V11Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M19 11V30" stroke="#CBD5E1" strokeWidth="1.2" />
    {/* Spillway flow arc */}
    <path d="M22.5 18C25.5 18 27.5 21 29 26.5C30.2 28.5 32.5 29.5 36 29V36H25.5L22.5 18Z" fill="#0369A1" fillOpacity="0.85" />
    <path d="M24 22.5C26 23.5 27 26 28 29C30 30.2 32.5 30.5 35 30" stroke="#BAE6FD" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onQuickDemo,
  onReset,
  isPlaying,
  onToggleMobileControls,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-3 px-3 sm:px-4 lg:px-5">
        {/* Left: Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          {activeTab === 'simulation' && (
            <button
              type="button"
              onClick={onToggleMobileControls}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:text-sky-700 lg:hidden"
              aria-label="Toggle scenario controls"
              title="Toggle scenario controls"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          )}
          <DamLogoMark />
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                Dam Rakshak
              </h1>
              <span className="hidden rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 sm:inline">
                SIH PROTOTYPE
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-slate-500 md:block">
              Dam-Break &amp; Flash-Flood Prototype • Vector Map Demo
            </p>
          </div>
        </div>

        {/* Center: Primary Navigation Tabs */}
        <nav
          aria-label="Dashboard view"
          className="flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5"
        >
          <button
            type="button"
            onClick={() => onTabChange('simulation')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3.5 ${
              activeTab === 'simulation'
                ? 'bg-white text-sky-800 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="h-3.5 w-3.5 shrink-0" />
            <span>Simulation</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('pipeline')}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[9px] px-2.5 py-1.5 text-xs font-semibold transition-all sm:px-3.5 ${
              activeTab === 'pipeline'
                ? 'bg-white text-sky-800 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden lg:inline">SPH + Delft3D Pipeline</span>
            <span className="lg:hidden">Pipeline</span>
          </button>
        </nav>

        {/* Right: Disclaimer & Quick Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden xl:block">
            <DisclaimerBanner variant="pill" />
          </div>

          {activeTab === 'simulation' && (
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={onQuickDemo}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-sky-800 active:scale-[0.98]"
                title="Replay flood wave demo from t = 0"
              >
                <Play className="h-3.5 w-3.5 shrink-0 fill-white" />
                <span>{isPlaying ? 'Restart' : 'Run Demo'}</span>
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
                title="Reset scenario & timeline"
                aria-label="Reset scenario and timeline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compact disclaimer strip for smaller viewports */}
      <div className="flex items-center justify-between gap-2 border-t border-amber-200 bg-amber-50 px-3 py-1 xl:hidden">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-900">
          <ShieldAlert className="h-3 w-3 shrink-0 text-amber-600" />
          <span>Illustrative simulation, not for emergency use</span>
        </div>
        <span className="font-mono text-[10px] font-medium text-amber-800">MOCK DATA</span>
      </div>
    </header>
  );
};
