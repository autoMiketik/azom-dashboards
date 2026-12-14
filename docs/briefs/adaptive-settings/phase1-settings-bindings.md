# Phase 1 Settings binding disposition

**Reviewed contract:** Kanban card `t_68a001e9`, attached `phase1-production-mapping-spec.md`, based on the Phase 1 matrix and citation ledger. The implementation acceptance permits source-backed offline implementation without a live capture for every car; it does not authorize hardware testing or claim live verification.

## Result

Only one Phase 1 mapping is source-backed for production, and it reuses an existing working property:

| Identity | Existing order | Setting | Existing SimHub path | Display rule | Status |
| --- | --- | --- | --- | --- | --- |
| Ligier JS P320 (`ligierjsp320`) | BT | Traction Control | `DataCorePlugin.GameData.TCLevel` | Integer 0–99; 0 means OFF | Source-supported by ledger entries [22] and [23]; not live-verified |

There are **no new setting property paths**. Keep all six baseline sources and the existing profile orders. The source-backed Ligier rule confirms the current `BT`/`zeroTcIsOff` behavior rather than assigning a different telemetry source.

## Roster and exclusions

The reviewed roster contains 37 identity rows: 11 prototype rows and 26 Formula rows. Keep the existing B and BT prototype orders, the Valkyrie model-string B order, and shared `BATMES` for the rest. Formula Vee's three bodies share the `formulavee` filepath token; SF23 Honda and Toyota remain separate tokens on the shared profile; `dallara` is only the legacy Dallara IR-05 token.

Do not promote candidate controls or SDK catalog fields into new sources. In particular, leave gain/slip, anti-roll bars, throttle controls, hybrid/deployment, brake migration/target, and other ambiguous or unsupported controls unmapped. Formula Vee and FIA F4 brake bias and W13 engine braking remain on their existing generic profile; W13's documented maximum of 12 positions is not a runtime clamp.

When `CarId` is non-empty, select from that normalized identifier; an unrecognized iRacing ID stays on `BATMES`. When it is empty, allow only the existing aliases and the archive-label/filepath pairs recorded in the reviewed spec to resolve a token identity. This changes identity selection only and does not create additional telemetry sources.

## Evidence classes

- **Existing proven/baseline behavior:** the six shared Settings property paths, existing shorter orders, Ligier `TCLevel` zero-to-OFF behavior, and the recovered Settings palette/Brake Bias precision. “Proven” here refers to prior project/offline behavior, not live per-car telemetry.
- **New source-backed binding:** Ligier JS P320 F8 Traction Control on the same existing `TCLevel` path; source-supported, not live-verified.
- **Offline verification:** Node simulations over the reviewed roster, profile orders, alias/identity changes, normalization, zero, missing/fallback, and baseline/retrigger/timeout behavior.
- **Live verification:** none. No SimHub/AZOM installation, replay, Windows import, or physical wheel was exercised.

The project-specific acceptance decision is recorded in `docs/verification.md`.

## Cited sources

- [4] [iRacing 2025 Season 4 Patch 2 release notes (2025-09-24)](https://support.iracing.com/support/solutions/articles/31000177221-2025-season-4-patch-2-release-notes-2025-09-24-01-) — the W13 12-position engine-braking maximum; this is not implemented as a clamp.
- [22] [Ligier JS P320 manual (July 2023)](https://s100.iracing.com/wp-content/uploads/2023/07/Ligier-JS-P320-Manual-V2.pdf) — F8 traction control and zero disables TC.
- [23] [Ligier JS P320 manual (March 2025)](https://s100.iracing.com/wp-content/uploads/2025/03/Ligier-JS-P320-V2.pdf) — display matches F8 value, except zero displays OFF.
