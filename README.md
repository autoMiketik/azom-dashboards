# MOZA CS Pro / KS Pro Dashboards

Download the [dashboard package](dashboards/MOZA-CS-KS-Pro-Dashboards.zip) for three MOZA Dash Studio layouts. **Race** shows lap times, fuel, and live gaps. **Qualy** prioritizes current lap time and the estimated finish time for that lap. **Settings** shows the current in-car adjustments. A setting change fills the display for five seconds with its name, value, and matching accent color. The display runs through SimHub and AZOM channel formulas.

## Files

- [Editable layouts](dashboards/editable/) and [upload-ready exports](dashboards/exports/)
- [Installation guide](dashboards/INSTALL.md)
- [Telemetry binding map](dashboards/bindings.csv)
- [SimHub setting-notice formula](dashboards/setting-change-notice.js)
- [Design preview](docs/mockups/dashboard-preview.png)
- [Telemetry catalogs](telemetry/README.md), [verification notes](docs/verification.md), and [upstream references](docs/REFERENCES.md)

## Compatibility and verification

The layouts target MOZA CS Pro and KS Pro wheels through AZOM, with iRacing as the first telemetry environment. Use AZOM 1.7.5 or newer for formula channel mappings. Follow the [installation guide](dashboards/INSTALL.md) to set up live gaps, lap and fuel estimates, and setting-change notices.

The revised Race and Qualy package has received a successful wheel report. Detailed telemetry readings and the tested wheel and software versions remain to be recorded. [Verification notes](docs/verification.md)
