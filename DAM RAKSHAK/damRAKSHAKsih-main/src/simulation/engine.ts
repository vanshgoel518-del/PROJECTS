import {
  DamSpec,
  HydrographPoint,
  LatLng,
  ScenarioParams,
  SeverityLevel,
  SimulationSummary,
  TownSimulationResult,
} from '../types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function getRiverTotalKm(dam: DamSpec): number {
  const lastTownDist = dam.towns[dam.towns.length - 1]?.distanceKm ?? 100;
  let geomKm = 0;
  for (let i = 1; i < dam.riverPath.length; i++) {
    geomKm += haversineKm(dam.riverPath[i - 1], dam.riverPath[i]);
  }
  return Math.max(lastTownDist, Math.round(geomKm * 1.15));
}

/**
 * Computes a polyline sub-segment corresponding to [startFraction, endFraction]
 * of the river corridor. Used for animating the flood wave spread on the map.
 */
export function sliceRiverPath(
  path: LatLng[],
  startFraction: number,
  endFraction: number
): LatLng[] {
  const s = clamp(startFraction, 0, 1);
  const e = clamp(endFraction, 0, 1);
  if (e <= s || path.length < 2) return [];

  const cum: number[] = [0];
  for (let i = 1; i < path.length; i++) {
    cum.push(cum[i - 1] + haversineKm(path[i - 1], path[i]));
  }
  const total = cum[cum.length - 1];
  if (total === 0) return [];

  const dStart = s * total;
  const dEnd = e * total;

  const interp = (dist: number): LatLng => {
    if (dist <= 0) return path[0];
    if (dist >= total) return path[path.length - 1];
    for (let i = 1; i < cum.length; i++) {
      if (cum[i] >= dist) {
        const seg = cum[i] - cum[i - 1] || 1;
        const t = (dist - cum[i - 1]) / seg;
        return [
          path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t,
          path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t,
        ];
      }
    }
    return path[path.length - 1];
  };

  const out: LatLng[] = [interp(dStart)];
  for (let i = 1; i < path.length - 1; i++) {
    if (cum[i] > dStart && cum[i] < dEnd) {
      out.push(path[i]);
    }
  }
  out.push(interp(dEnd));
  return out;
}

/**
 * Generates an approximate floodplain ribbon polygon around a river sub-path.
 * Half-width in km tapers smoothly at the head (wave front) and widens with depth.
 */
export function buildFloodPolygon(
  path: LatLng[],
  halfWidthKm: number,
  taperHead = true
): LatLng[] {
  if (path.length < 2) return [];
  const left: LatLng[] = [];
  const right: LatLng[] = [];

  for (let i = 0; i < path.length; i++) {
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const lat = path[i][0];
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;

    // Tangent in approximate local km coordinates
    const dx = (next[1] - prev[1]) * 111.32 * cosLat;
    const dy = (next[0] - prev[0]) * 110.57;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const u = i / (path.length - 1);
    let scale = 1;
    if (taperHead) {
      // Smoothly taper front edge and slightly flare downstream plains
      const headTaper = u > 0.8 ? 1 - 0.65 * Math.pow((u - 0.8) / 0.2, 1.4) : 1;
      const tailTaper = u < 0.08 ? 0.55 + 0.45 * (u / 0.08) : 1;
      const plainFlare = 0.72 + 0.55 * u;
      scale = headTaper * tailTaper * plainFlare;
    }

    // Add gentle natural sinuosity variation (deterministic)
    const wobble = 1 + 0.14 * Math.sin(i * 1.9 + lat * 12);
    const w = Math.max(0.25, halfWidthKm * scale * wobble);

    const dLat = (ny * w) / 110.57;
    const dLng = (nx * w) / (111.32 * cosLat);

    left.push([path[i][0] + dLat, path[i][1] + dLng]);
    right.push([path[i][0] - dLat, path[i][1] - dLng]);
  }

  return [...left, ...right.reverse()];
}

export function classifySeverity(depthM: number): SeverityLevel {
  if (depthM >= 6) return 'critical';
  if (depthM >= 3.2) return 'high';
  if (depthM >= 1.2) return 'moderate';
  return 'low';
}

export function formatMinutes(totalMin: number): string {
  const m = Math.max(0, Math.round(totalMin));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs === 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h 00m`;
  return `${hrs}h ${rem.toString().padStart(2, '0')}m`;
}

export function formatDischarge(cumecs: number): string {
  if (cumecs >= 1000) {
    return `${(cumecs / 1000).toFixed(1)}k m³/s`;
  }
  return `${Math.round(cumecs)} m³/s`;
}

/**
 * Deterministic mock surrogate calculation (Froehlich-inspired order of magnitude
 * blended with simplified attenuation curves). Explicitly NOT a live SPH or Delft3D run.
 */
export function runIllustrativeSimulation(
  dam: DamSpec,
  scenario: ScenarioParams,
  simTimeMin: number
): SimulationSummary {
  const levelFrac = clamp(scenario.reservoirLevelPct / 100, 0.45, 1.15);
  const waterLevelM = dam.mddlM + (dam.frlM - dam.mddlM) * levelFrac;
  const usableHead = Math.max(8, waterLevelM - (dam.frlM - dam.heightM * 0.68));
  const headM = clamp(usableHead, 15, dam.heightM * 0.96);

  const modeFactor = scenario.breachMode === 'overtopping' ? 1.14 : 0.92;
  const breachTimeFactor = Math.pow(60 / clamp(scenario.breachTimeMin, 15, 180), 0.34);

  // Illustrative peak discharge Q_p (m³/s) scaled realistically for large Indian reservoirs
  const rawQp =
    0.58 *
    modeFactor *
    scenario.breachWidthM *
    Math.pow(headM, 1.28) *
    breachTimeFactor *
    (0.75 + 0.35 * levelFrac);

  const peakDischargeCumecs = Math.round(clamp(rawQp, 4500, 185000));

  // Illustrative released volume (Million Cubic Metres)
  const storageFactor = Math.pow(levelFrac, 1.55);
  const releasedVolumeMcm = Math.round(
    clamp(dam.capacityBcm * 1000 * 0.34 * storageFactor * (scenario.breachWidthM / dam.defaultBreachWidthM) ** 0.38, 120, dam.capacityBcm * 920)
  );

  // Effective flood wave celerity (km/h)
  const celerityKmh = clamp(
    (11.5 + 10.5 * Math.pow(peakDischargeCumecs / 60000, 0.25)) * dam.baseSlope,
    10.5,
    38
  );

  const riverLengthKm = getRiverTotalKm(dam);
  const totalTravelMin = (riverLengthKm / celerityKmh) * 60;
  const maxDurationMin = Math.min(720, Math.max(360, Math.ceil((totalTravelMin + scenario.breachTimeMin + 140) / 30) * 30));

  const tNow = clamp(simTimeMin, 0, maxDurationMin);

  // Wave front & tail positions (in km downstream)
  const frontDelay = scenario.breachTimeMin * 0.18;
  const waveFrontKm = clamp(((Math.max(0, tNow - frontDelay) / 60) * celerityKmh), 0, riverLengthKm * 1.15);
  const waveTailKm = clamp(((Math.max(0, tNow - scenario.breachTimeMin * 2.1 - 120) / 60) * celerityKmh * 0.58), 0, riverLengthKm);

  // Build hydrograph curve across 36 evenly spaced points
  const stepCount = 36;
  const tPeakBreach = scenario.breachTimeMin * 0.92 + 8;
  const hydrograph: HydrographPoint[] = [];

  for (let i = 0; i <= stepCount; i++) {
    const t = (i / stepCount) * maxDurationMin;
    let qNorm: number;
    if (t <= 0) {
      qNorm = 0.04;
    } else if (t < tPeakBreach) {
      const r = t / tPeakBreach;
      qNorm = 0.04 + 0.96 * Math.pow(r, 1.85);
    } else {
      const decayConst = 65 + scenario.breachTimeMin * 1.45;
      qNorm = Math.max(0.05, Math.exp(-(t - tPeakBreach) / decayConst));
    }

    const dischargeKCumecs = Number(((peakDischargeCumecs * qNorm) / 1000).toFixed(2));

    // Near-field (SPH proxy), mid-reach (Delft3D proxy), far-reach (Delft3D proxy)
    const makeZoneDepth = (delayMin: number, atten: number, maxCap: number) => {
      const localT = t - delayMin;
      if (localT <= 0) return 0.3;
      const localPeak = scenario.breachTimeMin * 0.72 + 12;
      const shape =
        localT < localPeak
          ? Math.pow(localT / localPeak, 1.45)
          : Math.exp(-(localT - localPeak) / (95 + scenario.breachTimeMin * 1.65));
      return Number(Math.max(0.3, Math.min(maxCap, (headM * 0.14 + 2.8) * atten * shape)).toFixed(2));
    };

    const qFactor = Math.pow(peakDischargeCumecs / 55000, 0.32);
    hydrograph.push({
      timeMin: Math.round(t),
      timeLabel: formatMinutes(t),
      dischargeKCumecs,
      nearFieldDepthM: makeZoneDepth(0, 1.05 * qFactor, 24),
      midRiverDepthM: makeZoneDepth(totalTravelMin * 0.38, 0.68 * qFactor, 16),
      farReachDepthM: makeZoneDepth(totalTravelMin * 0.82, 0.42 * qFactor, 11),
    });
  }

  // Evaluate downstream towns
  const towns: TownSimulationResult[] = dam.towns.map((town) => {
    const localCelerity = celerityKmh * (0.94 + 0.1 / Math.max(0.55, town.valleyWidthFactor));
    const arrivalTimeMin = Math.round(frontDelay + (town.distanceKm / localCelerity) * 60);
    const riseMin = Math.round(scenario.breachTimeMin * 0.62 + 14 + town.distanceKm * 0.32);
    const peakTimeMin = arrivalTimeMin + riseMin;
    const recessionSpan = 105 + scenario.breachTimeMin * 1.55 + town.distanceKm * 0.9;

    // Distance attenuation & gorge constriction
    const distAtten = Math.exp(-town.distanceKm / (115 + levelFrac * 40));
    const rawPeakDepth =
      (2.4 + Math.pow(peakDischargeCumecs / 12000, 0.56) * 2.15) *
      distAtten *
      (1 / Math.pow(town.valleyWidthFactor, 0.58));

    const peakDepthM = Number(clamp(rawPeakDepth, 0.6, 19.5).toFixed(1));
    const peakVelocityMs = Number(
      clamp((localCelerity / 3.6) * 0.42 * (1 / Math.pow(town.valleyWidthFactor, 0.38)), 0.7, 9.2).toFixed(1)
    );

    let currentDepthM = 0;
    let status: TownSimulationResult['status'] = 'safe';

    if (tNow < arrivalTimeMin - 30) {
      status = 'safe';
      currentDepthM = 0;
    } else if (tNow < arrivalTimeMin) {
      status = 'approaching';
      currentDepthM = 0;
    } else if (tNow < peakTimeMin - 8) {
      status = 'flooding';
      const u = (tNow - arrivalTimeMin) / Math.max(1, riseMin);
      currentDepthM = peakDepthM * Math.pow(u, 1.35);
    } else if (tNow <= peakTimeMin + 28) {
      status = 'peak';
      const off = Math.abs(tNow - peakTimeMin) / 40;
      currentDepthM = peakDepthM * (1 - 0.08 * off);
    } else {
      status = 'receding';
      const dec = (tNow - (peakTimeMin + 28)) / recessionSpan;
      currentDepthM = Math.max(0.25, peakDepthM * Math.exp(-dec * 1.15));
    }

    currentDepthM = Number(currentDepthM.toFixed(1));
    const severity = classifySeverity(peakDepthM);

    const spreadKm = Number(
      clamp(1.2 * town.valleyWidthFactor * (0.6 + peakDepthM / 7.5), 0.7, 9.5).toFixed(1)
    );

    const depthFactor = clamp(peakDepthM / 6.5, 0.14, 1);
    const exposedPopulation = Math.round(
      (town.population * (0.16 + 0.56 * depthFactor) * (town.valleyWidthFactor / 1.3)) / 100
    ) * 100;
    const inundatedAgKm2 = Number((town.agLandKm2 * (0.28 + 0.68 * depthFactor)).toFixed(1));
    const submergedRoadKm = Number((town.roadKm * (0.22 + 0.66 * depthFactor)).toFixed(1));

    return {
      ...town,
      arrivalTimeMin,
      peakTimeMin,
      peakDepthM,
      peakVelocityMs,
      currentDepthM,
      spreadKm,
      status,
      severity,
      exposedPopulation: Math.min(town.population, exposedPopulation),
      inundatedAgKm2,
      submergedRoadKm,
    };
  });

  const maxInundatedAreaKm2 = Number(
    (
      riverLengthKm *
      2.35 *
      (0.65 + 0.55 * clamp(peakDischargeCumecs / 80000, 0.25, 1.5)) *
      (dam.towns.reduce((s, t) => s + t.valleyWidthFactor, 0) / dam.towns.length)
    ).toFixed(1)
  );

  const progress = clamp(waveFrontKm / riverLengthKm, 0, 1);
  const currentInundatedAreaKm2 = Number((maxInundatedAreaKm2 * Math.pow(progress, 1.05)).toFixed(1));

  const totalExposedPopulation = towns.reduce((sum, t) => sum + t.exposedPopulation, 0);
  const totalAgKm2 = Number(towns.reduce((sum, t) => sum + t.inundatedAgKm2, 0).toFixed(1));
  const totalRoadKm = Number(towns.reduce((sum, t) => sum + t.submergedRoadKm, 0).toFixed(1));
  const peakDepthOverallM = Number(Math.max(...towns.map((t) => t.peakDepthM), 0).toFixed(1));
  const earliestArrivalMin = Math.min(...towns.map((t) => t.arrivalTimeMin));

  return {
    damId: dam.id,
    waterLevelM: Number(waterLevelM.toFixed(1)),
    headM: Number(headM.toFixed(1)),
    releasedVolumeMcm,
    peakDischargeCumecs,
    maxDurationMin,
    maxInundatedAreaKm2,
    currentInundatedAreaKm2,
    totalExposedPopulation,
    totalAgKm2,
    totalRoadKm,
    peakDepthOverallM,
    earliestArrivalMin,
    severity: classifySeverity(peakDepthOverallM),
    waveFrontKm: Number(waveFrontKm.toFixed(1)),
    waveTailKm: Number(waveTailKm.toFixed(1)),
    riverLengthKm,
    hydrograph,
    towns,
  };
}
