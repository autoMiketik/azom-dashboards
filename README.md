# MOZA CS Pro / KS Pro Dashboards

Download the [dashboard package](dashboards/MOZA-CS-KS-Pro-Dashboards.zip) for three MOZA Dash Studio layouts. **Race** shows lap times, fuel, and live gaps. **Qualy** prioritizes current lap time and the estimated finish time for that lap. **Settings** adapts to the controls with valid telemetry for the selected car, rotates overflow pages, and uses the matching configured accent for a five-second change notice. The display runs through SimHub and AZOM channel formulas.

## Files

- [Editable layouts](dashboards/editable/) and [upload-ready exports](dashboards/exports/)
- [Installation guide](dashboards/INSTALL.md)
- [Telemetry binding map](dashboards/bindings.csv)
- [SimHub setting-notice formula](dashboards/setting-change-notice.js)
- [Settings library and editable palette](dashboards/JavascriptExtensions/)
- [Design preview](docs/mockups/dashboard-preview.png)
- [Telemetry catalogs](telemetry/README.md), [verification notes](docs/verification.md), and [upstream references](docs/REFERENCES.md)

## Compatibility and verification

The layouts target MOZA CS Pro and KS Pro wheels through AZOM, with iRacing as the first telemetry environment. Use AZOM 1.7.6 or newer to import the packaged profile; its Settings and session/header formulas are self-contained and do not depend on the global JavaScript extensions selector. Follow the [installation guide](dashboards/INSTALL.md) to upload the layouts, import the profile, and verify saved mappings, live gaps, lap and fuel estimates. The standalone setting-change formula is a legacy manual option. Confirm saved string mappings by switching away from the dashboard and back; editor preview alone does not test live mappings.

Race and Qualy driving bindings remain unchanged; their shared top bar now alternates session time and lap progress like Settings. Timed-race lap estimates use candidate overall-leader telemetry and fall back to time when required data is unavailable. Offline simulation and package integrity checks are recorded in [verification notes](docs/verification.md). Live Windows SimHub/AZOM readings, multiclass leader comparisons, the reported Settings telemetry dropout, replay comparisons, and physical wheel readability remain post-delivery checks. Prototype control evidence and remaining unknowns are in [prototype-adjustments.csv](telemetry/prototype-adjustments.csv); record the wheel checklist and any dropout capture in the verification notes.
