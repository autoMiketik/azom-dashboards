### 2026-12-03 — Wheel feedback implementation
- Status: Implementation complete and ready for Windows user testing; live SimHub behavior remains unverified.
- Implemented: Worker 925 completed the visual slice; Luna xhigh job 927 addressed Sol review 926's overlap risk, profile assertions, docs, and helper duplication. Luna medium jobs 930/931 implemented and repaired the session/lap header transport. Lead review confirmed that layouts read AZOM channel URLs and profile formulas read candidate SimHub paths.
- Files: adaptive Settings/session briefs under `docs/briefs/adaptive-settings/`, [installation guide](dashboards/INSTALL.md), [verification checklist](docs/verification.md), and [wheel package](dashboards/MOZA-CS-KS-Pro-Dashboards.zip).
- Verification: `node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs` passed (34); `node tools/update_settings_bindings.cjs --check`, `python3 -B tests/test_package_dashboards.py` (3), `python3 -B tools/package_dashboards.py --check`, and `git diff --check` passed. Hardware rendering, exact SimHub property paths, and the reported telemetry dropout remain unverified. SDK catalog research distinguishes overall and class position but cannot establish SimHub paths.
- Review: Jobs 922 and 924 stopped because their worker dependencies failed. Job 926 Sol medium review completed with one reproducible geometry issue and follow-up test/documentation findings.
- Commit/push: Implementation commit `0222b48` on `agent/settings-wheel-feedback` was integrated by merge `2de5fdf`; `main` is pushed to `origin/main`.
- Blockers: Windows reproduction details are not recorded.
- Exact next step: Import the rebuilt package on Windows and exercise the listed Settings, accent, header, global-leader estimate, and dropout scenarios. Record wheel/software versions and exact source paths/values in `docs/verification.md`; if the dropout reproduces, capture its first missing mapping/value before implementing a code fix. Keep replay and physical wheel results separate. No additional agent jobs were launched during lead review to conserve quota.

### 2026-12-01 — AZOM mapping profile investigation

- Status: Complete — importable mapping-profile path confirmed; no product files changed.
- Implemented: Read-only research with `codex:gpt-6.2-sol@high` job `920`.
- Files: `docs/briefs/adaptive-settings/mapping-profile-investigation.md`, `IMPLEMENTATION_STATUS.md`.
- Verification: Lead cross-checked official AZOM v1.7.6 release/source/docs, package manifest, and the install guide's mapping count. No Windows import test ran.
- Review: No separate reviewer; lead verified the findings against primary sources.
- Commit/push: `c2f7273` recorded the investigation and was pushed to `origin/main`.
- Blockers: AZOM profile import round-trip, dashboard-key matching and preservation of existing wheel settings need Windows verification.
- Exact next step: On Windows, export a minimal `.shmozawheel`, import it into fresh profiles on CS Pro and KS Pro, verify all three dashboard mappings and ensure wheel settings remain unchanged; then add it to the package.

### 2026-12-01 — Sol review resolution

- Status: Offline package is ready for user test. Sol medium review job `917` reported seven findings; Luna xhigh job `918` addressed all seven; Luna low review job `919` found no remaining issues.
- Record: See [review findings and resolutions](docs/briefs/adaptive-settings/sol-review-fixes.md). Code fix commit `eee85e0` is integrated in merge `b4f4b38`.
- Verification: 30 Node tests, one Python package regression, binding updater check, ZIP package check, unchanged Race/Qualy baseline, and `git diff --check` passed. Windows SimHub/AZOM, live telemetry, replay, and wheel checks remain unverified.
- Exact next step: Install [MOZA-CS-KS-Pro-Dashboards.zip](dashboards/MOZA-CS-KS-Pro-Dashboards.zip) using [INSTALL.md](dashboards/INSTALL.md) and record the post-delivery hardware checklist in `docs/verification.md`.

### 2026-11-30 — Adaptive Settings and shared palette

- Status: Ready for post-delivery user test. Offline implementation, package, and review are complete; live wheel verification remains.
- Implemented: `telemetry/prototype-adjustments.csv` has 53 source-cited records across all 11 required prototypes. Job `902` created the shared library and palette; job `907` added edge-case fixes and the suite now has 19 passing tests. Use low-tier Codex for remaining code and reviews.
- Files: [Plan](docs/plans/adaptive-settings.md), [manifest](docs/plans/adaptive-settings.toml), review-fix briefs in `docs/briefs/adaptive-settings/`, and [prototype evidence](telemetry/prototype-adjustments.csv).
- Verification: `agent-plan validate` and `dry-run` passed; all four plan tasks are accepted. Prototype evidence has 53 source-cited records for all 11 models. Final main-branch checks pass: `python3 -B tools/package_dashboards.py --check`, `node tools/update_settings_bindings.cjs --check`, 26 Node tests, Race/Qualy and legacy formula comparison with `d03f43b`, and `git diff --check`. Windows SimHub/AZOM, live readings, replay, and wheel behavior are unverified and assigned to the user checklist.
- Review: Jobs `900`–`901` resolved the prototype evidence label issue. Jobs `908`–`910` resolved shared-library findings. Layout jobs `911`–`913` resolved the decoder limit. Package job `914` findings were resolved in `915`; independent low-tier review `916` found no remaining issues.
- Commit/push: `3e624db` records the Codex-only route amendment; `18ff67e` adds prototype evidence; shared library is integrated via `8d0c51f`, Settings layout via `ac09618`, package via `db3baaa`. `cd89866` is the pushed `origin/main` head.
- Blockers: None currently. Original job `898` remains recorded as failed in history; supported recovery accepted its replacement candidate.
- Exact next step: User installs [MOZA-CS-KS-Pro-Dashboards.zip](dashboards/MOZA-CS-KS-Pro-Dashboards.zip) using `dashboards/INSTALL.md`, then records the Windows SimHub/AZOM, live telemetry, replay, cockpit, and wheel checklist in `docs/verification.md`.
