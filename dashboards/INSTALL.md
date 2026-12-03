# Installation guide

This package contains three MOZA Dash Studio `.mzdash` layouts, an importable iRacing wheel profile with dashboard mappings, the adaptive Settings library and palette, a telemetry binding map, a legacy notice formula, and a design preview. It uses SimHub with the AZOM plugin; no separate runtime is required.

## Upload the dashboards

1. Extract this ZIP.
2. In SimHub, open AZOM, select the connected MOZA wheel under Devices, and open Files.
3. Upload and enable `01-race.mzdash`, `02-settings.mzdash`, and `03-qualy.mzdash`. Keep their titles as `MOZA Race`, `MOZA Settings`, and `MOZA Qualy`; the included mappings use those dashboard names.
4. With AZOM 1.7.6 or newer, import `profiles/iRacing-MOZA-Dashboards.shmozawheel` through the CS Pro wheel profile controls. Repeat on the KS Pro page because each wheel has its own profile store. Select `iRacing - MOZA Dashboards` for iRacing. It preloads the custom mappings for Race, Settings, and Qualy, including their shared session header and notice formula. It keeps the reference's MOZA Qualy dashboard selection and leaves wheel LED, input, brightness, standby, and rotation settings unset.
5. In AZOM's Dashboard & Channels view, check that mappings appear on all three dashboard names and that formulas are saved. The profile embeds the Settings, session header, and notice helpers, so these formulas do not require the **Include global JS extensions** option to remain selected. Copying the two `JavascriptExtensions` files into SimHub is only needed for the short helper-call formulas in the manual section. If you edit the library or palette and want the changes in the profile, rebuild the profile and package, then import the updated profile. This check does not verify live telemetry values or wheel output.
6. Open the layouts in MOZA Dashboard Studio to inspect or edit them. View `dashboard-preview.png` from the extracted package as a design reference; it is not a file to upload to AZOM or MOZA Dashboard Studio, and it does not test the saved AZOM mappings or live wheel output.

### Manual fallback for telemetry mappings

Use these mappings only if the imported profile does not populate a channel. In AZOM's Dashboard & Channels view, map `v1/gameData/FuelLaps` to `DataCorePlugin.Computed.Fuel_RemainingLaps` on Race and Qualy. Set `v1/gameData/CarSettings_RPMShiftLight2` on both using the formula in `bindings.csv`.

On Race, map `v1/gameData/FuelConsumeLap` to `DataCorePlugin.Computed.Fuel_LitersPerLap`. On Qualy, map `v1/gameData/EstimatedLapTime` to `PersistantTrackerPlugin.EstimatedLapTime_SessionBestBasedSimhub`. AZOM converts a SimHub time span to seconds when reading a property mapping. The estimate displays a placeholder until SimHub has a positive estimate. [AZOM value conversion](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/Frames/PropertyCoercion.cs#L28-L50)

## Manual fallback for adaptive Settings

The imported profile preloads self-contained Settings formulas. If those mappings are missing, re-import the profile. To enter the shorter helper-call formulas below by hand, first copy `JavascriptExtensions/MozaDash.js` and `JavascriptExtensions/MozaDashConfig.js` into SimHub's global `JavascriptExtensions` folder (typically `<SimHub install>\JavascriptExtensions`) and restart SimHub. Those helper-call formulas require **Include global JS extensions** when evaluated in the formula editor.

`MozaDashConfig.js` is the palette and page-configuration source. Edit `colors` using six-digit `#RRGGBB` values, `tilesPerPage` from 1 through 6, and `pageSeconds` as a positive whole number of seconds (default 8). Colors need 4.5:1 contrast against `#0D1117`. Missing or invalid color entries use each control's built-in accent; invalid tile limits use 6 and invalid rotation intervals use 8 seconds. The imported profile contains a snapshot of these settings; rebuild and re-import it to apply source edits. Restart SimHub after changing global extension files used by manual helper-call formulas.

In AZOM **Dashboard & Channels**, use **ƒx / Compound value**, enable **Use JavaScript**, and save these formulas:

**Settings** · `v1/gameData/CarModel`

```javascript
return MozaDash.settingsFrame(root, $prop);
```

**Settings** · `v1/gameData/SessionTypeName`

```javascript
return MozaDash.sessionHeader(root, $prop);
```

The first formula supplies the Settings tiles and page rotation. The second carries the alternating session field and setting-change notice in one AZOM string value. The included profile applies that mapping to Race and Qualy too. It does not change their driving bindings. The profile's inline formula is the normal setup path; `setting-change-notice.js` remains available for a legacy notice-only mapping. The package's `README.md` is this guide.

The imported formulas are generated from the library and palette files in this package. To apply source edits, run `python3 -B tools/package_dashboards.py` from the project checkout and import the rebuilt profile. The smoke test `return MozaDash.version();` applies only when using the global extension files and helper-call formulas.

AZOM 1.7.5 and 1.7.6 have a documented string-mapping behavior: live edits skip text channels, while switching away from a dashboard and back reloads its stored override. After saving each string formula, select another dashboard, select the target dashboard again, and reopen its channel to check the saved formula. This check is separate from checking what the formula editor preview displays. [AZOM live update](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/ChannelMappingCoordinator.cs#L119-L143) · [AZOM dashboard switch](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/DashboardBindingCoordinator.cs#L871-L892)

## Manual fallback for live relative gaps

The imported profile preloads these gap formulas on Race, Settings, and Qualy. Keep profile import as the normal setup path; use the manual steps only if a channel mapping is missing after import.

Race, Settings, and Qualy use SimHub's nearest on-track opponents for **Ahead** and **Behind**. With each dashboard active, find each channel below and open **ƒx / Compound value**. Enable **Use JavaScript**, paste its formula into the main field, and click **OK**. Repeat for all three dashboards.

**Time Gap to Car Ahead** (`v1/gameData/TimeGapCarAhead`)

```javascript
var gap = $prop("PersistantTrackerPlugin.DriverAhead_00_Gap"); return $prop("PersistantTrackerPlugin.DriverAhead_00_Name") && gap != null && gap !== "" && isFinite(Number(gap)) ? 1 + Math.abs(Number(gap)) : 0;
```

**Time Gap to Car Behind** (`v1/gameData/TimeGapCarBehind`)

```javascript
var gap = $prop("PersistantTrackerPlugin.DriverBehind_00_Gap"); return $prop("PersistantTrackerPlugin.DriverBehind_00_Name") && gap != null && gap !== "" && isFinite(Number(gap)) ? 1 + Math.abs(Number(gap)) : 0;
```

The formulas send zero when the opponent or gap is unavailable. Valid values include a one-second offset that the dash removes, so it can distinguish an unavailable reading from a real `0.0 s` gap. The numbers refresh with telemetry. Compare them with iRacing's **Relative** display between timing lines in a session with other cars. [SimHub gap calculation](https://github.com/SHWotever/SimHub/issues/1152)

## Setting-change overlay

The library formula detects supported setting changes using a baseline sample, preserves valid zero values, and shows the changed setting with its configured accent for five seconds. A second change restarts the timer. It resets its baseline when the game, car, track, session, or restart state changes. The Settings page holds the page containing the changed control during the notice and its following page interval. `setting-change-notice.js` is a standalone legacy formula for manual entry in AZOM; it is not a file to install in SimHub's global extensions folder.

To keep Race or Qualy's prior overlay, restore its `SessionTypeName` formula from the included `setting-change-notice.js`. The dashboard still reads the session clock from `SessionTimeLeft` when that legacy formula sends a notice without the combined session packet. AZOM 1.7.6 or newer is required for the included wheel profile; formula channel mappings require AZOM 1.7.5 or newer. SimHub evaluates formulas as part of its normal telemetry flow; no console or additional process needs to stay open.

See AZOM's [wheel files guide](https://giant.orth.cc/guides/wheel-files/) for `.mzdash` upload and Dashboard Studio editing. Exact signal availability, units, sign, and conversion depend on installed versions and the active car. Confirm them against live telemetry before relying on a value.

The prototype settings profiles are evidence-led candidates, not live-verified mappings. Prototype control types that remain unverified include TC Gain/Slip source ordering, throttle shape, hybrid deployment mode and signed offset, brake migration and target, and the Valkyrie's exact filepath and F8 controls. See the [prototype adjustment evidence](https://github.com/autoMiketik/azom-dashboards/blob/main/telemetry/prototype-adjustments.csv).

### Post-delivery wheel checklist

Use whichever supported prototype car you drive. Record simulator, car and identifier, session, SimHub/AZOM/iRacing versions, exact SimHub signal paths, observed values and units, wheel model, and firmware. Keep Windows installation and saved mapping checks, actual SimHub readings, replay results, and physical wheel results as separate entries. On both wheels, verify the session field alternates between time and lap progress. In a multiclass race, compare its timed estimate with the overall leader rather than the player's class leader; confirm the estimate falls back to time when leader data is unavailable. Also verify a fixed-lap total, a valid zero completed-lap count, and dashboard switching without resetting the five-second phase. Then check a palette edit on both its Settings tile and matching overlay, test one setting change and another within five seconds, and confirm expiry back to the same dashboard. If the car has more controls than the configured tile limit, lower `tilesPerPage`, watch the pages wrap, then change a control on a later page and confirm Settings holds that page. Switch cars during normal driving and confirm the baseline resets without a false notice. Compare live settings with the cockpit and check readability at normal driving distance.
