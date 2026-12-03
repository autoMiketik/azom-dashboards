# Implementation status

## Current restart point

The ZIP includes an iRacing Master Defaults profile based on the supplied AZOM export.
Upload the updated Race and Qualy layouts, import and select the master profile, then check
`SessionTypeName`, the Settings payload on `CarModel`, and the shift cue on
`CarSettings_CurrentDisplayedRPMPercent`. If a dashboard override is present, reset the affected
row and recheck. Verify live values and wheel output on Windows and record them in
`docs/verification.md`. The optional wheel profile remains in the ZIP.
