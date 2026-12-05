"""Check provenance on a CLI run of an existing, unversioned study definition."""
import csv
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from workbench_version import WORKBENCH_COMMIT, checkout_commit


class ReleaseVersionTests(unittest.TestCase):
    def test_scripted_cli_reports_the_runner_version_and_preserves_the_input(self):
        version = (ROOT / "VERSION").read_text(encoding="ascii").strip()
        study = ROOT / "studies" / "xinyi_supplier.json"
        command = [sys.executable, str(ROOT / "run.py")]
        with tempfile.TemporaryDirectory() as temp:
            shown = subprocess.check_output([*command, "--version"], cwd=temp, text=True)
            self.assertEqual(shown.strip(), version)
            output = Path(temp) / "run.json"
            subprocess.run([*command, "--study", str(study), "--first-pair", "--output", str(output)],
                           cwd=temp, capture_output=True, check=True)
            bundle = json.loads(output.read_text(encoding="utf-8"))
        self.assertEqual(bundle["workbench_version"], version)
        self.assertEqual(bundle["workbench_commit"], WORKBENCH_COMMIT)
        self.assertEqual(bundle["study_definition"], json.loads(study.read_text(encoding="utf-8")))
        self.assertEqual(len(bundle["runs"]), 2)

    def test_archive_and_unavailable_git_leave_revision_unknown(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            with patch("workbench_version.subprocess.run") as git:
                self.assertIsNone(checkout_commit(root))
                git.assert_not_called()
            (root / ".git").mkdir()
            with patch("workbench_version.subprocess.run", side_effect=FileNotFoundError):
                self.assertIsNone(checkout_commit(root))
            with patch("workbench_version.subprocess.run") as git:
                git.return_value.stdout = b"HEAD\n"
                self.assertIsNone(checkout_commit(root))
                git.return_value.stdout = b"a" * 40 + b"\n"
                self.assertEqual(checkout_commit(root), "a" * 40)

    def test_cli_batch_all_cases_repetitions_and_csv(self):
        version = (ROOT / "VERSION").read_text(encoding="ascii").strip()
        study_path = ROOT / "studies" / "xinyi_supplier.json"
        study = json.loads(study_path.read_text(encoding="utf-8"))
        command = [sys.executable, str(ROOT / "run.py")]
        with tempfile.TemporaryDirectory() as temp:
            out_json = Path(temp) / "batch.json"
            out_csv = Path(temp) / "batch.csv"
            subprocess.run(
                [*command, "--study", str(study_path), "--all-cases", "--all-conditions",
                 "--repetitions", "2", "--output", str(out_json), "--csv", str(out_csv)],
                cwd=temp, capture_output=True, check=True,
            )
            bundle = json.loads(out_json.read_text(encoding="utf-8"))
            rows = list(csv.DictReader(out_csv.read_text(encoding="utf-8").splitlines()))
        expected_n = len(study["cases"]) * len(study["conditions"]) * 2
        self.assertEqual(len(bundle["runs"]), expected_n)
        self.assertEqual(len(rows), expected_n)
        self.assertEqual({r["repetition"] for r in rows}, {"1", "2"})
        self.assertEqual({r["workbench_version"] for r in rows}, {version})
        self.assertIn("corrected_mistaken_preference", rows[0])
