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
channel defaults. The current package manifest does not include a wheel profile.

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

The wheel profile schema also has dashboard selection and hardware-setting fields. Prepare a clean
profile with non-mapping values left unset, inspect its contents, and import it as a separate
profile so existing settings stay available. A profile import round-trip and cross-wheel reuse are
not verified yet.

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
- `dashboards/INSTALL.md` lists the mappings. `tools/package_dashboards.py` lists the nine current
  ZIP members and has no `.shmozawheel` profile.

### Recommended next milestone

On Windows with AZOM 1.7.6, configure the mappings once, export a clean wheel profile, inspect it,
then import it as a new profile on each CS Pro and KS Pro device page. Check that all three
dashboard keys resolve, formulas remain saved after dashboard switching, Race/Qualy values work,
and no wheel settings change. If that passes, add the profile to the package and simplify the guide
to profile import plus the remaining extension install/restart and dashboard upload steps.
