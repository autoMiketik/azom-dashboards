# Session time and lap field

## Goal

Use the existing top-bar field on Race, Settings, and Qualy to alternate between the session
countdown and lap progress. Keep the field style and position identical on all three dashboards.
Use one five-second phase based on wall-clock time so dashboard switching does not restart the
cycle. When only one view is valid, keep it visible. Use a placeholder only when neither view is
valid.

## Lap values

- The numerator is the player's completed laps, including a valid zero.
- For a confirmed lap-limited race, show completed laps / scheduled total laps.
- For a timed race, project the **overall race leader's** laps at timer expiry. Find overall P1, then
  use that same car's completed laps, current lap fraction, and representative lap time. Never use
  the player's class leader. Calculate `leader completed + lap fraction + remaining seconds / lap
  time`. Use recent valid laps for pace, keyed by car and session; ignore out and pit laps when the
  available data allows it. Show time only when a reliable global-leader estimate is unavailable.
- Format a fractional estimate to at most one decimal, with no trailing `.0`; examples are
  `2/16 laps` and `2/17.5 laps`.
- Test a multiclass sample where the overall leader differs from the player's class leader, a lead
  change, valid zero, missing/out-of-range leader telemetry, invalid lap times, and timer expiry.

## Data and safety

Use the shared SimHub `CompletedLaps` and `SessionTimeLeft` where their session semantics support
the view. For iRacing, the profile treats a positive integer `SessionLapsTotal` as the candidate
fixed-race total. It does not infer a lap-limited race from `GameData.TotalLaps`, which may also be
populated in timed sessions. The raw path is unverified in SimHub; other simulators need a
confirmed fixed-race signal before showing a scheduled total. The iRacing catalog lists
`CarIdxPosition`, `CarIdxLapCompleted`,
`CarIdxLapDistPct`, `CarIdxLastLapTime`, and `CarIdxOnPitRoad`, but it does not contain confirmed
SimHub property paths for these per-car fields. Read
`leader-telemetry-research.md`. Do not present guessed paths as verified: keep any candidate paths
isolated and clearly marked unverified, guard invalid/missing values, and fall back to time-only.
The profile reads those raw candidate paths through `$prop`; `.mzdash` layouts read only AZOM
channels. The current profile retains up to three valid last-lap samples for the selected leader,
keyed by game, player car, track, session, and car index. Since a representative-lap signal is not
confirmed, this rolling last-lap history is a best-effort fallback. The raw pit-road candidate is
used to skip samples only when available; no confirmed signal yet identifies an out lap separately.
Record the exact live paths, values, units, invalid values, simulator/car/session, and software
versions in `telemetry/iracing.csv` and `docs/verification.md` only after a Windows SimHub check.

The existing `SessionTypeName` mapping carries the setting-change notice. Preserve that notice and
the five-second expiry if reusing this channel to transport the new text field. Keep the `CarModel`
Settings frame mapping, profile import without global JS extensions, and existing display format for
the countdown intact. Rebuild the profile, editable/export dashboards, and ZIP together.

## Scope and checks

Keep handwritten source and test changes to 400 lines or fewer; report generated layout and ZIP
changes separately. Match ES5.1 formula constraints. Add simulated tests for formatting, common phase,
fallbacks, global-vs-class leader selection, lead changes, and invalid samples. Run:

```sh
node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs
node tools/update_settings_bindings.cjs --check
python3 -B tests/test_package_dashboards.py
python3 -B tools/package_dashboards.py
python3 -B tools/package_dashboards.py --check
git diff --check
```

These checks do not confirm Windows SimHub property paths or physical wheel behavior. Record those
as open user-test items; do not claim timed-race estimate acceptance until the raw fields are live
verified.
