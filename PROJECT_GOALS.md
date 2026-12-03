# Project goals

**Status:** Three dashboards, the adaptive Settings library, and the shared session/lap header are packaged. Offline simulation is covered; live SimHub and wheel verification remain.

## Scope

Create readable MOZA CS Pro and KS Pro dashboards for SimHub through AZOM, using iRacing as the first verification environment. Keep ATSR-Hub EVO in scope for wheel lighting profiles.

The current package provides Race, Qualy, and adaptive Settings layouts, editable and upload-ready files, a shared SimHub library and user-editable palette, a telemetry binding map, an install guide, and a downloadable ZIP. Race and Qualy share a top bar with position, live gaps to the cars ahead and behind, and session time remaining; their layouts and driving mappings remain intact. Settings selects controls from available telemetry, rotates overflow pages, and uses the same configured accent color for its tile and five-second change overlay. See the [prototype evidence](telemetry/prototype-adjustments.csv) for candidate profiles and open validation gaps.

## Remaining verification

On Windows, import the profile and confirm saved AZOM mappings after switching away from and back to each dashboard. Verify its Settings frame and shared session/header formulas with **Include global JS extensions** off. Copy the extension files and run the `MozaDash 1` probe only when checking the optional manual helper-call path. On the target wheel, confirm live property paths, values, and units; verify configured tile and overlay colors; and test valid zero, single and repeated setting changes, timeout on the same dashboard, overflow wrap, later-page pinning, and baseline reset after a car switch. Confirm the top bar alternates time and lap progress on all three screens. In multiclass timed races, compare the estimate against overall P1 when that differs from the player's class leader; test lead changes and time-only fallback when leader telemetry is unavailable. Reproduce the reported Settings data dropout and follow the capture steps in [the diagnostic brief](docs/briefs/adaptive-settings/dropout-diagnostic.md). Compare values with the cockpit and check readability at normal driving distance. Record simulator, car, session, wheel, firmware, software versions, paths, values, and units in [verification notes](docs/verification.md). Record Windows profile import, live SimHub readings, replay results, and physical wheel results separately.

See the [telemetry guide](telemetry/README.md) for property lookup and [reference index](docs/REFERENCES.md) for upstream documentation.
