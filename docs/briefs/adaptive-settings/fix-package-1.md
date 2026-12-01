# Resolve final package review findings

The package review found a mismatch between the Brake Bias binding-map description and the existing fail-closed validator, and asked whether the preview PNG should be uploaded.

Disposition:

- The library scales only positive fractions (`0 < value <= 1`) and renders only plausible `10–90%` front-bias values. Zero, negative, and out-of-range readings are unavailable. An offline VM probe with `-0.5` returned `MS1` and no notice. The binding map now states this behavior; sign, scale, and sentinel remain for live comparison with SimHub and the cockpit.
- `dashboard-preview.png` is a local design reference contained in the package. The install guide says to view it from the extracted package and not upload it to AZOM or MOZA Dashboard Studio.

The ZIP was rebuilt and independently reviewed. Windows SimHub/AZOM, live telemetry, replay, cockpit, and wheel results remain post-delivery checks.
