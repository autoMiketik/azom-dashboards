# Project goals

**Status:** Three dashboards and the adaptive Settings library are packaged. Offline simulation is covered; live wheel verification remains.

## Scope

Create readable MOZA CS Pro and KS Pro dashboards for SimHub through AZOM, using iRacing as the first verification environment. Keep ATSR-Hub EVO in scope for wheel lighting profiles.

The current package provides Race, Qualy, and adaptive Settings layouts, editable and upload-ready files, a shared SimHub library and user-editable palette, a telemetry binding map, an install guide, and a downloadable ZIP. Race and Qualy share a top bar with position, live gaps to the cars ahead and behind, and session time remaining; their layouts and driving mappings remain intact. Settings selects controls from available telemetry, rotates overflow pages, and uses the same configured accent color for its tile and five-second change overlay. See the [prototype evidence](telemetry/prototype-adjustments.csv) for candidate profiles and open validation gaps.

## Remaining verification

On Windows, install the extension and confirm its `MozaDash 1` smoke-test probe. Independently check saved AZOM mappings after switching away from and back to each dashboard. On the target wheel, confirm live property paths, values, units, configured tile and overlay colors, valid zero, single and repeated changes, timeout on the same dashboard, overflow wrap, later-page pinning, and baseline reset after a car switch. Compare values with the cockpit and check readability at normal driving distance. Record simulator, car, session, wheel, firmware, software versions, paths, values, and units in [verification notes](docs/verification.md). Record Windows installation, live SimHub readings, replay results, and physical wheel results separately.

See the [telemetry guide](telemetry/README.md) for property lookup and [reference index](docs/REFERENCES.md) for upstream documentation.
