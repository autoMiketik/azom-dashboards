# Implementation status

## Current restart point

The user confirmed the imported profile worked on the first try, then reported small Settings
cards, missing accents, and intermittent loss of Settings data and notices after switching screens.
The [wheel feedback brief](docs/briefs/adaptive-settings/wheel-feedback.md) is implemented in the
existing task branch. The Settings visual slice passed the Sol 6.2 medium review-fix cycle. The
session header uses the AZOM `SessionTypeName` string channel on all three dashboards; its profile
formula reads candidate iRacing raw fields through `$prop` and selects overall `CarIdxPosition ==
1`. It falls back to time-only when leader data is unavailable. Direct lead review corrected test
fixtures for retained history, pit laps, and session restart. Offline checks pass. Exact SimHub raw
paths and `TotalLaps` semantics still require Windows verification. The Settings telemetry dropout
has no confirmed local cause; its Windows capture checklist is saved at
`docs/briefs/adaptive-settings/dropout-diagnostic.md`.

### 2026-12-03 — Wheel feedback implementation
- Status: Implementation complete and ready for Windows user testing; live SimHub behavior remains unverified.
- Implemented: Worker 925 completed the visual slice; Luna xhigh job 927 addressed Sol review 926's overlap risk, profile assertions, docs, and helper duplication. Luna medium jobs 930/931 implemented and repaired the session/lap header transport. Lead review confirmed that layouts read AZOM channel URLs and profile formulas read candidate SimHub paths.
- Files: `docs/briefs/adaptive-settings/wheel-feedback.md`, `docs/briefs/adaptive-settings/settings-cards-and-color.md`, `docs/briefs/adaptive-settings/fix-settings-cards-color-1.md`, `docs/briefs/adaptive-settings/leader-telemetry-research.md`, `docs/briefs/adaptive-settings/session-lap-header.md`, `docs/briefs/adaptive-settings/fix-session-lap-header-1.md`; reusable worktree `/home/mike/.herdr/worktrees/moza/agent-settings-wheel-feedback`
- Verification: `node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs` passed (34); `node tools/update_settings_bindings.cjs --check`, `python3 -B tests/test_package_dashboards.py` (3), `python3 -B tools/package_dashboards.py --check`, and `git diff --check` passed. Hardware rendering, exact SimHub property paths, and the reported telemetry dropout remain unverified. SDK catalog research distinguishes overall and class position but cannot establish SimHub paths.
- Review: Jobs 922 and 924 stopped because their worker dependencies failed. Job 926 Sol medium review completed with one reproducible geometry issue and follow-up test/documentation findings.
- Commit/push: Visual slice `fd09931` on `agent/settings-wheel-feedback`; main coordination commits `cbff989` and `8797cc0` pushed. Previous brief/status commits remain in the main history.
- Blockers: Windows reproduction details are not recorded.
- Exact next step: Import the rebuilt package on Windows and exercise the listed Settings, accent, header, global-leader estimate, and dropout scenarios. Record wheel/software versions and exact source paths/values in `docs/verification.md`; if the dropout reproduces, capture its first missing mapping/value before implementing a code fix. Keep replay and physical wheel results separate. No additional agent jobs were launched during lead review to conserve quota.
