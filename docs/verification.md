# Dashboard verification

## Adaptive Settings package · offline checks and post-delivery wheel test

- The package includes `dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel`, based on the supplied reference profile. It preloads the package mappings for all three dashboard names and leaves wheel hardware fields unset. The Settings frame and shared session/header notice formulas embed the helper code and palette, so they do not rely on the **Include global JS extensions** selector. The legacy notice-only formula remains available in `dashboards/setting-change-notice.js`.
- Offline checks are run with the manifest commands and recorded with the task handoff. These cover the JavaScript library and layout expressions with simulated telemetry, package ZIP integrity/member parity, and unchanged Race/Qualy source files. They do not establish behavior on a Windows SimHub/AZOM installation or a physical wheel.
- Post-delivery Windows check: import the packaged wheel profile separately on the CS Pro and KS Pro pages. Confirm it selects the intended MOZA Qualy dashboard for iRacing, leaves existing wheel hardware settings unchanged, and resolves the Race, Settings, and Qualy mapping keys. Switch away from each dashboard and back, then inspect the saved mappings independently of the editor preview. With **Include global JS extensions** off, verify the imported Settings frame and shared session/header formulas still evaluate. Profile import, formula execution, and key resolution have not been exercised in Windows AZOM yet. Copy the extension files only if testing the optional helper-call formulas manually.
- Post-delivery replay and live SimHub check: record simulator, prototype car and car ID, session, iRacing/SimHub/AZOM versions, exact source path, before/after readings, and units. Check each available signal against the cockpit. Keep replay and live telemetry observations in separate records.
- Live brake-bias validation: record the raw `BrakeBias` value and sign alongside `dcBrakeBias` (if available) and the cockpit display. Record any negative values separately; confirm their meaning before changing the current unavailable behavior.
- Post-delivery wheel check: record MOZA wheel model and firmware. On both CS Pro and KS Pro, compare static and palette-bound rectangles at the same size and color to isolate wheel rendering of the dynamic accent. Then change a palette key and confirm its accent on both the Settings tile and its overlay. Verify the top-bar time/lap alternation, fixed-lap denominator, and timed-race projection against overall P1 in a multiclass session where overall and class leaders differ. Check a lead change, missing leader fallback, valid zero, and dashboard switching without resetting the five-second phase. Lower `tilesPerPage` to exercise overflow if needed; watch pages wrap, then change a control on a later page and confirm Settings holds that page. Switch cars during normal driving and verify baseline reset without a false notice. Record readability at normal driving distance independently from replay and telemetry results.
- Prototype signal gaps remain: TC Gain/Slip source order, throttle shape, hybrid deployment mode and signed offset, brake migration and target, and the Valkyrie's exact filepath and F8 controls need live validation. See [prototype adjustment evidence](../telemetry/prototype-adjustments.csv).


## 2026-12-12 · Phase 1 reviewed Settings bindings

- Acceptance decision: implement from the source-reviewed mapping specification without a manual capture for every car. This is project-specific permission to deliver the offline package, not hardware or live-verification authorization.
- Existing baseline behavior retained: the six Settings source paths and existing shared/shorter profile orders remain unchanged. The Ligier JS P320 stays on its existing `BT` profile; its F8 traction-control value continues to use `DataCorePlugin.GameData.TCLevel`, with integer zero displayed as `OFF`. The review supports this existing mapping from the July 2023 and March 2025 Ligier manuals ([22], [23]); no new telemetry path is introduced.
- Alias selection: when `CarId` is empty, only the reviewed Phase 1 archive-label/filepath pairs and existing aliases may resolve the token identity. A nonempty unrecognized `CarId` still uses `BATMES`; unrelated/ambiguous names do not gain aliases. Identity aliases do not add setting sources.
- Exclusions: the remaining 36 identities keep their prior profile/fallback; no new ABS, brake-bias, TC gain/slip, engine-map, engine-braking, hybrid, migration, or other candidate field is assigned. Formula Vee and FIA F4 brake bias and W13 engine braking remain existing generic tiles, not new mappings. The W13's 12-position maximum is not a clamp.
- Offline regression covers all 37 reviewed roster rows, the existing shorter orders and six sources, token/model alias normalization, separate SF23 identities, shared Formula Vee filepath, valid zero, missing/fallback, baseline/retrigger/timeout, and notice reset. These are simulated Node inputs, not live observations.
- Evidence classes: **existing baseline** = current six SimHub paths, profile orders, Ligier `TCLevel`/`OFF`, and recovered Settings palette/Brake Bias precision; **source-backed mapping** = the same Ligier F8 traction-control binding only; **live verification** = none. No Windows SimHub, AZOM, replay, or wheel test was performed.
- The unmerged `t_dd704ce4` recovery was selectively carried into this worktree: Settings palette rendering, dark/readable value styling, two-decimal Brake Bias handling, generator/tests, and regenerated profile/package copies. Its earlier handoff is preserved on that card; this integration does not merge or push either branch.
- Bounded follow-up: on a Windows SimHub/AZOM setup, smoke-test the packaged formulas and profile selection on one prototype with the reviewed Ligier setting and one shared-profile car; then check both CS Pro and KS Pro imports, baseline/change/retrigger/five-second clear, valid zero, and fallback behavior. File issue-driven fixes only for reproduced failures and keep replay and hardware results separate; there is no requirement to manually verify all 37 cars.

## 2026-12-03 · Session/lap header and Settings dropout

- The profile sends the session header and setting notice in one `v1/gameData/SessionTypeName` value on Race, Settings, and Qualy. Layout expressions read AZOM channels only. In a timed race the formula selects `CarIdxPosition == 1` and uses that car's completed laps, lap fraction, and a short history of valid last-lap times; it does not select the player's class leader. The formula uses positive raw `SessionLapsTotal` as its fixed-lap total candidate; `GameData.TotalLaps` is not used because it may be populated in timed sessions. If usable overall-leader data is absent, the formula shows time only. The iRacing SDK catalog distinguishes race position from class position and lists the relevant fields, but exact SimHub paths, array behavior, and sentinels remain unverified. See [leader telemetry research](briefs/adaptive-settings/leader-telemetry-research.md).
- Offline formula, layout, and package checks are required before handoff. No Windows SimHub/AZOM replay or physical wheel check has been made for the new header. The reported Settings telemetry dropout has no confirmed local cause; use the [dropout capture checklist](briefs/adaptive-settings/dropout-diagnostic.md) during a live reproduction instead of masking it with stale values.

## 2026-12-03 · Settings card geometry and wheel accent diagnosis

- The original 44 × 3 accent was reported invisible on the wheel. Offline binding checks return the configured color for the palette-bound rectangle, but do not show whether wheel firmware renders its dynamic background. The rendering cause remains unverified.
- Outstanding Windows check: on both CS Pro and KS Pro, compare a static rectangle with a palette-bound rectangle using the same dimensions and color. No diagnostic swatches are included in the shipped Settings layout.
- Other Windows checks remain: import the packaged profile separately on both wheel pages and confirm saved mappings after switching away from and back to each dashboard; verify the self-contained Settings and notice formulas with **Include global JS extensions** off; compare live source values and units with the cockpit; then check the Settings accent and overlay, single and repeated changes, five-second expiry on the same dashboard, overflow paging, and readability. Keep replay observations separate from physical wheel results.

## 2026-12-01 · Global JavaScript extension selector

- The user reported that **Include global JS extensions** does not remain selected. The packaged profile now embeds the library and palette in each of its four Settings/notice formulas, so those mappings do not need global extension functions.
- Local checks: Node compiled all four formulas and simulated baseline seeding, a Brake Bias change and the Settings frame. `python3 -B tests/test_package_dashboards.py`, `node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs` (30 passed), `node tools/update_settings_bindings.cjs --check`, `python3 -B tools/package_dashboards.py --check`, and `git diff --check` passed.
- User report: the updated profile worked on the first try and resolved the selector issue. The wheel model, software versions, and exact dashboard checks were not recorded. Further live telemetry and hardware results remain unverified; record them separately when available.

## 2026-11-30 · Race readability and Qualy

- Revised Race enlarges the readouts, gives the best lap time a fixed green color, and replaces the delta label with a larger signed value. Qualy uses the same top bar and driving readouts, with current and estimated lap time on the left and fuel and estimated fuel laps on the right.
- Source check. The SimHub 9.13.8 reference assembly bundled with AZOM registers `PersistantTrackerPlugin.DriverAhead_00_Gap` and `DriverBehind_00_Gap` from the on-track opponent lists and reads each opponent's relative gap to the player. It also registers `EstimatedLapTime_SessionBestBasedSimhub`. AZOM provides both float gap channels and the estimated lap time channel. [SimHub reference version](https://github.com/giantorth/AZOM/blob/v1.7.6/libs/SimHub/VERSION) · [AZOM gap channels](https://github.com/giantorth/AZOM/blob/v1.7.6/Data/Telemetry.json#L9317-L9360)
- Local simulation. The two gap formulas and both layouts passed checks for changing values, unavailable opponents, and valid zero gaps. The signed delta returned green, red, and neutral for negative, positive, and zero values. The Qualy estimate and the setting-change overlay on all three layouts passed simulated input checks. Inspected the rendered design preview at the 780 × 248 layout size.
- Wheel report. The user reported that the Race and Qualy update in `c7ccda6` worked on their wheel. The wheel model, car, session, software and firmware versions, and individual telemetry readings are still unrecorded.
- Restart point for detailed verification. With traffic in iRacing, compare both gaps to Relative mid-lap and through start/finish. Check delta sign and color against the cockpit, verify the Qualy estimate after recording a reference lap, and record observed values and software and firmware versions. Check legibility and the overlay on the wheel.

## 2026-11-30 · Overlay background binding

- Wheel report. After the mapping was reloaded, a setting change partially obscured the neutral gear indicator, and the notice was unreadable.
- Layout correction. Race and Settings now bind the backdrop to `general.backgroundColor`, the target described by the Dashboard Studio metadata and used by the AZOM exporter. The dark overlay text depends on the accent backdrop for contrast. [Dashboard Studio metadata](https://github.com/giantorth/AZOM/blob/v1.7.6/docs/dashboard-studio.md#bindable-properties) · [AZOM exporter](https://github.com/giantorth/AZOM/blob/v1.7.6/UI/DjsonImport/BindingTranslator.cs#L490-L498)
- Local simulation. Node.js passed the SimHub formula output through both dashboards' binding expressions. All six settings returned the matching Settings-page color, heading, and value. Repeated changes replaced the notice, and expiry returned a transparent background and empty text.
- Restart point. Upload the updated Race layout over the existing Race layout in AZOM, confirm its `SessionTypeName` mapping, and change brake bias in a car that exposes it. Check for a full gold background, readable text, and the return to Race after five seconds. Repeat on Settings. The updated layout still needs wheel verification.

## 2026-11-30 · AZOM text-channel mapping reload

- Wheel report. Race and Settings uploaded and displayed. The overlay did not appear after a setting change, and reopening the formula editor showed the default `SessionTypeName` property. Wheel model, firmware, SimHub and AZOM versions, car, session, and telemetry values are unrecorded.
- Local formula check. Node.js compiled the JavaScript body and passed checks with simulated input for the initial baseline, an ABS change from zero, a subsequent brake-bias change, timer reset, and expiry. This was a simulation of formula inputs.
- AZOM source check. The 1.7.5 and 1.7.6 live edit handler skips text channels. Applying stored overrides includes them, and the dashboard switch path can rebind them. [Live edit](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/ChannelMappingCoordinator.cs#L119-L143) · [Stored overrides](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/Dashboard/DashboardProfileStore.cs#L896-L926) · [Switch](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/DashboardBindingCoordinator.cs#L871-L892)
- Restart point. Save the JavaScript body in each dashboard as described in the [installation guide](../dashboards/INSTALL.md). Switch away and back on the wheel, then check whether the same profile loads the formula. If it does, test a setting that changes in SimHub during live iRacing telemetry and record the wheel result.

## 2026-11-27 · Full-screen SimHub-native setting view

### Documentation check

- AZOM v1.7.5 documents formula expressions for wheel channel mappings and reuses SimHub's own formula engine. Its v1.7.5 source evaluates formulas for both numeric and string channels, which allows a string channel to carry the notice text: [AZOM formula mapping](https://github.com/giantorth/AZOM/blob/v1.7.5/docs/ncalc-channel-mapping.md) · [string resolver in v1.7.5](https://github.com/giantorth/AZOM/blob/v1.7.5/Telemetry/SimHubPropertyResolver.cs).
- SimHub's JavaScript formula engine supports state across formula evaluations through `root`: [SimHub JavaScript formula documentation](https://github.com/SHWotever/SimHub/wiki/Javascript-Formula-Engine).
- AZOM's wheel file guide says layouts are rendered by wheel firmware and AZOM streams mapped SimHub telemetry to them: [AZOM wheel files and dashboard upload](https://giant.orth.cc/guides/wheel-files/).
- The current design draws a full-screen, accent-colored overlay over the selected Race or Settings page using SimHub/AZOM formulas, then reveals the same page again when the timer expires.

### Included behavior

- Two dashboards: Race and Settings.
- Both use the `v1/gameData/SessionTypeName` string channel for the setting name, value, and matching accent color. Apply the same formula from `dashboards/setting-change-notice.js` to that channel on each dashboard in AZOM.
- The formula seeds an initial baseline, treats zero as a valid discrete setting, ignores unavailable negative values for discrete settings, normalizes brake bias, and shows the latest detected setting for five seconds. Game, car, track, session, and restart changes reset its baseline.
- No Python runtime, Property Server, console window, or separate helper process is required.

### Not verified

- The formula has not been run against a connected SimHub/AZOM installation or the target CS Pro/KS Pro wheel.
- Live iRacing property behavior, brake-bias sign/scale, string-channel mapping, same-frame multi-setting tie-break, five-second timing, dynamic accent-color background binding, text contrast, and wheel rendering need a live check.
- Dashboard Studio import/rendering, wheel-side readability, and ATSR-Hub EVO lighting continuity remain unverified.

### Restart point

On the target SimHub host, record SimHub and AZOM versions and confirm AZOM supports formula channel mappings. Upload the two package dashboards. Apply the same formula to `SessionTypeName` on Race and Settings, then verify baseline seeding, one change, repeated changes inside five seconds, expiry, and session/car reset. Check brake bias against the iRacing cockpit and separate replay observations from hardware observations. Record the car, wheel, firmware, plugin versions, and observed values.
