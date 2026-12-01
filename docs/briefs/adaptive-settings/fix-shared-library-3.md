# Fix shared library major review findings

Update only `dashboards/JavascriptExtensions/MozaDash.js` and
`tests/moza-settings.test.cjs` in the existing generation 2 plan worktree.

The latest Codex Astra review found two remaining correctness issues:

1. Keep the reset key stable for a nonempty `CarId`, even if an initially unknown ID later gains a
   `CarModel` that selects a prototype profile. Use `CarModel` only when `CarId` is empty. Add a
   regression where an unknown stable ID first has only brake bias, then receives the Valkyrie
   model and a brake-bias change on that sample; it must show the notice.
2. Keep the changed control's page pinned through the configured five-second hold and one full
   reading interval even when its telemetry reading becomes unavailable and the notice clears.
   Track the page pin independently of the notice's active reading. If `tilesPerPage` changes during
   the pin, compute the page from the pinned control index using the new size. Add a regression with
   six controls and one-tile pages: advance to TC 2, change it, make its reading unavailable, switch
   to two tiles per page during the hold, and prove its empty tile remains on page 2 through the
   hold and full interval before rotation.

Also reset the detector when the ordered eligible control codes change, even when their count is
unchanged. Preserve existing tests for all configured page sizes and packet behavior.

Run `node --test tests/moza-settings.test.cjs`, `git diff --check`, and
`git diff HEAD --check`. Do not commit.
