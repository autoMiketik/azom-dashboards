# Global leader lap telemetry research

## Findings

- `telemetry/iracing.csv` lists `CarIdxPosition`, `CarIdxLapCompleted`, `CarIdxLapDistPct`,
  `CarIdxLastLapTime`, `CarIdxOnPitRoad`, and `CarIdxTrackSurface`, but their SimHub property-path
  cells are blank. These are raw SDK candidates, not confirmed `$prop` names.
- The iRacing [live telemetry appendix](https://us.v-cdn.net/6034148/uploads/8DD84H30FIC8/telemetry-11-23-15.pdf)
  lists `CarIdxPosition` as cars' position in the race and separately lists
  `CarIdxClassPosition` as class position. The implementation selects `CarIdxPosition == 1`, so
  the candidate is overall P1 rather than the player's class leader. This SDK description does not
  verify that SimHub exposes/indexes the arrays at the candidate paths used by the profile.
- The iRacing catalog describes lap fraction as percent, last-lap time in seconds, and lap/position
  counts as unitless integers. It does not document invalid-value sentinels. Zero may be valid.
- The catalog also lists `SessionLapsTotal` as an integer field, suitable as a candidate scheduled
  total for lap-limited sessions. The candidate path through `DataCorePlugin.GameRawData.Telemetry`
  and its behavior in timed versus lap-limited sessions still need live SimHub verification.
- `telemetry/simhub.csv` documents `DataCorePlugin.GameData.Position` but does not establish whether
  it is overall or class position. Player-only SDK fields cannot identify the global leader's pace.
- SimHub's [JavaScript Formula Engine](https://github.com/SHWotever/SimHub/wiki/Javascript-Formula-Engine)
  documents `$prop(propertyname)` and standard JavaScript formulas. It does not establish the path,
  index base, or indexability of iRacing's raw per-car arrays through `$prop`.
- The feature design is valid if live SimHub confirms overall P1 and the same car index for lap
  count, fraction, and lap time. It must fall back to time-only when these values are unavailable.

## Verification gate

On Windows, use SimHub Available Properties during an iRacing multiclass race to record exact
property paths and sample values for overall and class leaders, including lap fraction, last-lap
time, pit-road state, and a lead change. Confirm array indexing, units, valid zero, invalid sentinels,
and whether an out-of-range leader remains visible. Record SimHub/iRacing versions and add the
verified paths and observations to `telemetry/iracing.csv` and `docs/verification.md` before relying
on them in the profile.

The iRacing field names and historical live/disk availability are listed in the repository catalog
and [2015 live-data appendix](https://us.v-cdn.net/6034148/uploads/8DD84H30FIC8/telemetry-11-23-15.pdf).
Neither source confirms current SimHub property paths or current runtime behavior.
