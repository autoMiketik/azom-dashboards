# Implementation status

## Current restart point

The profile builder embeds the Settings and notice helpers, removing their runtime dependence on
the global-extension selector. Formula, package, layout, and JavaScript checks pass; AZOM import
is unverified. On Windows, import on CS Pro and KS Pro, verify formulas with global extensions off,
then record profile persistence, live telemetry, replay, and wheel results in `docs/verification.md`.
