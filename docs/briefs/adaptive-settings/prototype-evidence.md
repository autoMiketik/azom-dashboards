# Catalog prototype adjustments

Produce `telemetry/prototype-adjustments.csv` as the source record for the adaptive profile library. Use the repository telemetry catalogs first, then primary iRacing manuals, release notes, active car identifiers, and published telemetry captures when helpful. The F8 In-Car Adjustments Black Box is the reference for adjustments that take effect while driving. Garage values and pit-only controls can explain why a candidate was excluded.

Use the columns `car,car_id,control,simhub_property,unit,evidence,source,observed_value,notes`. Use one row per candidate, excluded control, or model whose available controls remain unknown. Cite a direct HTTPS source for every row, identify the iRacing build or catalog version where known, and record alternate sources or the relevant native SDK field in notes. Keep `car_id`, exact SimHub paths, values, and units empty where evidence has yet to establish them. Use `recorded sample` and `live SimHub` only for matching observed data. For genuine live evidence include simulator, car, session, SimHub and AZOM versions, and the observed before and after values in notes. Keep hardware, replay, and source evidence distinct.

## Coverage

- Cover Audi R18 and Porsche 919 (LMP1), Dallara P217 and HPD ARX-01c (LMP2), Ligier JS P320 (LMP3), and Aston Martin Valkyrie AMR-LMH, Acura ARX-06, BMW M Hybrid V8, Cadillac V-Series.R, Ferrari 499P, and Porsche 963 (GTP/Hypercar). Add exact identifiers and documented controls where available. A car with missing evidence still needs an explicit record.
- Prioritize brake bias, traction control including Gain and Slip, throttle shape, and a driver-selected hybrid deployment mode where supported. Record brake bias target or migration separately if the F8 evidence describes a distinct control. Explain how a recognized zero or signed offset is represented. Treat continuously changing state of charge as status telemetry.
- Check the P217 and Porsche 963 naming explicitly. Both manuals describe Gain and Slip, but their TC numbers differ. A car manual counts as label evidence. The SDK and SimHub mappings need their own evidence. The Valkyrie gets its own non-hybrid profile with only source-backed controls.
- Limit F1 and Indy to conservative shared defaults in the implementation. This task does not require an exhaustive inventory for those classes.

## Starting sources

- The [Black Box guide](https://support.iracing.com/support/solutions/articles/31000167257-black-box-screen-information-and-controls), [car manuals](https://www.iracing.com/resources/user-manuals/), and [active car filepaths](https://support.iracing.com/support/solutions/articles/31000172625-filepath-for-active-iracing-cars).
- [Ligier JS P320](https://s100.iracing.com/wp-content/uploads/2023/07/Ligier-JS-P320-Manual-V2.pdf), [Dallara P217](https://s100.iracing.com/wp-content/uploads/2025/03/UM-Dallara-P217-LMP2-V2.pdf), and [Porsche 963](https://s100.iracing.com/wp-content/uploads/2025/03/Porsche-963-GTP-V2.pdf).
- [Audi R18 and Porsche 919 hybrid notes](https://support.iracing.com/support/solutions/articles/31000159688-2021-season-2-release-notes-2021-03-09-01) and the [Valkyrie car page](https://www.iracing.com/cars/aston-martin-valkyrie-amr-lmh/).
- `telemetry/README.md`, `telemetry/simhub.csv`, and `telemetry/iracing.csv` for current repository evidence and exact mapping conventions.

Run the CSV schema and coverage check in the manifest and `git diff --check`. Report coverage and evidence gaps. The orchestrator can proceed with documented gaps and conservative defaults. Keep downloads and private captures out of the commit.
