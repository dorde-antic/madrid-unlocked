# Implementation plan

## 1. Data and foundation
Inspect source schemas, CRS, licensing, grouping and administrative boundaries. Scaffold strict TypeScript/Vite, checks and reproducible offline preprocessing with optional explicit source refresh.
Acceptance: local normalized stations, real track geometries and one valid nonoverlapping radius-limited territory per physical station; source IDs, aliases, metadata and retrieval dates preserved; dataset tests and all checks pass.

## 2. Map
Render muted OpenFreeMap, actual tracks, territories, markers, zoom-dependent labels, optional district boundaries and selected-station highlighting in a stable MapLibre instance.
Acceptance: pan/zoom, click markers/territories, center selected results; visible attribution; graceful loading/error handling; all checks pass.

## 3. Exploration
Add station details and three reversible states, local-only versioned persistence and first-discovery dates. Animate reveal while respecting reduced motion.
Acceptance: only unlocked stations reveal territory; map and statistics update immediately; refresh restores state; all checks pass.

## 4. Discovery and progress
Add accent-insensitive search, line/status/municipality filters, per-line and global station/area statistics, validated JSON import/export and confirmed reset.
Acceptance: interchange counts, import atomicity, unknown IDs, corrupt storage, search and state transitions covered by tests; all checks pass.

## 5. Polish
Complete Spanish/English UI, light/dark themes, compact desktop panel, mobile details sheet, keyboard and touch accessibility.
Acceptance: desktop/mobile browser checks, reduced motion, readable labels, useful error states; all automated checks pass.

## 6. Delivery
Document provenance, limitations, data refresh, commands and architecture; add GitHub Pages CI with subpath support.
Acceptance: clean install/check/build workflow, production subpath assets verified, no runtime CRTM requests, no fabricated production data, no push/deployment performed.

## Investigation notes
- Official catalog resolves to ArcGIS item 0a6c45e7bdd94679b67a2ae662c8838b, M4_Red FeatureServer.
- Service geometry CRS: EPSG:25830, metres. Station geometry differs from legacy X/Y attributes; geometry is authoritative for this pipeline.
- Initial snapshot: 293 station records, 560 track segments, source FECHAACTUAL 20260529; retrieved 2026-12-06. Counts of physical stations must be derived after grouping.
- CODIGOCTMESTACIONREDMETRO groups line-specific stations; CODIGOINTERCAMBIADOR can group unrelated stations (e.g. Callao/Santo Domingo), so is not a deduplication key.
- Madrid district and neighborhood downloads are TopoJSON; inspect their transform before conversion.
- CRTM license requires linked Powered by CRTM, disclosure of transformed data, preserved update metadata and no endorsement implication. Review freshness before deployment.

## District progress delivery

Implemented station-based completion for districts with assigned stations, district drill-down and combined status filtering. Covered interchange counting, unassigned stations, reversing progress and array-valued import fields with regression tests. Tests, lint, typecheck and production build pass. Browser acceptance of the new panel is pending.

## Neighborhood progress delivery

Implemented district-scoped neighborhood counts and filtering with the existing save format. Verified unlock, reload and undo for district totals and live neighborhood counts with the locked filter in the desktop browser. Both language labels, filter cleanup and the automated check suite passed. Mobile acceptance remains open.

## Localization and phone-sized browser check

Completed startup and map-control localization. Verified saved English after reload and the district-to-station flow, language switching and status reversal at 390 × 844. Automated checks passed.

## Station name accents

Restored Spanish accents in 56 station display names during offline preparation. Source aliases and station IDs are preserved. All 20 tests, lint, typecheck and production build passed.

Verified recovery from a simulated startup data failure through the retry button in both English and Spanish.

## GitHub Pages preparation

Deployment workflow and README setup instructions are implemented. The workflow
runs the complete check sequence with BASE_PATH=/madrid-unlocked/ and publishes
dist only after success. All 20 tests, lint, typecheck and the prefixed production
build passed locally; generated asset paths and bundled data were verified.
Live GitHub Actions deployment is pending Pages enablement and an approved push.

## Map recovery implementation

Implemented guarded initialization, retry, context loss/restoration handling and
transient loading-error recovery, with bilingual fallback guidance. All 22 tests,
lint, typecheck and production build pass. Browser fault-injection acceptance for
WebGL and tile failures remains open.

## Accessibility delivery

Keyboard search shortcut, panel/detail focus restoration, Escape handling,
progress labels, result announcements, contrast and larger touch targets delivered.
Desktop and 390 × 844 keyboard/focus flows and reset cancellation verified in the
browser. All 22 tests, lint, typecheck and production build pass. Dedicated screen
reader and physical-device checks remain outside this verification.
