# Fix prototype evidence review finding

Update only `telemetry/prototype-adjustments.csv` in the existing plan execution worktree.

The Codex Astra review of recovery candidate job `899` found that the BMW M Hybrid V8 rows leave
the in-car traction-control labels open. The official iRacing 2025 Season 4 Patch 2 release notes
(`https://support.iracing.com/support/solutions/articles/31000177221-2025-season-4-patch-2-release-notes-2025-09-24-01-`)
state that TC1 and TC2 were renamed to TCLON and TCLAT, and that their in-car controls were fixed
to map to the corresponding settings.

Add these aliases to the existing BMW M Hybrid V8 traction-control notes without claiming that
they correspond to Gain or Slip, or to a specific SDK or SimHub field. Preserve the existing
explicit UNVERIFIED status for those mappings. Keep the change limited to the CSV.

Run the prototype evidence schema and coverage check from
`docs/plans/adaptive-settings.toml`, plus `git diff --check`. Do not commit.
