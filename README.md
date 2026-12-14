# MOZA CS Pro / KS Pro Dashboards

**[Download the dashboard package (ZIP)](dashboards/MOZA-CS-KS-Pro-Dashboards.zip?raw=1)**

Three MOZA Dash Studio layouts—Race, Settings, and Qualy—use SimHub telemetry through AZOM for iRacing. Race shows lap times, fuel, and gaps; Qualy focuses on current and estimated lap time; Settings adapts to available car controls and shows a five-second notice when a supported setting changes.

## Requirements

- A Windows PC running SimHub **9.12.0 or newer**. This is the SimHub minimum listed by [AZOM](https://github.com/giantorth/AZOM/blob/v1.7.6/README.md#install).
- [AZOM 1.7.6 or newer](https://github.com/giantorth/AZOM/releases/latest). The included iRacing Master Defaults profile needs 1.7.6; formula channel mappings alone need 1.7.5.
- iRacing for the included channel profile and telemetry mappings.
- A MOZA **CS Pro** or **KS Pro** wheel connected in AZOM.
- Fully close MOZA Pit House before AZOM connects. They share the wheel's serial port; minimizing Pit House is not enough ([AZOM README](https://github.com/giantorth/AZOM/blob/v1.7.7/README.md)).

## Quick install

1. Download and extract the ZIP.
2. In SimHub, open AZOM, select your connected MOZA wheel under **Devices**, and open **Files**. Upload and enable `01-race.mzdash`, `02-settings.mzdash`, and `03-qualy.mzdash`. Replace older Race and Qualy layouts so the shift cue uses the updated channel.
3. In AZOM, open **Dashboard & Channels → Master Defaults → Manage**. Import `profiles/iRacing-MOZA-Channels.shmozachannels` and select **iRacing - MOZA Dashboard Channels**. This is the only profile needed for the recommended setup.
4. In AZOM, turn on **Enable dashboard telemetry**, select an uploaded dashboard, and start iRacing.

The Master Defaults profile applies to other iRacing dashboards that use the same channels. Select your usual profile when you use those dashboards. For the complete instructions and manual fallbacks, see the [installation guide](dashboards/INSTALL.md).

## Profiles and custom JavaScript

**No separate JavaScript install is needed.** The profile includes the JavaScript that drives Settings and the change notice. Leave **Include global JS extensions** off.

- `profiles/iRacing-MOZA-Dashboards.shmozawheel` is an [alternative per-wheel profile](dashboards/INSTALL.md#optional-per-wheel-profile-instead-of-master-defaults), not a second import.
- `MozaDash.js` and `MozaDashConfig.js` only need to be copied into SimHub if you're using the [manual helper-call formulas](dashboards/INSTALL.md#manual-fallback-for-adaptive-settings).

## More information

- [Troubleshooting](dashboards/INSTALL.md#troubleshooting)
- [Telemetry map and lookup guide](telemetry/README.md) · [dashboard channel bindings](dashboards/bindings.csv)
- [Verification notes](docs/verification.md) — offline checks are recorded separately from Windows, replay, live telemetry, and physical-wheel checks; those checks remain outstanding.
- [Editable layouts](dashboards/editable/) · [upload-ready exports](dashboards/exports/)

## Real wheel screenshots

Physical-wheel photos are not available yet. Planned captures are the Race or Qualy dashboard during iRacing, the Settings page with visible labels and values, the five-second setting-change overlay, and the same dashboard after the overlay expires. These are placeholders for future real captures; the design preview below is not a wheel screenshot.

## Offline design preview

![Offline design preview of the MOZA dashboards](docs/mockups/dashboard-preview.png)

This is an offline design preview, not a screenshot or capture from a wheel. It does not verify saved AZOM mappings, live telemetry, or physical-wheel output.
