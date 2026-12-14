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
3. In AZOM, open **Dashboard & Channels → Master Defaults → Manage**. Import `profiles/iRacing-MOZA-Channels.shmozachannels` and select **iRacing - MOZA Dashboard Channels**. This profile works with either supported wheel; its Settings and session formulas are included, so **Include global JS extensions** can stay off.
4. Select the dashboard you want to use in AZOM, then start iRacing.

The Master Defaults profile applies to other iRacing dashboards that use the same channels. Select your usual profile when you use those dashboards. For the complete instructions and manual fallbacks, see the [installation guide](dashboards/INSTALL.md).

## Profiles and custom JavaScript

The recommended setup above imports `profiles/iRacing-MOZA-Channels.shmozachannels` under **Master Defaults**. If you prefer a dashboard-specific wheel profile instead, import `profiles/iRacing-MOZA-Dashboards.shmozawheel` from the wheel's profile controls and select **iRacing - MOZA Dashboards** for each wheel.

You do **not** need to copy JavaScript files for the recommended profile: its Settings and session formulas are embedded, so leave **Include global JS extensions** off. Only for the optional manual helper-call formulas, copy `JavascriptExtensions/MozaDash.js` and `JavascriptExtensions/MozaDashConfig.js` from the extracted ZIP into SimHub's global `JavascriptExtensions` folder inside the SimHub installation, then restart SimHub. Enable **Include global JS extensions** when evaluating those helper-call formulas in AZOM. `MozaDashConfig.js` contains the editable palette and page settings; the imported profile embeds a snapshot, so rebuild and re-import the profile after changing those settings.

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
