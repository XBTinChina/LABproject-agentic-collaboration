"""Run the real browser study compiler and exercise its product with the common engine."""
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine import replay_metrics, run_pair, run_study, validate_pack


NODE = os.environ.get("NODE") or shutil.which("node")
COMPILE = """const builder = require('./web/builder.js');
const overrides = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
console.log(JSON.stringify(builder.compile({...builder.example(), ...overrides}, 'test_committee')));
"""


@unittest.skipUnless(NODE, "Node.js is used to run the browser compiler for these tests")
class DiscussionBuilderTests(unittest.TestCase):
    def compile_pack(self, **edits):
        build = subprocess.run(
            [NODE, "-e", COMPILE], input=json.dumps(edits), encoding="utf-8", cwd=ROOT,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
        )
        pack = json.loads(build.stdout)
        validate_pack(pack)
        return pack

    def test_matching_rounds_deliver_only_after_every_member_has_written(self):
        pack = self.compile_pack()
        teams = list(pack["roles"])
        leader, finance, access = teams
        open_run, via = run_pair(pack, "case_1", ["open", "routed"])
        for run in [open_run, via]:
            self.assertEqual(run["status"], "complete")
            self.assertEqual(replay_metrics(pack, "case_1", run["condition"], run["events"]), run["metrics"])
            events = {e["step"]: e for e in run["events"]}
            for who in teams:
                opening = events["r1_write_" + who]["observation"]
                self.assertEqual(opening["inbox"], [])
                self.assertNotIn("expected", opening)
                self.assertLess(events["r1_write_" + who]["index"], events["r1_share_" + leader]["index"])
            later = events["r2_write_" + finance]
            self.assertEqual("r1_share_" + access in later["visible_steps"], run["condition"] == "open")
            self.assertIn("r1_share_" + leader, later["visible_steps"])
            self.assertNotIn("r2_share_" + leader, later["visible_steps"])
        self.assertEqual(via["shared_prefix_steps"], len(teams))

    def test_leader_can_relay_a_members_fact_in_the_next_round(self):
        pack = self.compile_pack()
        leader, finance, access = list(pack["roles"])
        marker = "The audit reference is PINE-991."
        pack["cases"][0]["private"][finance] = marker

        def member(obs):
            has_evidence = marker in obs["private"] or any(marker in m["text"] for m in obs["inbox"])
            return {"value": obs["options"][0], "text": marker if has_evidence else "I need more detail."}

        run = run_study(pack, "case_1", "routed", "custom", policy=member)
        events = {e["step"]: e for e in run["events"]}
        self.assertNotIn(marker, json.dumps(events["r2_write_" + access]["observation"]))
        self.assertIn(marker, events["r2_share_" + leader]["text"])
        self.assertIn(access, events["r2_share_" + leader]["recipients"])

    def test_ballots_stay_private_and_ties_use_declared_rules(self):
        pack = self.compile_pack(rule="vote", rounds=1)
        options = ["Library hall", "Riverside centre", "Studio annex"]
        # One vote per option. The leader's ballot resolves the three-way tie.
        def policy(obs):
            return {"value": options[list(pack["roles"]).index(obs["role"])], "text": "My recommendation."}
        run = run_study(pack, "case_1", "open", "custom", policy=policy)
        self.assertEqual(run["metrics"]["group_choice"], options[0])
        self.assertFalse(run["metrics"]["matched_answer_key"])
        for e in run["events"]:
            if e["step"].startswith("vote_"):
                self.assertEqual(e["recipients"], [])
                self.assertFalse(any(step.startswith("vote_") for step in e["visible_steps"]))
        # Two votes each for the non-leader options and one vote for the leader's option.
        data = [{"name": str(i), "brief": "Debate one option.", "private": ""} for i in range(5)]
        pack = self.compile_pack(roles=data, rule="vote", rounds=1, answer="")
        ballots = dict(zip(pack["roles"], [options[0], options[2], options[1], options[2], options[1]]))
        def tied(obs):
            return {"value": ballots[obs["role"]], "text": "Ballot."}
        result = run_study(pack, "case_1", "open", "custom", policy=tied)
        self.assertEqual(result["metrics"], {"group_choice": options[1]})
        self.assertEqual(replay_metrics(pack, "case_1", "open", result["events"]), result["metrics"])

    def test_custom_role_names_choices_and_single_condition(self):
        roles = [{"name": "主任", "brief": "接收独立意见。", "private": ""},
                 {"name": "财务", "brief": "核对价格。", "private": "报价已经更新。"}]
        pack = self.compile_pack(roles=roles, context="校内活动", task="选择会场", options=["甲", "乙"],
                                 answer="乙", routing="open", leader=1, rounds=3)
        self.assertEqual(list(pack["conditions"]), ["open"])
        result = run_study(pack, "case_1", "open")
        self.assertEqual(result["status"], "complete")
        self.assertEqual(result["metrics"]["group_choice"], "乙")
        self.assertTrue(result["metrics"]["matched_answer_key"])


if __name__ == "__main__":
    unittest.main()
