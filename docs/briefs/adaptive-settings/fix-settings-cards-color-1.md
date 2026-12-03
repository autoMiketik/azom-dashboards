# Fix review findings for Settings cards and color

Apply one targeted fix round for Sol review job 926 in the existing `settings-wheel-feedback` worktree. Use Codex GPT-6 Luna xhigh as the user requested. Preserve the verified implementation and change only the findings below and the related user requirement for card sizes to grow as the visible count drops.

## Required changes

1. Fix widget geometry so a dynamic full-card width does not get assigned to a child widget with a nonzero horizontal offset. Make the full-width accent band start at the card's left edge. Preserve authored offsets and dimensions for widgets where they are meaningful. Extend the altered-dimensions test with a nonzero accent offset and a narrow accent so overlapping cards are detected.
2. Make the large card size depend on visible count. Use nearly the available content width for one card, about half for two, and one third for three. Keep four to six in the compact two-row layout. Scale label and value text to fit. Add exact width and non-overlap assertions for counts one through six.
3. Add a package test that parses the generated `.shmozawheel` and confirms the Settings key includes both gap formulas and that they match Race/Qualy formulas.
4. Update `dashboards/bindings.csv` with Settings position, ahead gap, behind gap and session-time channels. Update the manual relative-gap fallback in `dashboards/INSTALL.md` to include Settings. Keep the imported profile as the normal setup path.
5. Reuse the existing `tileWidgets` lookup in `tools/update_settings_bindings.cjs` from layout tests instead of maintaining a second copy, if that can be done without extra indirection.
6. Record the wheel-only accent diagnosis in `docs/verification.md`. The outstanding check is to compare static and palette-bound rectangles at the same size and color on both wheels. Do not add debug swatches to the shipped layout or claim the rendering check passed.

Keep formulas compatible with ECMAScript 5.1. Rebuild the Settings layout, profile and ZIP after the source changes. Run the current Settings tests, package test, layout generator check, package checker and `git diff --check`. Keep editable and export files byte-identical. Report the exact remaining Windows checks.

## Context

Review job 926 reproduced a five-pixel tile overlap when the accent has a 50 px width and 25 px offset. The existing altered-dimensions test uses zero offsets and misses it. The review also found that header tests do not check the packaged Settings gap mappings and that the binding map and manual fallback omit the new Settings header. Review report: `.git/worktrees/agent-settings-wheel-feedback/agent-reviews/20261203-164236`.
