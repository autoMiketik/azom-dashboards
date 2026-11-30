# Adaptive MOZA settings

Make Settings follow the active car in iRacing. Use the F8 In-Car Adjustments Black Box to decide which controls deserve space. Show up to six settings per page, expand the tiles when a page has fewer, and cycle through extra pages. Use the same name, value, and color in the five-second notice. Prioritize LMP1, LMP2, LMP3, and the GTP prototypes, including the non-hybrid Aston Martin Valkyrie AMR-LMH. F1, Indy, and unfamiliar cars get a compact set of source-backed defaults.

Keep all four Race and Qualy editable and exported files byte-for-byte identical to `d03f43b`. Their existing overlay receives the same `name|value|#RRGGBB` format. The user can adopt the new overlay on those pages by replacing the AZOM mapping with the same short library call used on Settings. Preserve the relative gaps, fuel, estimated lap time, and every other driving binding.

## Design

- Install one SimHub JavaScript library and one user-editable `MozaDashConfig.js` in the global `JavascriptExtensions` directory. The config owns accent overrides, the number of tiles per page from one to six, and the rotation interval, which defaults to eight seconds. Both the tile and the overlay use the same resolved color. Accept colors that provide at least 4.5:1 contrast with the existing overlay text, and fall back to the original accent for an invalid choice.
- Start on the highest-priority Settings page. Show a page indicator when there is overflow. A setting change brings up the page containing that control and holds it during the five-second overlay, followed by a full reading interval. Rotation applies to Settings.
- AZOM maps `SessionTypeName` to the same short notice expression on each page. Settings alone maps the spare `CarModel` string channel to a compact frame of labels, values, and accents. Use the two contracts in the [library brief](../briefs/adaptive-settings/shared-library.md). Keep the existing inline formula in the package for rollback.
- Match the simulator and car ID, use the same ordered control list for tiles and notices, and seed a baseline when the context or source changes. A present zero can mean Off. Reserve battery state of charge for a future status readout. A driver-selected deploy mode can be a setting when the exact signal and mode labels have evidence.
- Use documented F8 controls and exact SimHub paths as source evidence. The packaged profiles are ready for the user to exercise. Record unconfirmed car and signal coverage explicitly and use conservative defaults where the evidence supports fewer controls.

## Execution

| Order | Task | Tier | Review |
| --- | --- | --- | --- |
| 1 | [Catalog prototype controls](../briefs/adaptive-settings/prototype-evidence.md) | Light | Single |
| 2 | [Build the shared library and palette](../briefs/adaptive-settings/shared-library.md) | Standard | Single |
| 3 | [Build adaptive Settings](../briefs/adaptive-settings/settings-layout.md) | Standard | Single |
| 4 | [Package and verify the update](../briefs/adaptive-settings/package.md) | Standard | Single |

The [manifest](adaptive-settings.toml) runs these tasks in sequence in one execution worktree. Each task uses a pinned Codex writer and a separate pinned Codex reviewer. Because both routes use the OpenAI family, the review is recorded as the review tool's same-family fallback. The runner saves the exact check outputs and a clean review before accepting each task. Reviewers read saved evidence and inspect the candidate. A failing check, scope violation, unresolved review, or ambiguous dispatch stops the runner at the saved attempt.

## Acceptance and handoff

The adaptive page, user-editable palette, short mappings, preview, and ZIP are delivered together. Automated checks cover the library contract, every tile count, overflow rotation and wraparound, unavailable and zero readings, car and session transitions, repeated changes, overlay colors and timeout, identical Race and Qualy bytes, and ZIP parity. The Windows SimHub/AZOM invocation, cockpit readings, and wheel rendering are post-delivery checks for the user. They carry their own evidence label.

After all four tasks are accepted, the lead reviews the branch and saved evidence, integrates and pushes the package, updates the restart record, and verifies worktree cleanup. The handoff includes the package commit, installation steps, the short library probe, and a wheel test sequence with a prototype the user chooses.

## Restart point

Start at `prototype-evidence` with **Run plan** or `agent-plan run docs/plans/adaptive-settings.toml`. If interrupted after launch, use `status` and `inspect` on the same manifest. Match the saved execution branch, job IDs, accepted commits, and verification and review evidence before resuming. For a failure, preserve the checkout and repair the recorded attempt using the runner's supported recovery flow.
