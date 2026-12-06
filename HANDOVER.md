# Madrid Unlocked handover

Reviewed 6 December 2026 on a clean checkout of main at `a85b7ec`. The local origin/main reference pointed to the same commit. This review used the committed snapshot.

## Purpose and history

Madrid Unlocked is a personal Metro exploration map. Passing through a station records a visit. Entering or leaving at street level unlocks its game territory. The README describes both the current experience and longer-term ambitions.

| Commit | Contribution |
| --- | --- |
| 0387333 through 348ce44 | Initial repository, project description and logo |
| 3a8bf48 | Vite application foundation and project conventions |
| f648cbd | Official source snapshot and offline data preparation |
| a85b7ec | Map, exploration interface and local progress experience |

## What exists

| Area | State at the reviewed commit |
| --- | --- |
| Data | The fetch script retrieves official source data. The separate preparation script groups line-specific records, retains aliases and IDs, assigns administrative names by point-in-polygon and builds radius-limited Voronoi polygons in EPSG:25830. It writes four WGS84 runtime assets under public/data. |
| Map | MetroMap loads OpenFreeMap Positron and overlays tracks, stations, territories and optional district boundaries. Selection recenters the camera. Progress and selection use feature state. Runtime data loading uses local JSON and the basemap requires network access. |
| Interface | App.tsx owns selection, filters, progress, display preferences and file actions. The desktop explorer and mobile detail sheet support station selection. Spanish and English dictionaries, CSS themes, focus styling and reduced-motion handling are present. Browser acceptance is pending. |
| Progress | src/lib/progress.ts implements reversible states, first-unlock timestamps, search, global area coverage and per-line station counts. A return to PASSED or LOCKED clears the timestamp. A versioned save includes progress, language and theme. Import and reset require confirmation. |
| Delivery | Vite accepts BASE_PATH and runtime fetches use BASE_URL. No Pages workflow is tracked. README lacks setup, verification, data-refresh instructions and a clear separation of application and dataset licenses. IMPLEMENTATION_PLAN.md lists acceptance criteria without completion status. |

District and neighborhood names appear in station details. Aggregate progress by district or neighborhood remains a README roadmap item. Achievements, journey history, timelines, images, other transit networks and POIs remain deferred.

## Verification record

- Parsed the committed runtime JSON. The snapshot contains 293 raw station records, 291 retained source IDs, 240 physical stations, 240 territories, 13 lines, 560 track features and 21 districts. The two excluded records are documented in network metadata. The source update date is 29 May 2026 and the recorded retrieval date is 6 December 2026.
- Recomputed the SHA-256 hashes for stations, segments, districts and neighborhoods. All four matched network metadata. Confirmed unique station IDs and equality of station and territory ID sets.
- Ran dependency-free smoke checks against the actual TypeScript progress module with bundled Node 24.22.3. Unlocking SOL counted once globally and on each associated line. Save round-trip, accent-insensitive search and zero unlocked coverage after changing SOL to PASSED passed.
- A clean install was attempted. npm was unavailable on PATH, dependencies were absent and the npm registry failed DNS resolution. Vitest, ESLint, TypeScript, Vite production output and browser rendering remain unverified in this checkout. The existing suites cover geography, state transitions, interchange counts, filters and several invalid import cases.

## Findings and proposed order of work

1. **Establish the executable baseline.** With npm and package access, run `npm ci`, `npm run check`, then `BASE_PATH=/madrid-unlocked/ npm run build`. Serve that build under the matching prefix. Check the four JSON requests, map tiles, labels and attribution. Exercise one unlock, reload, export/import and reset cancellation on desktop and mobile.
2. **Tighten save validation.** Reproduced in parseSave: a JSON theme value of `["dark"]` passes validation and is returned as an array. Language and station status use the same string coercion. An array-valued language can reach the header’s toUpperCase call and interrupt rendering. Require primitive enum values and add regression cases covering rejection before replacement.
3. **Verify map failure recovery.** In MetroMap.tsx the constructor runs before the error listener is attached. A synchronous WebGL initialization exception bypasses the retry UI. After initial load every map error sets a persistent banner that only a new load clears. Exercise unavailable WebGL, initial style failure and a transient tile failure separately.
4. **Complete localization and accessibility checks.** App.tsx always renders initial loading and local-data failure text in Spanish, including for a returning English user. Check keyboard focus after closing station details, map-control localization, mobile overlays, contrast and reduced motion in a browser.
5. **Close delivery gaps.** Document local commands, the data transformation and license links, and record phase acceptance in IMPLEMENTATION_PLAN.md. Add Pages CI after the subpath smoke check. Keep publication subject to explicit approval.

## Follow-up after the baseline review

The installed dependencies now allow the full check command to run. The baseline and district implementation passed tests, lint, typecheck and production build. The follow-up suite contains 18 passing cases. District progress and drill-down now use the existing station assignments and save format. The validator rejects array-valued theme, language and status fields. Neighborhood summaries and browser acceptance of the district flow are still pending.

## Neighborhood progress and browser verification

The explorer now shows a bilingual neighborhood selector after district drill-down. Counts use all stations assigned to each neighborhood within the chosen district. Status and search filters narrow the map and results independently. Clearing or changing the district clears the neighborhood selection.

Verified in the localhost browser that unlocking SOL changed Centro from 0/17 to 1/17, survived reload, and returned to 0/17 after undo. In Centro with the Sol neighborhood and locked filter selected, unlocking SOL changed the neighborhood count from 0/3 to 1/3 and the results from three to two. Undo restored both counts. Checked English labels, cleared the district and restored Spanish. All 19 tests, lint, typecheck and production build passed. Mobile layout and map failure recovery remain open checks.

## Startup localization and mobile acceptance

Startup reads the saved v1 language before fetching station data. The loading screen, local-data error and retry action share that locale. Map canvas, zoom and attribution labels update when the user switches languages.

Verified at a 390 × 844 browser viewport that English persisted after reload. Selected Centro, filtered to Sol and undiscovered stations, opened SOL, unlocked it, switched back to Spanish and restored its original status. The header count and button labels updated. All 19 tests, lint, typecheck and production build passed. A browser check forced the first network.json request to return HTTP 503. With a saved English preference, Retry restored the English explorer. With a fresh save, Reintentar restored the Spanish explorer. Physical-device touch testing remains open.

## Station name accents

Restored Spanish accents in 56 station display names during offline preparation. Source aliases and station IDs are preserved. All 20 tests, lint, typecheck and production build passed.

## GitHub Pages preparation

Added `.github/workflows/deploy.yml` for pushes to main and manual runs. The build
job uses Node 22, npm ci and npm run check with BASE_PATH=/madrid-unlocked/; the
separate deployment job publishes the dist artifact through the github-pages
environment. README includes enabling Pages and local preview instructions.

Verified locally: all 20 tests, ESLint, TypeScript and the prefixed production build
pass. Checked generated HTML JS/CSS paths, the bundled /madrid-unlocked/data/
fetch prefix, and all four production JSON assets. GitHub-hosted execution and the
live URL remain unverified until the user enables Pages and approves pushing.
No push or deployment was performed. Mobile and map-failure checks remain open.

## Map failure recovery

Caught synchronous map-constructor failures so WebGL startup failures do not crash
the explorer. Added retry cleanup, a guard against stale callbacks, handling for
WebGL context loss/restoration, and automatic banner clearing after successful
source loading followed by idle. Layer-setup exceptions show the retry state.
Retry recreates only the map; parent-held selection, filters and progress survive.
Spanish/English error guidance explains that station search, state changes and
export remain available through the panel.

All 22 tests, lint, typecheck and production build pass. New recovery tests cover
idle without successful data and another failure interrupting recovery. Actual
browser fault injection for WebGL and remote tile outages remains to be verified;
the automated recovery tests do not exercise a real graphics context. No push.

## Accessibility polish

Added a first-tab search shortcut, focus placement when opening exploration and
progress, Escape handling, and focus restoration to station results (including
remounted mobile results) or search when a result has been filtered away. Map
selections return focus to the canvas. Progress bars have accessible labels,
results announce count changes, and section buttons expose their pressed state.
Controls and map attribution now have larger targets, secondary text has stronger
contrast in both themes, and bright line badges use black text. Added forced-color
borders and selected-control outlines.

Browser checks at desktop and 390 × 844: keyboard Enter opens station details;
Escape restores the station result, including after mobile panel unmount. Closing
and reopening exploration restores focus and places it in search. Reset opens on
Cancel; Escape dismisses it and restores Reset focus without changing progress.
No horizontal document overflow at the phone viewport. Checked visible control
sizes, corrected the attribution target, and restored the original theme/viewport.
Core secondary-text contrast calculations exceed 4.5:1. All 22 tests, lint,
typecheck and production build pass. Screen-reader and physical-device testing
remain recommended; this is not a full accessibility conformance certification.
