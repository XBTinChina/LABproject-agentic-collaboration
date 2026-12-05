"""Cross-runtime tests: execute web/studio-engine.js and run its exported study JSON in Python."""
import csv
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine import condition_act_count, replay_metrics, run_pair, run_study, validate_pack

JSC = Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc")
NODE = os.environ.get("NODE") or shutil.which("node")
JS_ENGINE_AVAILABLE = bool(NODE or JSC.is_file())


def run_studio_js(snippet):
    """Run a JS expression with SE = StudioEngine using Node.js or macOS JavaScriptCore."""
    engine_path = ROOT / "web" / "studio-engine.js"
    if NODE:
        script = f"const SE = require({json.dumps(str(engine_path))});\n{snippet}\n"
        proc = subprocess.run([NODE, "-e", script], capture_output=True, text=True, check=True, cwd=ROOT)
        return proc.stdout
    # JavaScriptCore fallback (macOS built-in)
    wrapper = (
        "var window = {}; var module = {exports: {}};\n"
        + engine_path.read_text(encoding="utf-8")
        + "\nconst SE = module.exports;\n"
        + "const console = { log: print };\n"
        + snippet
    )
    proc = subprocess.run([str(JSC), "-e", wrapper], capture_output=True, text=True, check=True, cwd=ROOT)
    return proc.stdout


@unittest.skipUnless(JS_ENGINE_AVAILABLE, "Requires Node.js or macOS JavaScriptCore")
class StudioCompilerEndToEndTests(unittest.TestCase):
    def test_starter_studio_study_runs_pair_and_matches_open_routed(self):
        out = run_studio_js("console.log(JSON.stringify(SE.compileStudio(SE.studioExample(), 'starter_test')));")
        pack = json.loads(out)
        validate_pack(pack)
        self.assertEqual(list(pack["conditions"]), ["open", "routed"])
        runs = run_pair(pack, "case_1", ["open", "routed"])
        self.assertEqual(len(runs), 2)
        for run in runs:
            self.assertEqual(run["status"], "complete")
            self.assertEqual(run["metrics"], replay_metrics(pack, "case_1", run["condition"], run["events"]))
            self.assertIn("group_choice", run["metrics"])
            self.assertIn("final_disagreement", run["metrics"])
            self.assertIn("opinion_shift_rate", run["metrics"])
            self.assertIn("aligned_with_coordinator", run["metrics"])
            actual_acts = sum(1 for e in run["events"] if e["kind"] == "act")
            self.assertEqual(condition_act_count(pack, run["condition"]), actual_acts)

    def test_all_twelve_presets_validate_and_execute_in_python_engine(self):
        js = """
        const base = SE.studioExample();
        const roles = [
          ...base.roles,
          {name: 'Critic', type: 'critic', brief: 'Challenge flaws.', private: ''},
          {name: 'Judge', type: 'judge', brief: 'Adjudicate arguments.', private: ''}
        ];
        const packs = SE.PRESETS.map(p => {
          const cond = SE.makeConditionFromPreset(p.id, p.id, p.name, roles.length, [0,1,2,3,4], roles);
          return SE.compileStudio({...base, roles, conditions: [cond]}, 'preset_' + p.id);
        });
        console.log(JSON.stringify(packs));
        """
        packs = json.loads(run_studio_js(js))
        self.assertEqual(len(packs), 12)
        for pack in packs:
            cid = next(iter(pack["conditions"]))
            with self.subTest(preset=cid):
                validate_pack(pack)
                run = run_study(pack, "case_1", cid)
                self.assertEqual(run["status"], "complete")
                self.assertEqual(run["metrics"], replay_metrics(pack, "case_1", cid, run["events"]))
                actual_acts = sum(1 for e in run["events"] if e["kind"] == "act")
                self.assertEqual(condition_act_count(pack, cid), actual_acts)

    def test_four_condition_variable_roles_atlas_anonymous_veto_and_cli_harness(self):
        js = """
        const base = SE.studioExample();
        const roles = [
          ...base.roles,
          {name: 'Red Critic', type: 'critic', brief: 'Challenge assumptions.', private: 'Overtime surcharge applies.'},
          {name: 'External Auditor', type: 'member', brief: 'Verify compliance.', private: 'Fire exit audit passed.'}
        ];
        // Cond 1: 3-role open with plurality vote
        const c1 = SE.makeConditionFromPreset('open_committee', 'open3', 'Open 3-role', 5, [0,1,2], roles);
        c1.rule = 'vote';
        // Cond 2: 5-role Atlas Y-network (g5-001d) with strict majority
        const y5 = SE.decodeAtlasCode('g5-001d');
        const c2 = SE.makeConditionFromPreset('hub_spoke', 'atlas_y5', 'Atlas Y-5', 5, [0,1,2,3,4], roles);
        c2.edges = y5.matrix;
        c2.atlasCode = y5.code;
        c2.rule = 'majority';
        // Cond 3: 4-role Anonymous Delphi with unanimity
        const c3 = SE.makeConditionFromPreset('delphi_anonymous', 'delphi4', 'Delphi 4-role', 5, [0,1,2,3], roles);
        c3.rule = 'unanimity';
        // Cond 4: 4-role Sequential Chain with Red Critic veto
        const c4 = SE.makeConditionFromPreset('sequential_chain', 'chain_veto', 'Chain + Veto', 5, [0,1,2,3], roles);
        c4.rule = 'veto';
        c4.vetoHolders = [3];

        const pack = SE.compileStudio({...base, roles, conditions: [c1, c2, c3, c4]}, 'four_cond_e2e');
        console.log(JSON.stringify(pack));
        """
        pack = json.loads(run_studio_js(js))
        validate_pack(pack)
        self.assertEqual(list(pack["conditions"]), ["open3", "atlas_y5", "delphi4", "chain_veto"])

        # Check anonymous inbox masking in delphi4
        delphi_run = run_study(pack, "case_1", "delphi4")
        self.assertEqual(delphi_run["status"], "complete")
        r2_events = [e for e in delphi_run["events"] if e["kind"] == "act" and "_r2_" in e["step"]]
        self.assertTrue(r2_events)
        for ev in r2_events:
            peer_msgs = [m for m in ev["observation"]["inbox"] if m["sender"] not in {"environment", ev["actor"]}]
            self.assertTrue(peer_msgs)
            self.assertTrue(all(m["sender"] == "anonymous" for m in peer_msgs))

        # Check sequential propagation in chain_veto (1 sequential round carries 0 -> 1 -> 2 -> 3)
        chain_run = run_study(pack, "case_1", "chain_veto")
        self.assertEqual(chain_run["status"], "complete")
        chain_acts = [e for e in chain_run["events"] if e["kind"] == "act" and "_r1_" in e["step"]]
        self.assertEqual(len(chain_acts), 4)
        # Last speaker in sequential chain receives predecessor's round-1 message immediately
        self.assertGreater(len(chain_acts[-1]["observation"]["inbox"]), len(chain_acts[0]["observation"]["inbox"]))

        # Feed exported JSON directly into CLI run.py --all-conditions --repetitions 2 --csv!
        with tempfile.TemporaryDirectory() as tmp:
            study_file = Path(tmp) / "four_cond_e2e.json"
            out_csv = Path(tmp) / "scores.csv"
            study_file.write_text(json.dumps(pack, indent=2), encoding="utf-8")
            subprocess.run(
                [sys.executable, str(ROOT / "run.py"), "--study", str(study_file),
                 "--all-conditions", "--all-cases", "--repetitions", "2", "--csv", str(out_csv)],
                cwd=tmp, capture_output=True, check=True,
            )
            rows = list(csv.DictReader(out_csv.read_text(encoding="utf-8").splitlines()))
        self.assertEqual(len(rows), 8)  # 4 conditions * 1 case * 2 reps
        self.assertEqual({r["condition"] for r in rows}, {"open3", "atlas_y5", "delphi4", "chain_veto"})
        self.assertTrue(all(r["status"] == "complete" for r in rows))


if __name__ == "__main__":
    unittest.main()
