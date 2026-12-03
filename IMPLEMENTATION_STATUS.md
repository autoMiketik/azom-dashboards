# Implementation status

## Current restart point

The user confirmed the imported profile worked on the first try, then reported small Settings
cards, missing accents, and intermittent loss of Settings data and notices after switching screens.
The [wheel feedback brief](docs/briefs/adaptive-settings/wheel-feedback.md) is implemented and ready
for a Windows user test. Settings cards now grow when there are three or fewer visible controls,
palette colors render across each full card, and the common header alternates session time and lap
progress. Its profile formula reads candidate iRacing raw fields through `$prop` and selects overall
`CarIdxPosition == 1` for timed-race estimates; it falls back to time-only when leader data is
unavailable. The current estimate skips observed pit laps, but no separate out-lap signal is
confirmed. Exact SimHub raw paths and `TotalLaps` semantics still require Windows verification. The
Settings telemetry dropout has no confirmed local cause; its capture checklist is saved at
`docs/briefs/adaptive-settings/dropout-diagnostic.md`.

### 2026-12-03 — Wheel feedback implementation
- Status: Implementation complete and ready for Windows user testing; live SimHub behavior remains unverified.
- Implemented: Worker 925 completed the visual slice; Luna xhigh job 927 addressed Sol review 926's overlap risk, profile assertions, docs, and helper duplication. Luna medium jobs 930/931 implemented and repaired the session/lap header transport. Lead review confirmed that layouts read AZOM channel URLs and profile formulas read candidate SimHub paths.
- Files: adaptive Settings/session briefs under `docs/briefs/adaptive-settings/`, [installation guide](dashboards/INSTALL.md), [verification checklist](docs/verification.md), and [wheel package](dashboards/MOZA-CS-KS-Pro-Dashboards.zip).
- Verification: `node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs` passed (34); `node tools/update_settings_bindings.cjs --check`, `python3 -B tests/test_package_dashboards.py` (3), `python3 -B tools/package_dashboards.py --check`, and `git diff --check` passed. Hardware rendering, exact SimHub property paths, and the reported telemetry dropout remain unverified. SDK catalog research distinguishes overall and class position but cannot establish SimHub paths.
- Review: Jobs 922 and 924 stopped because their worker dependencies failed. Job 926 Sol medium review completed with one reproducible geometry issue and follow-up test/documentation findings.
- Commit/push: Implementation commit `0222b48` is pushed on `agent/settings-wheel-feedback`; integration into main is in progress. Earlier review and coordination commits remain in the branch history.
- Blockers: Windows reproduction details are not recorded.
- Exact next step: Import the rebuilt package on Windows and exercise the listed Settings, accent, header, global-leader estimate, and dropout scenarios. Record wheel/software versions and exact source paths/values in `docs/verification.md`; if the dropout reproduces, capture its first missing mapping/value before implementing a code fix. Keep replay and physical wheel results separate. No additional agent jobs were launched during lead review to conserve quota.
