# Fix shared library follow-up review findings

Update only `dashboards/JavascriptExtensions/MozaDash.js` and
`tests/moza-settings.test.cjs` in the existing generation 2 plan worktree.

The latest Codex Astra review found two remaining edge cases:

1. The reset key at `MozaDash.js:109` still prefers a late `CarModel` when the profile is shared.
   With `CarId=mercedesw13`, a later `CarModel=Mercedes W13` changes the key even though both
   samples use the same fallback profile. Prefer `CarId` whenever it exists and either matches the
   selected profile or the selected profile is shared. Use `CarModel` when it identifies a
   non-shared profile and the ID does not match, or when the ID is absent. Add regression cases
   for a recognized prototype ID and an unrecognized/shared-profile ID with the model arriving
   together with a setting change; both must show the real notice.
2. If `tilesPerPage` changes during the five-second notice hold, preserve the page containing the
   active control using the new page size. Keep the page pinned until the hold ends, then start a
   full configured interval. Add a regression test with six settings and one-tile pages, change
   TC 2 on page six, switch to two tiles per page during the hold, and assert the new page contains
   TC 2 through the hold and rotates only after the full interval.

Also retain the existing 13-control coverage for configured page sizes 1 through 6. Run
`node --test tests/moza-settings.test.cjs`, `git diff --check`, and `git diff HEAD --check`.
Do not commit.
