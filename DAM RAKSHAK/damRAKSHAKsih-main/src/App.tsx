import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_DAM_ID, INDIAN_DAMS } from './data/dams';
import { runIllustrativeSimulation } from './simulation/engine';
import { GeeFeedMode, ScenarioParams } from './types';
import { ActiveTab, Header } from './components/Header';
import { ControlPanel } from './components/ControlPanel';
import { FloodMap } from './components/FloodMap';
import { MetricsPanel } from './components/MetricsPanel';
import { PipelineView } from './components/PipelineView';

function defaultScenarioForDam(damId: string): ScenarioParams {
  const dam = INDIAN_DAMS.find((d) => d.id === damId) ?? INDIAN_DAMS[0];
  return {
    reservoirLevelPct: dam.defaultLevelPct,
    breachWidthM: dam.defaultBreachWidthM,
    breachTimeMin: dam.defaultBreachTimeMin,
    breachMode: 'overtopping',
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulation');
  const [selectedDamId, setSelectedDamId] = useState<string>(DEFAULT_DAM_ID);
  const [scenario, setScenario] = useState<ScenarioParams>(() =>
    defaultScenarioForDam(DEFAULT_DAM_ID)
  );

  // Start paused at a compelling mid-propagation moment so the dashboard looks rich on first load
  const [simTimeMin, setSimTimeMin] = useState<number>(145);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);

  // GEE mock feed state (ON by default at subtle opacity so demo immediately showcases it)
  const [geeEnabled, setGeeEnabled] = useState<boolean>(true);
  const [geeMode, setGeeMode] = useState<GeeFeedMode>('sar');
  const [geeOpacity, setGeeOpacity] = useState<number>(0.55);

  const [selectedTownId, setSelectedTownId] = useState<string | null>(
    INDIAN_DAMS[0].towns[0]?.id ?? null
  );
  const [mobileControlsOpen, setMobileControlsOpen] = useState<boolean>(false);

  const selectedDam = useMemo(
    () => INDIAN_DAMS.find((d) => d.id === selectedDamId) ?? INDIAN_DAMS[0],
    [selectedDamId]
  );

  const summary = useMemo(
    () => runIllustrativeSimulation(selectedDam, scenario, simTimeMin),
    [selectedDam, scenario, simTimeMin]
  );

  // Keep simTimeMin inside maxDurationMin when parameters shift
  const maxDurationRef = useRef(summary.maxDurationMin);
  maxDurationRef.current = summary.maxDurationMin;

  useEffect(() => {
    if (simTimeMin > summary.maxDurationMin) {
      setSimTimeMin(summary.maxDurationMin);
    }
  }, [summary.maxDurationMin, simTimeMin]);

  // Smooth playback loop
  useEffect(() => {
    if (!isPlaying) return;

    const tickMs = 90;
    const timer = window.setInterval(() => {
      setSimTimeMin((prev) => {
        const next = prev + 2.4 * speedMultiplier;
        if (next >= maxDurationRef.current) {
          setIsPlaying(false);
          return maxDurationRef.current;
        }
        return next;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speedMultiplier]);

  const handleSelectDam = (damId: string) => {
    const dam = INDIAN_DAMS.find((d) => d.id === damId);
    if (!dam) return;
    setSelectedDamId(dam.id);
    setScenario(defaultScenarioForDam(dam.id));
    setSelectedTownId(dam.towns[0]?.id ?? null);
    // Jump to an informative mid-wave frame and pause so the user immediately sees the river & towns
    setIsPlaying(false);
    setSimTimeMin(135);
    setMobileControlsOpen(false);
  };

  const handleScenarioChange = (patch: Partial<ScenarioParams>) => {
    setScenario((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (preset: 'moderate' | 'severe' | 'extreme') => {
    if (preset === 'moderate') {
      setScenario({
        reservoirLevelPct: 78,
        breachWidthM: Math.round(selectedDam.maxBreachWidthM * 0.28),
        breachTimeMin: 110,
        breachMode: 'piping',
      });
    } else if (preset === 'severe') {
      setScenario({
        reservoirLevelPct: 95,
        breachWidthM: Math.round(selectedDam.maxBreachWidthM * 0.56),
        breachTimeMin: 55,
        breachMode: 'overtopping',
      });
    } else {
      setScenario({
        reservoirLevelPct: 108,
        breachWidthM: Math.round(selectedDam.maxBreachWidthM * 0.88),
        breachTimeMin: 25,
        breachMode: 'overtopping',
      });
    }
    setSimTimeMin(0);
    setIsPlaying(true);
  };

  const handleQuickDemo = () => {
    setActiveTab('simulation');
    setSimTimeMin(0);
    setSpeedMultiplier(2);
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setScenario(defaultScenarioForDam(selectedDam.id));
    setSimTimeMin(145);
    setGeeEnabled(true);
    setGeeMode('sar');
  };

  const handleTogglePlay = () => {
    if (!isPlaying && simTimeMin >= summary.maxDurationMin - 1) {
      setSimTimeMin(0);
    }
    setIsPlaying((p) => !p);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f4f6f8] text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onQuickDemo={handleQuickDemo}
        onReset={handleReset}
        isPlaying={isPlaying}
        onToggleMobileControls={() => setMobileControlsOpen((v) => !v)}
      />

      {activeTab === 'simulation' ? (
        <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          {/* Desktop Left Control Rail */}
          <div className="hidden w-[308px] shrink-0 lg:block xl:w-[324px]">
            <ControlPanel
              dams={INDIAN_DAMS}
              selectedDam={selectedDam}
              onSelectDam={handleSelectDam}
              scenario={scenario}
              onScenarioChange={handleScenarioChange}
              onApplyPreset={handleApplyPreset}
              summary={summary}
              geeEnabled={geeEnabled}
              onToggleGee={() => setGeeEnabled((v) => !v)}
              geeMode={geeMode}
              onGeeModeChange={setGeeMode}
              geeOpacity={geeOpacity}
              onGeeOpacityChange={setGeeOpacity}
              onOpenPipeline={() => setActiveTab('pipeline')}
            />
          </div>

          {/* Mobile Control Drawer Overlay */}
          {mobileControlsOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
                onClick={() => setMobileControlsOpen(false)}
              />
              <div className="relative z-10 h-full w-[88vw] max-w-[340px] shadow-2xl">
                <ControlPanel
                  dams={INDIAN_DAMS}
                  selectedDam={selectedDam}
                  onSelectDam={handleSelectDam}
                  scenario={scenario}
                  onScenarioChange={handleScenarioChange}
                  onApplyPreset={handleApplyPreset}
                  summary={summary}
                  geeEnabled={geeEnabled}
                  onToggleGee={() => setGeeEnabled((v) => !v)}
                  geeMode={geeMode}
                  onGeeModeChange={setGeeMode}
                  geeOpacity={geeOpacity}
                  onGeeOpacityChange={setGeeOpacity}
                  onOpenPipeline={() => {
                    setMobileControlsOpen(false);
                    setActiveTab('pipeline');
                  }}
                  onCloseMobile={() => setMobileControlsOpen(false)}
                />
              </div>
            </div>
          )}

          {/* Center Hero Interactive Map */}
          <section className="flex min-h-[420px] min-w-0 flex-1 flex-col">
            <FloodMap
              dam={selectedDam}
              scenario={scenario}
              summary={summary}
              simTimeMin={simTimeMin}
              isPlaying={isPlaying}
              speedMultiplier={speedMultiplier}
              onTogglePlay={handleTogglePlay}
              onSeek={(t) => {
                setIsPlaying(false);
                setSimTimeMin(t);
              }}
              onSpeedChange={setSpeedMultiplier}
              onResetTime={() => {
                setIsPlaying(false);
                setSimTimeMin(0);
              }}
              geeEnabled={geeEnabled}
              geeMode={geeMode}
              geeOpacity={geeOpacity}
              selectedTownId={selectedTownId}
              onSelectTown={setSelectedTownId}
            />
          </section>

          {/* Right Telemetry & Affected Areas Column */}
          <div className="w-full shrink-0 border-t border-slate-200 lg:h-full lg:w-[340px] lg:border-t-0 xl:w-[376px]">
            <MetricsPanel
              dam={selectedDam}
              summary={summary}
              simTimeMin={simTimeMin}
              selectedTownId={selectedTownId}
              onSelectTown={setSelectedTownId}
            />
          </div>
        </main>
      ) : (
        <main className="flex min-h-0 flex-1 overflow-y-auto">
          <PipelineView
            dam={selectedDam}
            scenario={scenario}
            summary={summary}
            onReturnToSim={() => setActiveTab('simulation')}
          />
        </main>
      )}
    </div>
  );
}

export default App;
