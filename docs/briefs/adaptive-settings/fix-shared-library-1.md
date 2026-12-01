# Fix shared library review findings

Update only `dashboards/JavascriptExtensions/MozaDash.js` and
`tests/moza-settings.test.cjs` in the existing generation 2 plan worktree.

The pinned Codex Astra review of `shared-library` found two minor issues:

1. At `MozaDash.js:109`, the reset context includes raw `CarModel` even when `CarId` already
   identifies the resolved profile. When `CarModel` arrives after the first telemetry sample,
   this resets the baseline and can hide a real adjustment. Key the reset context by the resolved
   car identity. Prefer a recognized exact `CarId`; use the model when the ID is missing or does
   not identify the selected profile. Add a regression test where the ID is stable, the model
   arrives late, and a setting changes on that sample. The notice must be shown.
2. The tests do not exercise every valid `tilesPerPage` setting. Add a test for values 1 through 6
   using a 13-control fixture. For each setting, assert the record codes and page metadata on the
   first page and the next page across the page boundary.

Run `node --test tests/moza-settings.test.cjs`, `git diff --check`, and
`git diff HEAD --check`. The last check covers the staged plan candidate as well as the worktree.
Do not commit.
