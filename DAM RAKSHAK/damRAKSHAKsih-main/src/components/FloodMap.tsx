import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  FastForward,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Route,
  Satellite,
  SkipBack,
} from 'lucide-react';
import {
  BasemapStyle,
  DamSpec,
  GeeFeedMode,
  ScenarioParams,
  SimulationSummary,
  TownSimulationResult,
} from '../types';
import {
  buildFloodPolygon,
  formatMinutes,
  sliceRiverPath,
} from '../simulation/engine';
import { DisclaimerBanner } from './DisclaimerBanner';

interface FloodMapProps {
  dam: DamSpec;
  scenario: ScenarioParams;
  summary: SimulationSummary;
  simTimeMin: number;
  isPlaying: boolean;
  speedMultiplier: number;
  onTogglePlay: () => void;
  onSeek: (timeMin: number) => void;
  onSpeedChange: (speed: number) => void;
  onResetTime: () => void;
  geeEnabled: boolean;
  geeMode: GeeFeedMode;
  geeOpacity: number;
  selectedTownId: string | null;
  onSelectTown: (townId: string) => void;
}

const BASEMAP_CONFIG: Record<
  BasemapStyle,
  { url: string; attribution: string; label: string; maxZoom: number; className?: string }
> = {
  topo: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, USGS, NOAA, OpenStreetMap',
    label: 'Topo',
    maxZoom: 18,
    className: 'vector-illustrated-tiles',
  },
  street: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, TomTom',
    label: 'Street',
    maxZoom: 18,
    className: 'vector-illustrated-tiles',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    label: 'Satellite',
    maxZoom: 18,
  },
};

function statusColor(status: TownSimulationResult['status']): string {
  switch (status) {
    case 'peak':
      return '#dc2626';
    case 'flooding':
      return '#ea580c';
    case 'approaching':
      return '#d97706';
    case 'receding':
      return '#0284c7';
    default:
      return '#64748b';
  }
}

export const FloodMap: React.FC<FloodMapProps> = ({
  dam,
  scenario,
  summary,
  simTimeMin,
  isPlaying,
  speedMultiplier,
  onTogglePlay,
  onSeek,
  onSpeedChange,
  onResetTime,
  geeEnabled,
  geeMode,
  geeOpacity,
  selectedTownId,
  onSelectTown,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const staticGroupRef = useRef<L.LayerGroup | null>(null);
  const geeGroupRef = useRef<L.LayerGroup | null>(null);
  const floodGroupRef = useRef<L.LayerGroup | null>(null);
  const townGroupRef = useRef<L.LayerGroup | null>(null);
  const prevDamIdRef = useRef<string | null>(null);

  const [basemap, setBasemap] = useState<BasemapStyle>('topo');
  const [showSphZone, setShowSphZone] = useState(true);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: dam.mapCenter,
      zoom: dam.mapZoom,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: 'topleft' }).addTo(map);

    staticGroupRef.current = L.layerGroup().addTo(map);
    geeGroupRef.current = L.layerGroup().addTo(map);
    floodGroupRef.current = L.layerGroup().addTo(map);
    townGroupRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Swap basemap tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    const cfg = BASEMAP_CONFIG[basemap];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      className: cfg.className ?? '',
      crossOrigin: true,
    });
    layer.addTo(map);
    layer.bringToBack();
    tileLayerRef.current = layer;
  }, [basemap]);

  // Draw static vector-illustrated layers: reservoir, river path, SPH ring, custom SVG dam marker
  useEffect(() => {
    const map = mapRef.current;
    const group = staticGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (prevDamIdRef.current !== dam.id) {
      if (prevDamIdRef.current === null) {
        map.setView(dam.mapCenter, dam.mapZoom, { animate: false });
      } else {
        map.flyTo(dam.mapCenter, dam.mapZoom, { duration: 1.0 });
      }
      prevDamIdRef.current = dam.id;
    }

    // Illustrated reservoir polygon with crisp stroke
    const isSurcharge = scenario.reservoirLevelPct > 100;
    L.polygon(dam.reservoirPolygon, {
      color: isSurcharge ? '#dc2626' : '#0369a1',
      weight: 2,
      fillColor: isSurcharge ? '#0284c7' : '#0ea5e9',
      fillOpacity: Math.min(0.75, 0.42 + (scenario.reservoirLevelPct - 50) * 0.005),
    })
      .bindTooltip(
        `<div><strong>${dam.name} Reservoir</strong><br/>Level: ${summary.waterLevelM} m MSL (${scenario.reservoirLevelPct}% FRL)<br/>Storage: ${dam.capacityBcm} BCM</div>`,
        { className: 'rakshak-tooltip', sticky: true }
      )
      .addTo(group);

    // Subtle white halo + dashed slate river centerline
    L.polyline(dam.riverPath, {
      color: '#ffffff',
      weight: 5,
      opacity: 0.65,
    }).addTo(group);

    L.polyline(dam.riverPath, {
      color: '#0369a1',
      weight: 2.2,
      opacity: 0.85,
      dashArray: '6 5',
    }).addTo(group);

    // Conceptual SPH near-field zone ring (~4.8 km radius)
    if (showSphZone) {
      L.circle(dam.coords, {
        radius: 4800,
        color: '#6d28d9',
        weight: 1.75,
        dashArray: '5 4',
        fillColor: '#7c3aed',
        fillOpacity: 0.09,
      })
        .bindTooltip(
          `<div><strong>Near-Field SPH Zone (Conceptual)</strong><br/>~0–5 km rapid 3D breach hydraulics.<br/><span style="color:#b45309;font-weight:600">Not executed in prototype</span></div>`,
          { className: 'rakshak-tooltip' }
        )
        .addTo(group);
    }

    // Custom vector-illustrated concrete dam SVG marker
    const damIcon = L.divIcon({
      className: 'dam-marker-wrapper',
      html: `
        <div style="position:relative;width:28px;height:28px;">
          <div class="dam-pulse-ring"></div>
          <svg viewBox="0 0 28 28" width="28" height="28" style="position:relative;z-index:2;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.4));">
            <circle cx="14" cy="14" r="12.5" fill="#ffffff" stroke="#dc2626" stroke-width="2.2"/>
            <path d="M7 18.5H12.5L15 8.5H11L7 18.5Z" fill="#0f172a"/>
            <path d="M13 18.5L15.2 9.5H17.5L21 18.5H13Z" fill="#dc2626"/>
            <path d="M6.5 20.5C9 19.3 11.5 21.5 14 20.3C16.5 19.1 19 21.3 21.5 20.1" fill="none" stroke="#0284c7" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    L.marker(dam.coords, { icon: damIcon, zIndexOffset: 900 })
      .bindTooltip(
        `<div><strong>${dam.name}</strong><br/>${dam.river} • ${dam.heightM} m high<br/>Peak Q<sub>mock</sub>: ${(
          summary.peakDischargeCumecs / 1000
        ).toFixed(1)}k m³/s</div>`,
        { className: 'rakshak-tooltip', direction: 'top', offset: [0, -12] }
      )
      .addTo(group);
  }, [dam, scenario.reservoirLevelPct, showSphZone, summary.peakDischargeCumecs, summary.waterLevelM]);

  // Draw Google Earth Engine NRT mock vector-raster overlay
  useEffect(() => {
    const group = geeGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!geeEnabled) return;

    const palette =
      geeMode === 'sar'
        ? { outer: '#0f766e', mid: '#0d9488', core: '#14b8a6', grid: '#0f766e' }
        : geeMode === 'ndwi'
          ? { outer: '#1d4ed8', mid: '#0284c7', core: '#06b6d4', grid: '#1d4ed8' }
          : { outer: '#047857', mid: '#10b981', core: '#ca8a04', grid: '#047857' };

    const lats = [...dam.riverPath, ...dam.reservoirPolygon].map((p) => p[0]);
    const lngs = [...dam.riverPath, ...dam.reservoirPolygon].map((p) => p[1]);
    const pad = 0.08;
    const minLat = Math.min(...lats) - pad;
    const maxLat = Math.max(...lats) + pad;
    const minLng = Math.min(...lngs) - pad;
    const maxLng = Math.max(...lngs) + pad;

    // Scene tile footprint
    L.rectangle(
      [
        [minLat, minLng],
        [maxLat, maxLng],
      ],
      {
        color: palette.grid,
        weight: 1.4,
        opacity: 0.72 * geeOpacity,
        dashArray: '6 4',
        fillColor: palette.outer,
        fillOpacity: 0.04 * geeOpacity,
        interactive: false,
      }
    ).addTo(group);

    // Subtle MGRS-like tile grid
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      const lat = minLat + ((maxLat - minLat) * i) / steps;
      const lng = minLng + ((maxLng - minLng) * i) / steps;
      L.polyline(
        [
          [lat, minLng],
          [lat, maxLng],
        ],
        {
          color: palette.grid,
          weight: 0.75,
          opacity: 0.25 * geeOpacity,
          interactive: false,
        }
      ).addTo(group);
      L.polyline(
        [
          [minLat, lng],
          [maxLat, lng],
        ],
        {
          color: palette.grid,
          weight: 0.75,
          opacity: 0.25 * geeOpacity,
          interactive: false,
        }
      ).addTo(group);
    }

    // Illustrated satellite-detected wet-corridor mask
    const fullRiver = sliceRiverPath(dam.riverPath, 0, 0.96);
    L.polygon(buildFloodPolygon(fullRiver, 4.7, false), {
      color: palette.mid,
      weight: 1.1,
      opacity: 0.55 * geeOpacity,
      dashArray: '4 3',
      fillColor: palette.outer,
      fillOpacity: 0.16 * geeOpacity,
      interactive: false,
    }).addTo(group);

    dam.towns.slice(1, 4).forEach((t, idx) => {
      L.circle(t.coords, {
        radius: 3400 + idx * 1400,
        color: palette.grid,
        weight: 1.2,
        opacity: 0.55 * geeOpacity,
        fillColor: palette.core,
        fillOpacity: 0.12 * geeOpacity,
        dashArray: '3 4',
      })
        .bindTooltip(
          `<div><strong>GEE Mock Anomaly Patch</strong><br/>Near ${t.name}<br/>Index: ${geeMode.toUpperCase()} (${dam.gee.thresholdDb} dB)<br/><span style="color:#b45309;font-weight:600">Illustrative static overlay</span></div>`,
          { className: 'rakshak-tooltip' }
        )
        .addTo(group);
    });
  }, [dam, geeEnabled, geeMode, geeOpacity]);

  // Animate crisp vector-illustrated flood spread polygons
  useEffect(() => {
    const group = floodGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const frontFrac = Math.min(1, summary.waveFrontKm / Math.max(1, summary.riverLengthKm));
    if (frontFrac <= 0.005) return;

    const tailFrac = Math.min(frontFrac * 0.72, summary.waveTailKm / Math.max(1, summary.riverLengthKm));
    const dischargeScale = Math.max(0.65, Math.min(1.65, Math.pow(summary.peakDischargeCumecs / 65000, 0.34)));

    // 0. Crisp white cartographic outer halo so flood illustration pops cleanly off real map
    const outerSlice = sliceRiverPath(dam.riverPath, 0, frontFrac);
    if (outerSlice.length >= 2) {
      const outerPoly = buildFloodPolygon(outerSlice, 3.8 * dischargeScale, true);
      L.polygon(outerPoly, {
        color: '#ffffff',
        weight: 4,
        opacity: 0.85,
        fill: false,
        interactive: false,
      }).addTo(group);

      // 1. Shallow floodplain ribbon (0.3 – 1.5 m)
      L.polygon(outerPoly, {
        color: '#0284c7',
        weight: 1.3,
        opacity: 0.85,
        fillColor: '#38bdf8',
        fillOpacity: 0.42,
        interactive: false,
      }).addTo(group);
    }

    // 2. Moderate depth ribbon (1.5 – 4 m)
    const midEnd = Math.max(0, frontFrac * 0.94);
    const midSlice = sliceRiverPath(dam.riverPath, tailFrac * 0.25, midEnd);
    if (midSlice.length >= 2) {
      L.polygon(buildFloodPolygon(midSlice, 2.35 * dischargeScale, true), {
        color: '#075985',
        weight: 1,
        opacity: 0.7,
        fillColor: '#0284c7',
        fillOpacity: 0.52,
        interactive: false,
      }).addTo(group);
    }

    // 3. High depth / fast-flow channel (4 – 8 m)
    const highEnd = Math.max(0, frontFrac * 0.78);
    const highSlice = sliceRiverPath(dam.riverPath, tailFrac * 0.45, highEnd);
    if (highSlice.length >= 2) {
      L.polygon(buildFloodPolygon(highSlice, 1.35 * dischargeScale, true), {
        color: '#c2410c',
        weight: 1,
        opacity: 0.8,
        fillColor: '#f97316',
        fillOpacity: 0.62,
        interactive: false,
      }).addTo(group);
    }

    // 4. Severe surge near breach (> 8 m)
    const peakEnd = Math.min(0.45, frontFrac * 0.52);
    if (peakEnd > 0.03) {
      const peakSlice = sliceRiverPath(dam.riverPath, 0, peakEnd);
      if (peakSlice.length >= 2) {
        L.polygon(buildFloodPolygon(peakSlice, 0.8 * dischargeScale, true), {
          color: '#991b1b',
          weight: 1.1,
          opacity: 0.85,
          fillColor: '#dc2626',
          fillOpacity: 0.72,
          interactive: false,
        }).addTo(group);
      }
    }

    // Leading wave front badge offset cleanly from river line
    const headPt = outerSlice[outerSlice.length - 1];
    if (headPt && frontFrac < 0.995) {
      const waveIcon = L.divIcon({
        className: 'wave-front-marker',
        html: `
          <div style="position:relative;width:0;height:0;">
            <span style="position:absolute;left:-6px;top:-6px;width:12px;height:12px;border-radius:9999px;background:#0284c7;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.45);"></span>
            <span style="position:absolute;left:12px;top:-30px;background:#0f172a;border:1.5px solid #ffffff;color:#f8fafc;font-family:JetBrains Mono,monospace;font-size:10px;font-weight:600;padding:1.5px 6px;border-radius:5px;white-space:nowrap;box-shadow:0 4px 10px rgba(15,23,42,0.35);">
              Wave ${summary.waveFrontKm} km
            </span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(headPt, { icon: waveIcon, interactive: false, zIndexOffset: 750 }).addTo(group);
    }
  }, [dam, summary.peakDischargeCumecs, summary.riverLengthKm, summary.waveFrontKm, summary.waveTailKm]);

  // Render crisp alternating pill labels for downstream towns
  useEffect(() => {
    const group = townGroupRef.current;
    if (!group) return;
    group.clearLayers();

    summary.towns.forEach((town, idx) => {
      const isSelected = town.id === selectedTownId;
      const color = statusColor(town.status);
      const radius = isSelected ? 9 : town.status === 'peak' || town.status === 'flooding' ? 7.5 : 6.2;

      const circle = L.circleMarker(town.coords, {
        radius,
        color: '#ffffff',
        weight: isSelected ? 3 : 2.2,
        fillColor: color,
        fillOpacity: 1,
      });

      circle.bindTooltip(
        `<div style="min-width:170px;">
          <div style="display:flex;justify-content:space-between;gap:8px;font-weight:700;color:#0f172a;margin-bottom:2px;">
            <span>${town.name}</span>
            <span style="color:${color};text-transform:uppercase;font-size:9.5px;">${town.status}</span>
          </div>
          <div style="font-size:10px;color:#64748b;margin-bottom:5px;">${town.district} • ${town.distanceKm} km d/s</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;font-family:JetBrains Mono,monospace;font-size:10px;">
            <span style="color:#64748b;">Arrival:</span><span style="color:#0f172a;font-weight:600;text-align:right;">${formatMinutes(town.arrivalTimeMin)}</span>
            <span style="color:#64748b;">Current:</span><span style="color:#0369a1;font-weight:600;text-align:right;">${town.currentDepthM.toFixed(1)} m</span>
            <span style="color:#64748b;">Peak:</span><span style="color:#b45309;font-weight:600;text-align:right;">${town.peakDepthM.toFixed(1)} m</span>
            <span style="color:#64748b;">Velocity:</span><span style="color:#334155;font-weight:600;text-align:right;">${town.peakVelocityMs} m/s</span>
          </div>
        </div>`,
        { className: 'rakshak-tooltip', direction: 'top', offset: [0, -8] }
      );

      circle.on('click', () => onSelectTown(town.id));
      circle.addTo(group);

      const placeAbove = idx % 2 === 0;
      const isVeryCloseToDam = town.distanceKm < 12;
      const offsetTransform = isVeryCloseToDam
        ? 'translate(-100%, 14px)'
        : placeAbove
          ? 'translate(-50%, -28px)'
          : 'translate(-50%, 12px)';
      const label = L.divIcon({
        className: 'town-label-icon',
        html: `<div style="transform:${offsetTransform};white-space:nowrap;font-size:10px;font-weight:${
          isSelected ? '700' : '600'
        };color:#0f172a;background:rgba(255,255,255,0.92);border:1.2px solid ${
          isSelected ? '#0369a1' : '#94a3b8'
        };border-radius:4px;padding:1px 5px;pointer-events:none;box-shadow:0 2px 6px rgba(15,23,42,0.18);">${
          town.name
        }</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(town.coords, { icon: label, interactive: false, zIndexOffset: 500 }).addTo(group);
    });
  }, [summary.towns, selectedTownId, onSelectTown]);

  const townTicks = useMemo(
    () =>
      summary.towns.map((t) => ({
        id: t.id,
        name: t.name,
        pct: Math.min(100, (t.arrivalTimeMin / summary.maxDurationMin) * 100),
        arrived: simTimeMin >= t.arrivalTimeMin,
      })),
    [summary.towns, summary.maxDurationMin, simTimeMin]
  );

  const progressPct = Math.min(100, (simTimeMin / summary.maxDurationMin) * 100);

  return (
    <div className="relative flex h-full min-h-[460px] flex-1 flex-col overflow-hidden bg-[#edf1ea]">
      {/* Map canvas */}
      <div className="relative flex-1 topo-fallback-bg">
        <div ref={containerRef} className="h-full w-full" />

        {/* Subtle GEE scanline shimmer */}
        {geeEnabled && (
          <div className="pointer-events-none absolute inset-0 z-[350] overflow-hidden opacity-25">
            <div className="gee-scanline h-full w-1/4 bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />
          </div>
        )}

        {/* Top-center disclaimer watermark */}
        <div className="pointer-events-none absolute left-1/2 top-3 z-[400] hidden -translate-x-1/2 md:block">
          <DisclaimerBanner variant="map-watermark" />
        </div>

        {/* Top-right Map Style & SPH Zone Controls */}
        <div className="absolute right-3 top-3 z-[400] flex flex-col items-end gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-300 bg-white/95 p-0.5 shadow-md backdrop-blur-sm">
            {(Object.keys(BASEMAP_CONFIG) as BasemapStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setBasemap(style)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition ${
                  basemap === style
                    ? 'bg-sky-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {style === 'topo' && <MapIcon className="h-3 w-3" />}
                {style === 'street' && <Route className="h-3 w-3" />}
                {style === 'satellite' && <Satellite className="h-3 w-3" />}
                <span>{BASEMAP_CONFIG[style].label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSphZone((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold shadow-sm backdrop-blur-sm transition ${
              showSphZone
                ? 'border-violet-300 bg-violet-50/95 text-violet-900'
                : 'border-slate-300 bg-white/90 text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="h-2 w-2 rounded-full border border-violet-600 bg-violet-400/50" />
            <span>SPH Zone Ring</span>
          </button>

          {/* GEE Feed HUD */}
          {geeEnabled && (
            <div className="w-56 rounded-xl border border-emerald-300 bg-white/95 p-2.5 shadow-lg backdrop-blur-sm">
              <div className="mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Earth Engine Feed
                </span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-800">
                  {geeMode.toUpperCase()}
                </span>
              </div>
              <div className="font-mono text-[10px] font-medium text-slate-700">
                {dam.gee.sensor}
              </div>
              <div className="mt-1 flex justify-between font-mono text-[9.5px] text-slate-500">
                <span>{dam.gee.acquisitionUtc}</span>
                <span className="font-semibold text-emerald-700">
                  +{dam.gee.detectedAnomalyKm2} km²
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full ring-1 ring-slate-200">
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      geeMode === 'sar'
                        ? 'linear-gradient(to right, #0f766e, #14b8a6, #ccfbf1)'
                        : geeMode === 'ndwi'
                          ? 'linear-gradient(to right, #1d4ed8, #0284c7, #67e8f9)'
                          : 'linear-gradient(to right, #047857, #10b981, #eab308)',
                  }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[9px] text-slate-500">
                <span>{geeMode === 'sar' ? '-22 dB (wet)' : 'Low index'}</span>
                <span>Mock layer</span>
                <span>{geeMode === 'sar' ? '-12 dB' : 'High'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-left Cartographic Water Depth Legend */}
        <div className="absolute bottom-3 left-3 z-[400] hidden rounded-xl border border-slate-300 bg-white/95 px-3 py-2 shadow-md backdrop-blur-sm sm:block">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            Simulated Depth (m)
          </div>
          <div className="flex items-center gap-2.5 text-[10px] font-medium text-slate-700">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-sky-600 bg-sky-400" /> 0.3–1.5
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-sky-900 bg-sky-600" /> 1.5–4.0
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-orange-800 bg-orange-500" /> 4.0–8.0
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-red-900 bg-red-600" /> &gt; 8.0
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Timeline Playback Bar */}
      <div className="border-t border-slate-200 bg-white px-3 py-2.5 sm:px-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onResetTime}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100"
              title="Jump to t = 0"
              aria-label="Reset timeline"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                isPlaying
                  ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'bg-sky-700 text-white hover:bg-sky-800'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSeek(Math.min(summary.maxDurationMin, simTimeMin + 30))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100"
              title="Step forward 30 minutes"
              aria-label="Step forward 30 minutes"
            >
              <FastForward className="h-3.5 w-3.5" />
            </button>

            <div className="ml-1 flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 font-mono text-[10px]">
              {[0.5, 1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSpeedChange(spd)}
                  className={`rounded px-1.5 py-0.5 font-semibold transition ${
                    speedMultiplier === spd
                      ? 'bg-white text-sky-800 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex-1 pt-2 pb-1">
            <input
              type="range"
              min={0}
              max={summary.maxDurationMin}
              step={1}
              value={simTimeMin}
              onChange={(e) => onSeek(Number(e.target.value))}
              style={{
                background: `linear-gradient(to right, #0369a1 0%, #0ea5e9 ${progressPct}%, #cbd5e1 ${progressPct}%, #cbd5e1 100%)`,
              }}
              className="rakshak-slider relative z-10 w-full"
              aria-label="Simulation time scrubber"
            />
            <div className="pointer-events-none relative mt-0.5 h-3 w-full">
              {townTicks.map((tick) => (
                <span
                  key={tick.id}
                  title={`${tick.name} arrival`}
                  style={{ left: `${tick.pct}%` }}
                  className={`absolute top-0 h-2 w-0.5 -translate-x-1/2 rounded-full transition-colors ${
                    tick.arrived ? 'bg-red-600' : 'bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 font-mono text-xs md:justify-end">
            <div className="text-right">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-500">
                Elapsed Time
              </div>
              <div className="font-bold text-sky-800">
                T+ {formatMinutes(simTimeMin)}
                <span className="font-normal text-slate-400">
                  {' '}
                  / {formatMinutes(summary.maxDurationMin)}
                </span>
              </div>
            </div>
            <div className="hidden h-7 w-px bg-slate-200 sm:block" />
            <div className="text-right">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-500">
                Inundated
              </div>
              <div className="font-bold text-amber-700">
                {summary.currentInundatedAreaKm2} km²
              </div>
            </div>
            <button
              type="button"
              onClick={onResetTime}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-600 hover:text-slate-900 sm:hidden"
              aria-label="Reset time"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
