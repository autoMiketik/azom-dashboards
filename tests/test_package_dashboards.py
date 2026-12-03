"""Regression tests for the dashboard archive checker."""

from __future__ import annotations

import contextlib
import importlib.util
import io
import json
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("package_dashboards", ROOT / "tools/package_dashboards.py")
package_dashboards = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(package_dashboards)


class PackageDashboardTests(unittest.TestCase):
    def test_master_profile_covers_all_custom_dashboard_channels(self) -> None:
        profile = json.loads(package_dashboards.MASTER_PROFILE.read_text(encoding="utf-8"))
        wheel_path = ROOT / "dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel"
        wheel = json.loads(wheel_path.read_text(encoding="utf-8"))
        mappings = profile["Mappings"]
        self.assertEqual(profile["GameCode"], wheel["GameCode"])
        self.assertNotEqual(profile["ProfileId"], wheel["ProfileId"])
        self.assertEqual(mappings, {
            url: formula for dashboard in wheel["ChannelMappings"].values()
            for url, formula in dashboard.items()
        })
        self.assertTrue(mappings["v1/gameData/SessionTypeName"].startswith("js:"))
        self.assertTrue(mappings["v1/gameData/CarModel"].startswith("js:"))
        shift_channel = "v1/gameData/CarSettings_CurrentDisplayedRPMPercent"
        self.assertTrue(mappings[shift_channel].startswith("if("))
        for name in ("01-race", "03-qualy"):
            layout = json.loads((ROOT / "dashboards/exports" / f"{name}.mzdash").read_text())
            gear = next(widget for widget in layout["children"][0]["children"] if widget["name"] == "Gear")
            self.assertEqual(gear["binding"]["text.fontColor"]["methods"][0],
                             f'Telemetry.get("{shift_channel}").value')

    def test_settings_profile_includes_race_and_qualy_gap_formulas(self) -> None:
        profile_path = ROOT / "dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel"
        profile = json.loads(profile_path.read_text(encoding="utf-8"))
        mappings = profile["ChannelMappings"]
        settings = mappings["wheel:MOZA Settings"]
        race = mappings["wheel:MOZA Race"]
        qualy = mappings["wheel:MOZA Qualy"]

        for channel in ("v1/gameData/TimeGapCarAhead", "v1/gameData/TimeGapCarBehind"):
            with self.subTest(channel=channel):
                self.assertIn(channel, settings)
                self.assertTrue(settings[channel].startswith("js:"))
                self.assertEqual(settings[channel], race[channel])
                self.assertEqual(settings[channel], qualy[channel])

    def test_session_channel_mapping_transports_profile_header_and_notices(self) -> None:
        profile_path = ROOT / "dashboards/profiles/iRacing-MOZA-Dashboards.shmozawheel"
        mappings = json.loads(profile_path.read_text(encoding="utf-8"))["ChannelMappings"]
        formulas = [mappings[f"wheel:MOZA {name}"]["v1/gameData/SessionTypeName"]
                    for name in ("Race", "Settings", "Qualy")]
        self.assertEqual(formulas[0], formulas[1])
        self.assertEqual(formulas[0], formulas[2])
        self.assertIn("sessionHeader(root, $prop)", formulas[0])
        self.assertIn("settingNotice(root, prop, now)", formulas[0])
        self.assertIn("CarIdxPosition", formulas[0])

    def test_rejects_duplicate_stale_member_even_when_latest_bytes_match(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            archive_path = Path(directory) / "duplicate.zip"
            duplicated_name = "JavascriptExtensions/MozaDash.js"
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UserWarning)
                with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
                    for name, source in package_dashboards.MEMBERS.items():
                        if name == duplicated_name:
                            archive.writestr(name, b"stale duplicate bytes")
                        archive.write(source, name)

            error_output = io.StringIO()
            with patch.object(package_dashboards, "ARCHIVE", archive_path), contextlib.redirect_stderr(error_output):
                self.assertFalse(package_dashboards.check_archive())
            self.assertIn(duplicated_name, error_output.getvalue())
            self.assertIn("duplicate", error_output.getvalue())


if __name__ == "__main__":
    unittest.main()
