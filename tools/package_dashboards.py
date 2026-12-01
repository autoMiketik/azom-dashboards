#!/usr/bin/env python3
"""Build and verify the upload-ready MOZA dashboard archive."""

from __future__ import annotations

import argparse
import sys
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
ARCHIVE = ROOT / "dashboards/MOZA-CS-KS-Pro-Dashboards.zip"
MEMBERS = {
    "01-race.mzdash": ROOT / "dashboards/exports/01-race.mzdash",
    "02-settings.mzdash": ROOT / "dashboards/exports/02-settings.mzdash",
    "03-qualy.mzdash": ROOT / "dashboards/exports/03-qualy.mzdash",
    "README.md": ROOT / "dashboards/INSTALL.md",
    "bindings.csv": ROOT / "dashboards/bindings.csv",
    "setting-change-notice.js": ROOT / "dashboards/setting-change-notice.js",
    "dashboard-preview.png": ROOT / "docs/mockups/dashboard-preview.png",
    "JavascriptExtensions/MozaDash.js": ROOT / "dashboards/JavascriptExtensions/MozaDash.js",
    "JavascriptExtensions/MozaDashConfig.js": ROOT / "dashboards/JavascriptExtensions/MozaDashConfig.js",
}


def check_archive() -> bool:
    """Check ZIP integrity, its exact member list, and every member's source bytes."""
    try:
        with zipfile.ZipFile(ARCHIVE) as archive:
            bad_member = archive.testzip()
            if bad_member is not None:
                print(f"Corrupt ZIP member: {bad_member}", file=sys.stderr)
                return False
            actual = set(archive.namelist())
            expected = set(MEMBERS)
            if actual != expected:
                print(f"ZIP members differ; missing={sorted(expected - actual)}, extra={sorted(actual - expected)}",
                      file=sys.stderr)
                return False
            for name, source in MEMBERS.items():
                if archive.read(name) != source.read_bytes():
                    print(f"ZIP member is out of date: {name}", file=sys.stderr)
                    return False
    except (OSError, zipfile.BadZipFile) as error:
        print(f"Unable to check {ARCHIVE}: {error}", file=sys.stderr)
        return False
    print(f"Dashboard package is valid: {ARCHIVE}")
    return True


def build_archive() -> None:
    """Write the dashboard archive from the current repository files."""
    with zipfile.ZipFile(ARCHIVE, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, source in MEMBERS.items():
            archive.write(source, name)
    print(f"Built dashboard package: {ARCHIVE}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the existing archive without writing")
    args = parser.parse_args()
    if args.check:
        return 0 if check_archive() else 1
    build_archive()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
