# Settings telemetry dropout diagnosis

## Reported sequence

On Race, a setting change displays. After switching to Settings, its controls show unavailable and a
new change does not show a notice. Other dashboard telemetry keeps updating, but notices remain
absent. Settings and notices later recover.

## Offline code trace

- `MozaDash.update` clears its state and returns no frame if `DataCorePlugin.GameRunning` is false
  (`dashboards/JavascriptExtensions/MozaDash.js:105-110`).
- Its state context includes game, car identity, track, session type, and session-restart flag. A
  changed value discards the prior sample and seeds a fresh baseline (`:112-139`).
- If an already selected control property drops out while the game/context remain valid, the code
  keeps the tile (`:122-139`) and encodes its value as empty (`:346-350`). That should display the
  unavailable value for that tile, rather than empty the whole frame.
- The offline tests cover source dropouts and deliberately reset the baseline on game/car/session/
  restart changes (`tests/moza-settings.test.cjs:224-249`, `:273-290`), but not AZOM switching
  dashboard mappings or transient context fields during a switch.

These paths explain how a transient missing game/context/property sample could suppress a notice or
temporarily empty Settings. They do **not** establish the cause: no runtime defect is reproducible
without the Windows SimHub/AZOM samples. Do not weaken genuine session/car resets or generate a
notice from a stale value to mask the symptom.

## Smallest useful Windows capture

Repeat the reported sequence and record timestamps for each dashboard switch and setting change.
At each step, capture the active AZOM mapping key and these SimHub values: `GameRunning`,
`GameName`, `CarId`, `CarModel`, `TrackId`, `SessionTypeName`, `IsSessionRestart`, and the changed
setting property. Also record whether the Settings `CarModel` mapping returns an `MS1` frame, a
valid packet, or other text, and whether `SessionTypeName` returns a notice packet. Include wheel,
simulator/car/session and SimHub/AZOM/iRacing versions. If available, include formula logs and one
capture before switching, immediately after, and after recovery.

Only after a capture identifies which value or mapping first disappears should a worker add a
regression sample and narrowly fix that reproduced boundary. Keep replay checks and physical wheel
checks separate.
