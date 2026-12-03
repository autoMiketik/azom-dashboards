#!/usr/bin/env python3
"""Build the AZOM wheel and master channel profiles."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
REFERENCE = ROOT / "docs/IRacing - iRacing.shmozawheel"
PROFILE = ROOT / "dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel"
MASTER_REFERENCE = ROOT / "docs/Any Game - Default.shmozachannels"
MASTER_PROFILE = ROOT / "dashboards/profiles/iRacing-MOZA-Channels.shmozachannels"
MOZA_DASH = ROOT / "dashboards/JavascriptExtensions/MozaDash.js"
MOZA_CONFIG = ROOT / "dashboards/JavascriptExtensions/MozaDashConfig.js"
PROFILE_ID = "fd3972b6-c10d-48df-8f60-366be4f921e9"
MASTER_PROFILE_ID = "9ff753c0-6022-444a-84c1-90d92970248d"
SHIFT_LIGHT_CHANNEL = "v1/gameData/CarSettings_CurrentDisplayedRPMPercent"

SHIFT_LIGHT_FORMULA = (
    "if([DataCorePlugin.GameData.CarSettings_RPMShiftLight2] > 0 and "
    "[DataCorePlugin.GameData.Gear] > 0 and "
    "[DataCorePlugin.GameData.Gear] < "
    "[DataCorePlugin.GameData.CarSettings_MaxGears], 100, 0)"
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
            "v1/gameData/FuelLaps": "DataCorePlugin.Computed.Fuel_RemainingLaps",
            "v1/gameData/FuelConsumeLap": "DataCorePlugin.Computed.Fuel_LitersPerLap",
            SHIFT_LIGHT_CHANNEL: SHIFT_LIGHT_FORMULA,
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
            "v1/gameData/FuelLaps": "DataCorePlugin.Computed.Fuel_RemainingLaps",
            "v1/gameData/EstimatedLapTime": (
                "PersistantTrackerPlugin.EstimatedLapTime_SessionBestBasedSimhub"
            ),
            SHIFT_LIGHT_CHANNEL: SHIFT_LIGHT_FORMULA,
            "v1/gameData/TimeGapCarAhead": GAP_AHEAD_FORMULA,
            "v1/gameData/TimeGapCarBehind": GAP_BEHIND_FORMULA,
            "v1/gameData/SessionTypeName": session_header,
        },
    }
    return profile


def profile_files() -> dict[Path, bytes]:
    """Build both profiles from one set of dashboard formulas."""
    wheel = build_profile()
    master = json.loads(MASTER_REFERENCE.read_text(encoding="utf-8-sig"))
    mappings = {}
    for dashboard in wheel["ChannelMappings"].values():
        for channel, formula in dashboard.items():
            if mappings.setdefault(channel, formula) != formula:
                raise ValueError(f"Conflicting master defaults for {channel}")
    master.update(
        Name="iRacing - MOZA Dashboard Channels",
        ProfileId=MASTER_PROFILE_ID,
        GameCode=wheel["GameCode"],
        Mappings=mappings,
    )
    return {
        path: (json.dumps(profile, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
        for path, profile in ((PROFILE, wheel), (MASTER_PROFILE, master))
    }


def write_profile() -> None:
    """Write the generated profile used by the dashboard package."""
    for path, content in profile_files().items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        print(f"Built mapping profile: {path}")


def check_profile() -> bool:
    """Check that the committed profile matches its reference and JS sources."""
    try:
        for path, expected in profile_files().items():
            if path.read_bytes() != expected:
                print(f"Mapping profile is out of date: {path}", file=sys.stderr)
                return False
            print(f"Mapping profile is current: {path}")
    except (OSError, ValueError) as error:
        print(f"Unable to validate mapping profile: {error}", file=sys.stderr)
        return False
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
