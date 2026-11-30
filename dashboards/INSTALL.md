# Installation guide

This package contains three MOZA Dash Studio `.mzdash` layouts, a telemetry binding map, the SimHub formula for setting-change notices, and a design preview. It uses SimHub with the AZOM plugin. You do not need Python, SimHub Property Server, or a separate helper program to use it.

## Upload the dashboards

1. Extract this ZIP.
2. In SimHub, open AZOM, select the connected MOZA wheel under Devices, and open Files.
3. Upload and enable `01-race.mzdash`, `02-settings.mzdash`, and `03-qualy.mzdash`.
4. Open the layouts in MOZA Dashboard Studio to inspect or edit them. `dashboard-preview.png` shows the design overview; use Studio's device preview to inspect the wheel rendering.
5. In AZOM's Dashboard & Channels view, map `v1/gameData/FuelLaps` to `DataCorePlugin.Computed.Fuel_RemainingLaps` on Race and Qualy. Set `v1/gameData/CarSettings_RPMShiftLight2` on both using the formula in `bindings.csv`.
6. On Race, map `v1/gameData/FuelConsumeLap` to `DataCorePlugin.Computed.Fuel_LitersPerLap`. On Qualy, map `v1/gameData/EstimatedLapTime` to `PersistantTrackerPlugin.EstimatedLapTime_SessionBestBasedSimhub`. AZOM converts a SimHub time span to seconds when reading a property mapping. The estimate displays a placeholder until SimHub has a positive estimate. [AZOM value conversion](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/Frames/PropertyCoercion.cs#L28-L50)

## Set up the live relative gaps

Race and Qualy use SimHub's nearest on-track opponents for **Ahead** and **Behind**. With **Race** active, find each channel below and open **ƒx / Compound value**. Enable **Use JavaScript**, paste its formula into the main field, and click **OK**. Repeat on **Qualy**.

**Time Gap to Car Ahead** (`v1/gameData/TimeGapCarAhead`)

```javascript
var gap = $prop("PersistantTrackerPlugin.DriverAhead_00_Gap"); return $prop("PersistantTrackerPlugin.DriverAhead_00_Name") && gap != null && gap !== "" && isFinite(Number(gap)) ? 1 + Math.abs(Number(gap)) : 0;
```

**Time Gap to Car Behind** (`v1/gameData/TimeGapCarBehind`)

```javascript
var gap = $prop("PersistantTrackerPlugin.DriverBehind_00_Gap"); return $prop("PersistantTrackerPlugin.DriverBehind_00_Name") && gap != null && gap !== "" && isFinite(Number(gap)) ? 1 + Math.abs(Number(gap)) : 0;
```

The formulas send zero when the opponent or gap is unavailable. Valid values include a one-second offset that the dash removes, so it can distinguish an unavailable reading from a real `0.0 s` gap. The numbers refresh with telemetry. Compare them with iRacing's **Relative** display between timing lines in a session with other cars. [SimHub gap calculation](https://github.com/SHWotever/SimHub/issues/1152)

## Set up setting-change notices

When one of the six supported settings changes, a full-screen view shows the setting name at the top and its value in large type at the center for five seconds. The background uses the same accent color as that setting's line on the Settings page, with dark text for contrast. The overlay then clears to reveal the active dashboard.

1. With **MOZA Race** active on the wheel, open its channel mappings in AZOM's Dashboard & Channels view.
2. Find `v1/gameData/SessionTypeName` and open **ƒx / Compound value**. Enable **Use JavaScript** and paste the final line of `setting-change-notice.js` starting at `return` into the main JavaScript field. Omit the `js:` prefix and leave **Run once** empty. AZOM adds the prefix when it saves the mapping.
3. Click **OK**, then repeat with **MOZA Settings** and **MOZA Qualy** active in turn. Switch the wheel back to **MOZA Race** and reopen its mapping to confirm the JavaScript is there.
4. In iRacing, enter the cockpit and let live telemetry settle. Change a setting that your car exposes, such as brake bias. The formula needs a baseline sample before it can detect the change.

AZOM 1.7.5 and 1.7.6 skip text channels when applying edits to the active dashboard, so reopening the editor immediately can show the default `[DataCorePlugin.GameData.SessionTypeName]` even after the mapping is saved. Switching away and back should reload the stored mapping. If it still shows the default, close SimHub fully, reopen it, and check the same dashboard and AZOM wheel profile again. [AZOM live update](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/ChannelMappingCoordinator.cs#L119-L143) · [AZOM dashboard switch](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/DashboardBindingCoordinator.cs#L871-L892)

To change the shared duration, edit `durationMs` in the formula and paste the updated formula into each dashboard's mapping.

The formula seeds its first telemetry sample as a baseline, ignores negative/unavailable values for discrete settings while preserving zero, normalizes brake bias for display, and replaces the view when another setting changes. Each new change restarts the five-second timer. It resets its baseline when the game, car, track, session, or restart state changes. If several settings change in one telemetry update, the last setting in the order listed in `bindings.csv` is shown.

AZOM 1.7.5 or newer is required for formula channel mappings. SimHub and AZOM evaluate the formula as part of their normal telemetry flow; no console or additional process needs to stay open.

See AZOM's [wheel files guide](https://giant.orth.cc/guides/wheel-files/) for `.mzdash` upload and Dashboard Studio editing. Exact signal availability, units, sign, and conversion depend on installed versions and the active car. Confirm them against live telemetry before relying on a value.

The layouts are first-pass designs based on a supplied 780 × 248 sample. Dashboard Studio import/rendering, live values, physical readability, and notice timing have not yet been confirmed on a target wheel.
