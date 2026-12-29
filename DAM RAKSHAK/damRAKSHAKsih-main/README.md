# Dam Rakshak

A frontend-only dam-break and flash-flood simulation dashboard prototype built for **Smart India Hackathon (SIH)** demonstrations.

> **Disclaimer:** **Illustrative simulation, not for emergency use.** All hydraulic calculations, inundation maps, arrival times, exposed population metrics, and satellite overlays are deterministic mock data for UI/architecture demonstration only. This prototype does **not** run SPH, Delft3D, or live Google Earth Engine API calls.

## Features

1. **Major Indian Dams Selector** — Bhakra Nangal (Sutlej), Ukai (Tapi), Tehri (Bhagirathi), Sardar Sarovar (Narmada), Hirakud (Mahanadi), and Nagarjuna Sagar (Krishna).
2. **Scenario Controls** — Interactive sliders for reservoir level (% FRL), breach width (m), breach formation time (min), failure mode (Overtopping / Piping), and one-click presets (Moderate / Severe / Extreme).
3. **Interactive Vector-Style Real Map** — Built with Leaflet over Esri World Topo (default), World Street, and World Imagery satellite basemaps, featuring animated flood-depth ribbons, pulsing SVG dam crest marker, leading wave front indicator, alternating town pill labels, and timeline scrubber.
4. **Impact & Telemetry Panels** — Flood arrival timeline, interactive depth/discharge hydrograph (`Recharts`), peak depth, exposed population, farmland, road network, and critical infrastructure breakdowns.
5. **Simulated Google Earth Engine NRT Feed** — Toggleable SAR (`VV/VH`), `NDWI`, and `Anomaly` mock overlay modes with opacity control and sample scene metadata.
6. **SPH + Delft3D Pipeline View** — Interactive architecture diagram showing how near-field SPH couples via `Q(t), h(t)` boundary handoff into downstream Delft3D-FM 2D routing, with a live mock coupling JSON schema.

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

## Production Build

```bash
npm run build
```

Configured with `base: './'` and `.github/workflows/deploy.yml` for automatic **GitHub Pages** deployment on push to `main`.
