#!/usr/bin/env python3
"""Build the iRacing wheel profile with self-contained MOZA JavaScript formulas."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
REFERENCE = ROOT / "docs/IRacing - iRacing.shmozawheel"
PROFILE = ROOT / "dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel"
MOZA_DASH = ROOT / "dashboards/JavascriptExtensions/MozaDash.js"
MOZA_CONFIG = ROOT / "dashboards/JavascriptExtensions/MozaDashConfig.js"
PROFILE_ID = "fd3972b6-c10d-48df-8f60-366be4f921e9"

SHIFT_LIGHT_FORMULA = (
    "if([DataCorePlugin.GameData.CarSettings_RPMShiftLight2] > 0 and "
    "[DataCorePlugin.GameData.Gear] > 0 and "
    "[DataCorePlugin.GameData.Gear] < "
    "[DataCorePlugin.GameData.CarSettings_MaxGears], 1, 0)"
)
GAP_AHEAD_FORMULA = (
    'js:var gap = $prop("PersistantTrackerPlugin.DriverAhead_00_Gap"); '
    'return $prop("PersistantTrackerPlugin.DriverAhead_00_Name") && '
    'gap != null && gap !== "" && isFinite(Number(gap)) '
    '? 1 + Math.abs(Number(gap)) : 0;'
)
GAP_BEHIND_FORMULA = (
    'js:var gap = $prop("PersistantTrackerPlugin.DriverBehind_00_Gap"); '
    'return $prop("PersistantTrackerPlugin.DriverBehind_00_Name") && '
    'gap != null && gap !== "" && isFinite(Number(gap)) '
    '? 1 + Math.abs(Number(gap)) : 0;'
)


def inline_moza_formula(function_name: str) -> str:
    """Return a self-contained AZOM JavaScript formula for one library call."""
    if function_name not in {"settingNotice", "settingsFrame", "sessionHeader"}:
        raise ValueError(f"Unsupported MOZA formula function: {function_name}")
    library = MOZA_DASH.read_text(encoding="utf-8").rstrip()
    config = MOZA_CONFIG.read_text(encoding="utf-8").rstrip()
    return (
        "js:return (function(root, $prop) {\n"
        + library
        + "\n"
        + config
        + f"\nreturn MozaDash.{function_name}(root, $prop);\n"
        + "})(root, $prop);"
    )


def build_profile() -> dict[str, object]:
    """Adapt the supplied iRacing profile and leave wheel settings untouched."""
    profile = json.loads(REFERENCE.read_text(encoding="utf-8"))
    profile["Name"] = "iRacing - MOZA Dashboards"
    profile["ProfileId"] = PROFILE_ID

    for key in (
        "WheelTelemetryMode", "WheelKnobLedMode", "WheelButtonsLedMode",
        "WheelRpmBrightness", "WheelButtonsBrightness", "WheelFlagsBrightness",
        "WheelESRpmBrightness", "WheelRpmIndicatorMode", "WheelRpmDisplayMode",
        "WheelPaddlesMode", "WheelClutchPoint", "WheelKnobMode", "WheelStickMode",
        "WheelKnobRingBrightness", "WheelKnobStaticTimeoutMs",
        "DashDisplayBrightness", "DashDisplayStandbyMin", "DashDisplayRotation",
    ):
        profile[key] = -1
    for key in (
        "WheelKnobSignalModes", "WheelRpmColors", "WheelRpmBlinkColors",
        "WheelButtonColors", "WheelButtonDefaultDuringTelemetry", "WheelFlagColors",
        "WheelIdleColor", "WheelESRpmColors", "WheelKnobPrimaryColors",
        "WheelKnobRingColors", "WheelKnobDefaultDuringTelemetry",
    ):
        profile[key] = None

    session_header = inline_moza_formula("sessionHeader")
    frame = inline_moza_formula("settingsFrame")
    profile["ChannelMappings"] = {
        "wheel:MOZA Race": {
            "v1/gameData/CarModel": frame,
            "v1/gameData/FuelLaps": "DataCorePlugin.Computed.Fuel_RemainingLaps",
            "v1/gameData/FuelConsumeLap": "DataCorePlugin.Computed.Fuel_LitersPerLap",
            "v1/gameData/CarSettings_RPMShiftLight2": SHIFT_LIGHT_FORMULA,
            "v1/gameData/TimeGapCarAhead": GAP_AHEAD_FORMULA,
            "v1/gameData/TimeGapCarBehind": GAP_BEHIND_FORMULA,
            "v1/gameData/SessionTypeName": session_header,
        },
        "wheel:MOZA Settings": {
            "v1/gameData/CarModel": frame,
            "v1/gameData/TimeGapCarAhead": GAP_AHEAD_FORMULA,
            "v1/gameData/TimeGapCarBehind": GAP_BEHIND_FORMULA,
            "v1/gameData/SessionTypeName": session_header,
        },
        "wheel:MOZA Qualy": {
            "v1/gameData/CarModel": frame,
            "v1/gameData/FuelLaps": "DataCorePlugin.Computed.Fuel_RemainingLaps",
            "v1/gameData/EstimatedLapTime": (
                "PersistantTrackerPlugin.EstimatedLapTime_SessionBestBasedSimhub"
            ),
            "v1/gameData/CarSettings_RPMShiftLight2": SHIFT_LIGHT_FORMULA,
            "v1/gameData/TimeGapCarAhead": GAP_AHEAD_FORMULA,
            "v1/gameData/TimeGapCarBehind": GAP_BEHIND_FORMULA,
            "v1/gameData/SessionTypeName": session_header,
        },
    }
    return profile


def profile_bytes() -> bytes:
    """Serialize the package profile with stable indentation and a final newline."""
    return (json.dumps(build_profile(), indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def write_profile() -> None:
    """Write the generated profile used by the dashboard package."""
    PROFILE.parent.mkdir(parents=True, exist_ok=True)
    PROFILE.write_bytes(profile_bytes())
    print(f"Built mapping profile: {PROFILE}")


def check_profile() -> bool:
    """Check that the committed profile matches its reference and JS sources."""
    try:
        actual = PROFILE.read_bytes()
        expected = profile_bytes()
    except (OSError, json.JSONDecodeError) as error:
        print(f"Unable to validate mapping profile: {error}", file=sys.stderr)
        return False
    if actual != expected:
        print(f"Mapping profile is out of date: {PROFILE}", file=sys.stderr)
        return False
    print(f"Mapping profile is current: {PROFILE}")
    return True


def main() -> int:
    """Build the profile or validate it without writing."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the profile without writing")
    args = parser.parse_args()
    if args.check:
        return 0 if check_profile() else 1
    write_profile()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
