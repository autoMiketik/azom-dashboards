# Implementation status

## Current restart point

The user confirmed the imported profile worked on the first try, then reported small Settings
cards, missing accents, and intermittent loss of Settings data and notices after switching screens.
The [wheel feedback brief](docs/briefs/adaptive-settings/wheel-feedback.md) is split into bounded
slices. Settings visual review-fix job 927 passed and is committed as `fd09931` on the existing
task branch; Sol 6.2 medium findings were addressed. Research job 928 found no evidenced SimHub
paths for iRacing per-car fields; see `leader-telemetry-research.md`. Duplicate research job 929 was
stopped. Job 927 accumulated 2.2M input tokens, so subsequent worker briefs are narrow and use Luna
medium. Session-field job 930 passed its offline checks, but lead inspection found that its layout
reads raw SimHub names as if they were AZOM channels. Fix brief 1 is saved at
`fix-session-lap-header-1.md`; dispatch a focused correction in the same task branch, then inspect
and reverify before continuing with the local dropout diagnosis. Windows reproduction details
remain unrecorded.

### 2026-12-03 — Wheel feedback implementation
- Status: In progress (Settings visual slice complete; session transport fix pending)
- Implemented: Worker 925 completed the visual slice; Luna xhigh job 927 addressed Sol review 926's overlap risk, profile assertions, docs, and helper duplication. Luna medium job 930 built the session/lap formatter; lead inspection found and recorded its AZOM transport defect.
- Files: `docs/briefs/adaptive-settings/wheel-feedback.md`, `docs/briefs/adaptive-settings/settings-cards-and-color.md`, `docs/briefs/adaptive-settings/fix-settings-cards-color-1.md`, `docs/briefs/adaptive-settings/leader-telemetry-research.md`, `docs/briefs/adaptive-settings/session-lap-header.md`, `docs/briefs/adaptive-settings/fix-session-lap-header-1.md`; reusable worktree `/home/mike/.herdr/worktrees/moza/agent-settings-wheel-feedback`
- Verification: Jobs 925, 927, and 930 named checks passed, but job 930's raw-field transport is not accepted until fix 1 is inspected and passes. Hardware rendering and SimHub field paths remain unverified. Job 928 research confirms no per-car paths in the catalogs; job 929 stopped.
- Review: Jobs 922 and 924 stopped because their worker dependencies failed. Job 926 Sol medium review completed with one reproducible geometry issue and follow-up test/documentation findings.
- Commit/push: Visual slice `fd09931` on `agent/settings-wheel-feedback`; main coordination commits `cbff989` and `8797cc0` pushed. Previous brief/status commits remain in the main history.
- Blockers: Windows reproduction details are not recorded.
- Exact next step: Dispatch fix brief 1 to Codex Luna medium in the same worktree; verify `$prop` raw-field transport through the packaged profile and update tests. Then finish local dropout diagnosis. Live SimHub verification remains required for raw paths and wheel rendering.
