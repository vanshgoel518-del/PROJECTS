export type LatLng = [number, number];

export type BreachMode = 'overtopping' | 'piping';

export type BasemapStyle = 'topo' | 'street' | 'satellite';

export type GeeFeedMode = 'sar' | 'ndwi' | 'anomaly';

export type SeverityLevel = 'low' | 'moderate' | 'high' | 'critical';

export interface DownstreamTown {
  id: string;
  name: string;
  district: string;
  coords: LatLng;
  distanceKm: number;
  population: number;
  elevationM: number;
  valleyWidthFactor: number; // narrows in gorges (higher depth), widens on plains (wider spread)
  criticalAssets: string[];
  agLandKm2: number;
  roadKm: number;
}

export interface GeeMetadata {
  collection: string;
  sceneId: string;
  orbit: string;
  sensor: string;
  acquisitionUtc: string;
  resolutionM: number;
  cloudPct: number;
  baselineWindow: string;
  polarization: string;
  thresholdDb: number;
  detectedAnomalyKm2: number;
  statusNote: string;
}

export interface DamSpec {
  id: string;
  name: string;
  shortName: string;
  river: string;
  state: string;
  basin: string;
  type: string;
  coords: LatLng;
  reservoirPolygon: LatLng[];
  riverPath: LatLng[]; // Ordered downstream from dam
  heightM: number;
  lengthM: number;
  capacityBcm: number;
  frlM: number; // Full Reservoir Level (m MSL)
  mddlM: number; // Minimum Drawdown Level (m MSL)
  defaultLevelPct: number;
  defaultBreachWidthM: number;
  defaultBreachTimeMin: number;
  maxBreachWidthM: number;
  baseSlope: number; // Hydraulic slope factor (affects celerity)
  mapZoom: number;
  mapCenter: LatLng;
  towns: DownstreamTown[];
  gee: GeeMetadata;
  notes: string;
}

export interface ScenarioParams {
  reservoirLevelPct: number; // 50 - 110% (above 100% represents extreme surcharge / overtopping)
  breachWidthM: number;      // 30 - maxBreachWidthM
  breachTimeMin: number;     // 15 - 180 min
  breachMode: BreachMode;
}

export interface HydrographPoint {
  timeMin: number;
  timeLabel: string;
  dischargeKCumecs: number; // thousand m³/s (i.e. 10^3 m³/s)
  nearFieldDepthM: number;  // SPH-zone proxy depth
  midRiverDepthM: number;   // Delft3D mid-reach proxy depth
  farReachDepthM: number;   // Delft3D far-reach proxy depth
}

export interface TownSimulationResult extends DownstreamTown {
  arrivalTimeMin: number;
  peakTimeMin: number;
  peakDepthM: number;
  peakVelocityMs: number;
  currentDepthM: number;
  spreadKm: number;
  status: 'safe' | 'approaching' | 'flooding' | 'peak' | 'receding';
  severity: SeverityLevel;
  exposedPopulation: number;
  inundatedAgKm2: number;
  submergedRoadKm: number;
}

export interface SimulationSummary {
  damId: string;
  waterLevelM: number;
  headM: number;
  releasedVolumeMcm: number;
  peakDischargeCumecs: number;
  maxDurationMin: number;
  maxInundatedAreaKm2: number;
  currentInundatedAreaKm2: number;
  totalExposedPopulation: number;
  totalAgKm2: number;
  totalRoadKm: number;
  peakDepthOverallM: number;
  earliestArrivalMin: number;
  severity: SeverityLevel;
  waveFrontKm: number;
  waveTailKm: number;
  riverLengthKm: number;
  hydrograph: HydrographPoint[];
  towns: TownSimulationResult[];
}
