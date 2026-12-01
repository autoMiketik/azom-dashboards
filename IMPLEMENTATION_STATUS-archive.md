### 2026-12-01 — AZOM mapping profile investigation

- Status: Complete — importable mapping-profile path confirmed; no product files changed.
- Implemented: Read-only research with `codex:gpt-6.2-sol@high` job `920`.
- Files: `docs/briefs/adaptive-settings/mapping-profile-investigation.md`, `IMPLEMENTATION_STATUS.md`.
- Verification: Lead cross-checked official AZOM v1.7.6 release/source/docs, package manifest, and the install guide's mapping count. No Windows import test ran.
- Review: No separate reviewer; lead verified the findings against primary sources.
- Commit/push: Research record will be pushed to `origin/main` with this status update.
- Blockers: AZOM profile import round-trip, dashboard-key matching and preservation of existing wheel settings need Windows verification.
- Exact next step: On Windows, export a minimal `.shmozawheel`, import it into fresh profiles on CS Pro and KS Pro, verify all three dashboard mappings and ensure wheel settings remain unchanged; then add it to the package.
