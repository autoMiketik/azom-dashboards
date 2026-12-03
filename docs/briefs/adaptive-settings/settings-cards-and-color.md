# Settings cards, accents and shared header

Implement only this slice of `wheel-feedback.md` with Codex GPT-6 Luna medium. Keep hand-written code and test changes to 400 lines or fewer. The editable and exported `.mzdash` files and ZIP are generated or mirrored deliverables and may account for larger line diffs. Report their diff size separately. The parent task has a reusable worktree `settings-wheel-feedback`. Preserve and complete any partial edits already in that worktree.

## Scope

- Redesign the six Settings tile slots so one to three visible settings use larger, wider cards across one centered row. Four to six use two centered rows. Center partial final rows. Increase label and value sizes proportionally and keep long labels and values legible on the 780 × 248 canvas.
- Preserve the page rotation, hidden tile behavior, later-page pinning, and full-screen notice overlay.
- Make each accent clearly visible and bind its color to the decoded palette. Diagnose why the current 44 × 3 accent does not show on the wheel. Confirm a static and a dynamic color in the generated layout binding output. Report the exact wheel check that remains.
- Add the same top bar to Settings that Race and Qualy already share, including position, ahead gap, behind gap and session time in the same style and placement. Keep the page indicator legible below it. Do not add the time/lap alternation in this slice.
- Add the existing Race and Qualy formulas for `TimeGapCarAhead` and `TimeGapCarBehind` to the Settings dashboard key in the generated wheel profile so its new header receives both gaps after profile import.

## Files and constraints

Read `dashboards/editable/02-settings.mzdash`, its export, `tools/update_settings_bindings.cjs`, `tools/build_mapping_profile.py`, the Race and Qualy header widgets, and the existing layout tests. Update generated outputs through the existing tools and add or adjust focused tests. Keep Race and Qualy driving widgets and telemetry unchanged. Keep formulas compatible with SimHub's ECMAScript 5.1 engine. Do not edit shared `MozaDash.js` in this slice. Do not claim physical wheel behavior without a hardware check.

## Verification

Run `node tools/update_settings_bindings.cjs`, `node --test tests/moza-settings.test.cjs tests/moza-settings-layout.test.cjs`, `node tools/update_settings_bindings.cjs --check`, `python3 -B tests/test_package_dashboards.py`, `python3 -B tools/package_dashboards.py`, `python3 -B tools/package_dashboards.py --check`, and `git diff --check`. Keep editable and exported Settings layouts byte-identical.

## Route and review

- Writer: `codex:gpt-6-luna@medium`, standard tier, no provider fallback.
- Review: one `codex:gpt-6.2-sol@medium` review after the slice. If the full review wait blocks sequential work, wait for review before starting the next overlapping slice. Fix only reproduced findings in one Luna xhigh round.
