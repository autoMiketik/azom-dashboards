# Resolution of the Sol adaptive Settings review

Review job `917` used `codex:gpt-6.2-sol@medium`. It reported six minor findings and one
documentation consistency finding. Luna job `918` used `codex:gpt-6-luna@xhigh` to implement the
fixes in an isolated worktree; commit `eee85e0` was integrated into `main` by merge `b4f4b38`.
Follow-up review job `919` used `codex:gpt-6-luna@low` and found no remaining issues.

## Findings and resolution

- Recognized car IDs and model aliases now map to one canonical identity, preserving the setting
  baseline when metadata arrives in either order. An unknown nonempty car ID retains precedence.
- The Settings decoder rejects duplicate control codes and values outside each control's valid
  format and range. Regression coverage preserves empty values, valid Brake Bias boundaries,
  discrete values from 0 through 99, and Traction Control `OFF`.
- Settings layout generation derives tile bounds and spacing from the authored widgets and canvas.
  Geometry tests check widget bounds and overlap across one to six controls, altered authored tile
  sizes, and a layout that cannot fit.
- The package checker rejects duplicate ZIP member names, with a dedicated duplicate-archive test.
- The extracted install guide links to the prototype evidence CSV using its repository URL.
- The Engine Map preview accent now uses `#7DA8EA`; the PNG and ZIP were regenerated.
- `tools/package_dashboards.py::main()` now has a docstring.

## Verification

- `node --test tests/*.test.cjs`: 30 passed.
- `python3 -B tests/test_package_dashboards.py`: 1 passed, including duplicate-name rejection.
- `node tools/update_settings_bindings.cjs --check`: passed.
- `python3 -B tools/package_dashboards.py --check`: passed; archive integrity, exact member set,
  and packaged source bytes match.
- Race and Qualy editable/export layouts and the legacy formula match `d03f43b` byte for byte.
- `git diff --check`: passed.
- The Luna low reviewer could not run the new Python regression in its read-only sandbox; the
  writable-session run above passed.

Windows SimHub/AZOM, live telemetry, replay, and physical-wheel behavior remain unverified and are
assigned to the post-delivery checklist in `docs/verification.md`.
