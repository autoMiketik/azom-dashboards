# Fix 1 — session lap telemetry transport

## Reproduced integration defect

Job 930's layout expression calls `Telemetry.get("DataCorePlugin.GameRawData.Telemetry.CarIdx…")`
for four raw SimHub property names. The `.mzdash` uses `Telemetry.get` for AZOM channel URLs such
as `v1/gameData/SessionTimeLeft`, and the generated profile contains no mappings for these raw
names. The test passes because it incorrectly injects raw property names as if they were AZOM
channels. Thus the timed estimate will fall back to time on the wheel even if SimHub exposes the
raw fields.

## Correction

- Preserve the current layouts and completed Settings work. Keep `Telemetry.get` in `.mzdash`
  limited to AZOM channel URLs.
- Read raw SimHub properties in the `.shmozawheel` JavaScript mapping formula through `$prop`,
  compute the session field there, and transport the formatted field through an existing string
  channel. `SessionTypeName` already carries the setting notice; combine the session text and notice
  in one documented packet and update all three layout readers/notice decoders together, or use a
  different existing string channel only if its profile behavior is verified. Preserve notices and
  their five-second expiry.
- Keep raw property names isolated as unverified candidates per
  `leader-telemetry-research.md`. Guard missing, malformed, zero/sentinel, and out-of-range samples;
  fall back to time-only. Do not claim live SimHub verification.
- Timed estimates must select overall `CarIdxPosition == 1` and use that same car index. Maintain a
  small recent valid lap-time history per car and session if the fields support it; use a single
  current last-lap value only as a clearly documented fallback. Restrict lap progress to race
  sessions. Numerator remains the player's completed laps. Keep the common five-second phase.
- Update tests to model the real boundary: AZOM layout channels are `v1/gameData/...`; SimHub raw
  values are inputs to the profile `$prop` formula. Assert the packaged profile supplies the
  session text transport on Race, Settings, and Qualy, and that setting notices remain available.

## Scope

Touch only the session binding helper, mapping-profile generator, `MozaDash.js` if needed, focused
tests, binding/verification docs, and generated layouts/package. Keep handwritten source/test
changes under 400 lines. Run the verification commands in `session-lap-header.md`. Do not perform
another broad repository scan or separate review; the lead will inspect this fix.
