# Investigate portable AZOM mappings

## Goal

Determine whether the existing manual AZOM/SimHub channel setup can ship as a reusable,
importable profile or configuration bundle. Recommend the least-friction setup supported by the
current AZOM/SimHub interfaces.

## Questions

- Which data belongs to a `.mzdash` dashboard file, and which mappings are stored separately by
  AZOM/SimHub?
- Does current AZOM provide export and import for profile settings or channel mappings? Inspect
  the current documentation and implementation, including any bundle feature.
- Can mappings be scoped by game/car/profile and does that help install the supplied formulas?
- What exactly can be preconfigured in this repository's package, what would still need manual
  steps, and what compatibility/version caveats apply?

## Context and constraints

- Read `dashboards/INSTALL.md`, `docs/REFERENCES.md`, `telemetry/README.md`, and the root
  `AGENTS.md`.
- The package supplies `.mzdash` layouts plus `MozaDash.js` and `MozaDashConfig.js`. The guide
  currently asks users to add AZOM formula mappings for Settings and optional Race/Qualy notices,
  and two live-gap formulas on Race and Qualy.
- Use primary current sources: AZOM documentation/source, SimHub documentation/source, and MOZA
  documentation where relevant. Distinguish facts from inference and cite direct URLs or file paths.
- Do not edit project code or machine-wide SimHub/AZOM settings. Return findings and a concrete
  recommendation; don't assume that a whole-machine config export is safe to distribute.

## Acceptance

Give a concise answer supported by primary evidence: whether a ready-to-import profile is
available, whether one can be made with existing public formats/APIs, which setup steps it could
remove, remaining manual steps, risks/unknowns, and the best next step. If evidence is insufficient,
state what live/version-specific check is needed.

## Route and review

Requested route: `codex:gpt-6.2-sol@high` for unfamiliar cross-project API/profile investigation.
Read-only research; no independent review required. The lead will cross-check findings against
official docs and source before reporting.

## Findings — 2026-12-01

### Conclusion

Yes. AZOM v1.7.6 has a native wheel-profile format, `.shmozawheel`, that can carry per-dashboard
SimHub property paths and formulas. `MozaWheelProfile.ChannelMappings` is keyed by dashboard key,
then AZOM channel URL, then property/formula string. AZOM resolves these mappings before built-in
channel defaults. The package had no wheel profile when this investigation started; the supplied
reference profile has since been adapted and added to the package as a candidate for Windows import
testing.

The install guide has 12 required manual channel mappings per wheel: six Race/Qualy telemetry
property mappings, two adaptive Settings formulas, and four Race/Qualy live-gap formulas. It also
has two optional Race/Qualy notice formulas. A profile could prefill those mappings for all three
dashboard files. AZOM keeps a profile store per wheel page/model and switches it with the game, so
the profile would need importing into both the CS Pro and KS Pro pages and selecting for iRacing.

### Preferred and alternate formats

- Preferred: a minimal `.shmozawheel` profile containing only these dashboard mappings. Its
  dashboard-key scope avoids applying the Settings-only `CarModel` formula to unrelated layouts.
  AZOM resolves a wheel-slot key first and a file-name/content-hash key next; the target keys must
  match the uploaded package dashboards.
- Alternate: `.shmozachannels` imports a URL-to-formula master-default profile and is per-game.
  It applies to all dashboards, with per-dashboard overrides taking precedence. It is less suitable
  for `CarModel`, since `MozaDash.settingsFrame` is specific to this Settings layout.
- AZOM's **Export Bundle** is a diagnostic ZIP with logs, serial captures, diagnostics and
  `plugin-settings.json`; docs describe attaching it to support reports, not importing it as a
  shareable profile.

The wheel profile schema also has dashboard selection and hardware-setting fields. The packaged
derivative leaves hardware-setting values unset and uses a new profile ID so it can be imported as a
separate mapping profile. Its AZOM import round-trip and cross-wheel reuse are not verified yet.

### Evidence

- AZOM v1.7.6 is marked **Latest** on [the release page](https://github.com/giantorth/AZOM/releases/tag/v1.7.6).
- The tagged [`MozaWheelProfile`](https://github.com/giantorth/AZOM/blob/v1.7.6/Settings/DeviceProfiles/MozaWheelProfile.cs#L62-L69)
  stores `ChannelMappings` as dashboard key → URL → SimHub property/formula. Its
  [profile store](https://github.com/giantorth/AZOM/blob/v1.7.6/Settings/DeviceProfiles/MozaWheelProfile.cs#L122-L130)
  exposes `*.shmozawheel`.
- The [AZOM Dashboard & Channels guide](https://giant.orth.cc/guides/dashboard-and-channels/)
  says channel overrides are dashboard-specific and Master Defaults are global across layouts.
- AZOM v1.7.6's tagged [`MozaChannelDefaultsStore`](https://github.com/giantorth/AZOM/blob/v1.7.6/Settings/MozaChannelDefaultsStore.cs#L15-L23)
  exposes the alternate master-default profile store with the `*.shmozachannels` file filter.
- The tagged [`ChannelMappingCoordinator`](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/ChannelMappingCoordinator.cs#L31-L94)
  resolves `wheel:<name>` and `file:<filename>:<sha1>` candidates. The same source defines the
  precedence of user overrides over channel defaults.
- The [diagnostics guide](https://giant.orth.cc/guides/diagnostics-and-bug-reports/)
  describes Export Bundle contents as support diagnostics, including plugin settings, logs, and
  serial captures.
- `dashboards/INSTALL.md` lists the mappings. At investigation time,
  `tools/package_dashboards.py` listed nine ZIP members and had no `.shmozawheel` profile; it now
  packages the adapted profile as a tenth member.

### Supplied profile adapted for the package

The user-supplied `docs/IRacing - iRacing.shmozawheel` was preserved unchanged. Its MOZA Race,
Settings, and Qualy dashboard keys match the current `.mzdash` titles. The derivative at
`dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel` keeps the iRacing association and the
reference's MOZA Qualy selection, gives the imported profile a new ID/name, and contains the 12
required mappings plus the two optional Race/Qualy notice formulas. The unrelated popup-dashboard
mapping is not carried into the package profile. Hardware values use the AZOM unset sentinels so
the mappings can be imported on both wheel pages without copying the reference's LED, input, or
display settings.

The package now includes the derivative and the install guide makes profile import the primary
path. JSON structure, dashboard keys, mapping coverage, no-op hardware fields, and ZIP member parity
were checked locally. Import into AZOM, key resolution on both CS Pro and KS Pro, formula persistence,
and live wheel behavior remain unverified.

### Global JavaScript extension selector — 2026-12-01

The initial profile formulas called `MozaDash.*`, which depended on SimHub exposing the global
extensions to the AZOM formula engine. SimHub's [JavaScript Formula Engine documentation](https://github.com/SHWotever/SimHub/wiki/Javascript-Formula-Engine)
describes extensions as common functions loaded from the `JavascriptExtensions` folder and notes
that extension sharing depends on formula scope. AZOM v1.7.6 stores each channel mapping as a
formula string and caches compiled expressions by that string ([evaluator source](https://github.com/giantorth/AZOM/blob/v1.7.6/Telemetry/NCalcExpressionEvaluator.cs#L23-L33)).
The package builder now embeds the library and palette source inside each Settings/notice mapping,
so those formulas do not depend on the editor's global-extension selector. This is a source-based
fix; execution in Windows AZOM with the selector off remains unverified.

### Next milestone

On Windows, import the packaged profile into each wheel's profile store, select it for iRacing, and
confirm it selects MOZA Qualy without changing existing wheel hardware settings. Check all three
dashboard keys, save/reload the formulas by switching dashboards, and verify live Race/Qualy and
Settings behavior. Record the AZOM/SimHub versions and wheel models in `docs/verification.md`.
