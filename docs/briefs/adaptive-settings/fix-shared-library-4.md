# Fix final shared library review findings

The independent low-tier Codex review of the shared library candidate found two gaps.

1. Only use `CarModel` as a profile fallback when normalized `CarId` is empty. If a nonempty ID is unknown, keep the shared fallback profile even when the model matches a specialized prototype. Add a regression test with an unknown nonempty ID and a Valkyrie model.
2. Keep the changed setting page pinned for the five-second notice hold and then for one full page interval. If Settings is not evaluated during the hold or resumes after the nominal hold-plus-interval boundary, begin the full interval at the first post-hold `settingsFrame` call. Add a sparse-evaluation regression test. Preserve repeated changes, telemetry dropout, resize behavior, and normal rotation.

Verification: run `node --test tests/moza-settings.test.cjs` and `git diff HEAD --check`. Keep Windows SimHub, AZOM, and wheel behavior labeled unverified.
