# Madrid Unlocked conventions

- Build a client-only React + TypeScript + Vite application. No authentication, backend, tracking, paid services or API keys.
- MapLibre GL JS and OpenFreeMap render the primary geographical interface. Use d3-delaunay in EPSG:25830 for offline territory generation; Turf for geospatial operations; Lucide for icons.
- Use official CRTM topology and Madrid municipal boundaries. Never fabricate coordinates, routes, counts or administrative names. Commit normalized data and source provenance; runtime must not query CRTM.
- Group station records by CODIGOCTMESTACIONREDMETRO, not names or general interchange IDs. Preserve source IDs and all official name aliases. Use declared feature geometry, not legacy X/Y attributes.
- Territories are projected Voronoi cells clipped to an approximately 800 m radius, converted to WGS84. They are game territories, not walking catchments or official neighborhoods. Outside areas remain neutral.
- LOCKED, PASSED, UNLOCKED are reversible. Only UNLOCKED reveals territory. Interchanges count once globally and on every associated line. Derive statistics from the dataset.
- Keep one MapLibre instance per mounted map; use feature state for progress changes. Keep street labels visible.
- Spanish default, complete English localization, light/dark CSS variable themes, responsive panels, keyboard access, visible focus, reduced-motion support.
- Validate versioned localStorage and JSON imports before replacing progress. Handle storage and network failures visibly without losing recoverable progress. Reset requires confirmation.
- Display linked “Powered by CRTM”, source snapshot date, transformed-data disclosure, municipal and basemap attribution, and independent-project disclaimer. Source data licenses are separate from MIT application code.
- Small, testable phases: run tests, lint, typecheck and production build after each major phase. Test actual geospatial invariants and domain behavior. Keep IMPLEMENTATION_PLAN.md accurate.
- GitHub Pages builds must support repository subpaths. Do not push or publish without explicit user approval.
- Defer achievements, journeys, timelines, images, Cercanías, Metro Ligero and POIs until core MVP is complete.

## Working in this repository

- Use HANDOVER.md for the reviewed baseline and outstanding checks. Update it when verification results or material limitations change.
- Use `npm ci` with the committed lockfile and `npm run check` for the test, lint, typecheck and production build sequence.
- Use `npm run data:prepare` to regenerate assets from the committed snapshot. Use `npm run data:fetch` only for an intentional source refresh, then review the raw data, generated output and provenance together.

- Before reaching a session or context limit, update HANDOVER.md with completed work, verification results, and the next unfinished step.
