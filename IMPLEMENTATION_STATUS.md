# Implementation status

## Current restart point

The user confirmed the imported profile worked on the first try, then reported small Settings
cards, missing accents, and intermittent loss of Settings data and notices after switching screens.
The [wheel feedback brief](docs/briefs/adaptive-settings/wheel-feedback.md) is split into bounded
slices. Worker 925 passed its named checks; Sol 6.2 medium review 926 found an overlap risk and
documentation/test gaps. Luna xhigh job 927 is applying the targeted fix in
`fix-settings-cards-color-1.md` in the existing Settings worktree. Read-only research job 928 found
no evidenced SimHub paths for iRacing per-car fields; see
`leader-telemetry-research.md`. Duplicate broad research job 929 was stopped after its context
reached 183,859 input tokens. Inspect and integrate the visual slice, then continue with the
time/lap header and a focused local dropout diagnosis. Windows reproduction details remain
unrecorded.

### 2026-12-03 — Wheel feedback implementation
- Status: In progress (review-fix job 927 running; research job 928 complete; job 929 stopped)
- Implemented: Worker 925 completed the visual slice and passed its checks. Sol review 926 found one overlap risk, missing Settings profile assertions and docs, and helper duplication.
- Files: `docs/briefs/adaptive-settings/wheel-feedback.md`, `docs/briefs/adaptive-settings/settings-cards-and-color.md`, `docs/briefs/adaptive-settings/fix-settings-cards-color-1.md`, `docs/briefs/adaptive-settings/leader-telemetry-research.md`; reusable worktree `/home/mike/.herdr/worktrees/moza/agent-settings-wheel-feedback`
- Verification: Job 921 returned no changes; its listed checks passed. Job 923 stopped before verification. Job 925 named checks passed; hardware rendering remains unverified.
- Review: Jobs 922 and 924 stopped because their worker dependencies failed. Job 926 Sol medium review completed with one reproducible geometry issue and follow-up test/documentation findings.
- Commit/push: Brief/status at `ada2c0a`, status updates at `c5d7e7e`, `7685582`, `452bbfb`, `ecacdd0`, and `936ac1e`.
- Blockers: Windows reproduction details are not recorded.
- Exact next step: Collect job 927 and inspect its diff; then use the global-leader research caveat to scope the timed-race field and finish offline dropout diagnosis. Do not rely on a per-car SimHub path until verified live. Timed-race projection must use overall race leader, not class leader.
