# Implementation status

## Current restart point

Commit `1434751` on `main` restores the previously working mapping scope. `CarModel` calls
`settingsFrame` on Settings only; `SessionTypeName` calls `sessionHeader` on all three dashboards.
Other channel mappings match the earlier profile. Checks passed: 34 Node tests, 3 package tests,
profile parity, package integrity, and whitespace. Ready for Windows user testing: verify live
SimHub fields, reproduce the Settings dropout, and check accents/header behavior and wheel display.
Record paths and versions in `docs/verification.md`.
