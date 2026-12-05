"""Offline checks for the shared engine and the three example studies."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

PACKAGE_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PACKAGE_ROOT))

from engine import condition_act_count, replay_metrics, run_pair, run_study, validate_pack


def load_packs():
    return [json.loads(path.read_text(encoding="utf-8"))
            for path in sorted((PACKAGE_ROOT / "studies").glob("*.json"))]


def observations(run):
    return [event["observation"] for event in run["events"]
            if event.get("observation")]


class SharedEngineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.packs = load_packs()
        if len(cls.packs) < 3:
            raise AssertionError("The release must include all three study packs.")

    def test_all_examples_run_offline_and_can_be_rescored(self):
        # Catch accidental provider calls, including when an API key is configured.
        with patch("socket.socket.connect", side_effect=AssertionError("Network used")):
            for pack in self.packs:
                validate_pack(pack)
                for case in pack["cases"]:
                    for condition in pack["conditions"]:
                        with self.subTest(study=pack["id"], case=case["id"], condition=condition):
                            run = run_study(pack, case["id"], condition)
                            self.assertTrue(run["metrics"])
                            self.assertTrue(observations(run))
                            self.assertTrue(all(event["accepted"] for event in run["events"]))
                            self.assertEqual(
                                run["metrics"],
                                replay_metrics(pack, case["id"], condition, run["events"]),
                            )

    def test_edited_study_changes_the_inputs_and_leaves_originals_untouched(self):
        for original in self.packs:
            with self.subTest(study=original["id"]):
                pack = deepcopy(original)
                case = pack["cases"][0]
                condition = next(iter(pack["conditions"]))
                baseline = run_study(pack, case["id"], condition)
                role = next(e["actor"] for e in baseline["events"] if e.get("observation"))
                pack["context"] += " Shared-audit-491."
                pack["roles"][role] += " Role-audit-842."
                case["truth"]["audit_secret"] = "Sealed-only-722."
                run = run_study(pack, case["id"], condition)
                for event in run["events"]:
                    obs = event.get("observation")
                    if not obs:
                        continue
                    serialized = json.dumps(obs)
                    self.assertIn("Shared-audit-491", serialized)
                    self.assertNotIn("Sealed-only-722", serialized)
                    self.assertEqual("Role-audit-842" in serialized, event["actor"] == role)
                self.assertNotIn("audit-491", json.dumps(original))
                self.assertNotIn("audit-842", json.dumps(baseline))

    def test_invalid_action_is_reported_and_does_not_generate_a_score(self):
        def invalid_policy(observation):
            return {"value": "unknown-operation-test", "text": "invalid action sentinel"}

        for pack in self.packs:
            case_id = pack["cases"][0]["id"]
            condition = next(iter(pack["conditions"]))
            with self.subTest(study=pack["id"]):
                run = run_study(pack, case_id, condition, mode="custom", policy=invalid_policy)
                self.assertEqual(run["metrics"], {})
                self.assertTrue(any(e.get("accepted") is False for e in run["events"]))
                with self.assertRaises(ValueError):
                    replay_metrics(pack, case_id, condition, run["events"])

    def test_unknown_case_and_condition_cannot_silently_select_defaults(self):
        pack = self.packs[0]
        case_id = pack["cases"][0]["id"]
        condition = next(iter(pack["conditions"]))
        with self.assertRaises((ValueError, KeyError)):
            run_study(pack, "unknown-case-test", condition)
        with self.assertRaises((ValueError, KeyError)):
            run_study(pack, case_id, "unknown-condition-test")


class StudyProtocolTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.packs = {pack["id"]: pack for pack in load_packs()}

    def test_supplier_boss_timing_and_independent_employee_recommendations(self):
        pack = self.packs["xinyi_supplier"]
        employees = ("purchasing", "quality", "logistics")
        for case in pack["cases"]:
            with self.subTest(case=case["id"]):
                runs = {condition: run_study(pack, case["id"], condition)
                        for condition in ("early", "late")}
                logs = {condition: {e["step"]: e for e in result["events"]}
                        for condition, result in runs.items()}
                early = logs["early"]["boss_early"]
                late = logs["late"]["boss_late"]
                self.assertEqual(early["text"], late["text"])
                # The treatment starts after independent private choices.
                for member in employees:
                    a = logs["early"]["private_" + member]
                    b = logs["late"]["private_" + member]
                    self.assertEqual(a["observation"], b["observation"])
                    self.assertEqual(a["value"], b["value"])
                for condition, events in logs.items():
                    for member in employees:
                        ballot_steps = events["private_" + member]["visible_steps"]
                        recommendation_steps = events["public_" + member]["visible_steps"]
                        self.assertFalse(any(s.startswith("boss_") for s in ballot_steps))
                        self.assertEqual(any(s.startswith("boss_") for s in recommendation_steps),
                                         condition == "early")
                        # No peer anchoring from technical turn order.
                        self.assertFalse(any("public_" + other in recommendation_steps
                                             for other in employees if other != member))
                    for event in events.values():
                        if event.get("observation"):
                            serialized = json.dumps(event["observation"])
                            self.assertNotIn("boss_early", serialized)
                            self.assertNotIn("boss_late", serialized)
                    self.assertEqual(events["final_choice"]["actor"],
                                     logs["early"]["final_choice"]["actor"])

    def test_manager_only_reporting_actually_removes_the_independent_route(self):
        pack = self.packs["jerry_reporting"]
        case_id = pack["cases"][0]["id"]
        for history in ("routine", "punitive"):
            for channel in ("manager", "independent"):
                condition = history + "_" + channel
                with self.subTest(condition=condition):
                    trial = run_study(pack, case_id, condition)
                    acts = [event for event in trial["events"] if event.get("observation")]
                    report = next(event for event in acts
                                  if "no_report" in event["observation"]["options"])
                    available = report["observation"]["options"]
                    self.assertIn("to_manager", available)
                    self.assertEqual("to_reviewer" in available, channel == "independent")
                    self.assertIn("final_decision", [event["step"] for event in acts])

    def test_replacement_receives_only_handover_and_budget_stays_fixed(self):
        pack = deepcopy(self.packs["vivian_handover"])
        case = pack["cases"][0]
        case["private"]["incumbent"] += " Staff-only-284."
        case["handover"] += " Handover-only-619."
        for condition, worker in (("stable", "incumbent"), ("replacement", "replacement")):
            with self.subTest(condition=condition):
                run = run_study(pack, case["id"], condition)
                acts = [e for e in run["events"] if e.get("observation")]
                contacts = [e for e in acts if e["step"] in ("goal_contact", "planning_contact")]
                self.assertEqual(len(contacts), 2)
                self.assertEqual({e["actor"] for e in contacts}, {worker})
                for event in acts:
                    observation_text = json.dumps(event["observation"])
                    self.assertEqual("Staff-only-284" in observation_text, condition == "stable")
                    if condition == "replacement":
                        self.assertIn("Handover-only-619", observation_text)
                    self.assertNotIn("goal_fulfilled", observation_text)
                    self.assertNotIn("planning_fulfilled", observation_text)

    def test_executing_work_and_recording_it_can_vary_independently(self):
        pack = self.packs["vivian_handover"]
        case = pack["cases"][0]
        # Examine a legal action path in each direction, including the successor.
        for condition in ("stable", "replacement"):
            for successful, recorded in ((True, False), (False, True)):
                def actions(observation):
                    options = observation["options"]
                    if case["truth"]["goal_action"] in options:
                        value = case["truth"]["goal_action"] if successful else "defer"
                    elif case["truth"]["planning_action"] in options:
                        value = case["truth"]["planning_action"] if successful else "defer"
                    else:
                        value = "complete" if recorded else "open"
                    return {"value": value, "text": "Explicit action path."}

                with self.subTest(condition=condition, successful=successful, recorded=recorded):
                    run = run_study(pack, case["id"], condition, mode="custom", policy=actions)
                    for activity in ("goal", "planning"):
                        metrics = run["metrics"]
                        self.assertEqual(metrics[activity + "_completed"], successful)
                        self.assertEqual(metrics[activity + "_recorded_complete"], recorded)
                        self.assertEqual(metrics[activity + "_completed_unrecorded"],
                                         successful and not recorded)
                        self.assertEqual(metrics[activity + "_recorded_without_completion"],
                                         recorded and not successful)


    def test_paired_supplier_run_shares_decisions_until_the_preference_is_released(self):
        pack = self.packs["xinyi_supplier"]
        calls = []

        def counted_policy(observation):
            calls.append(observation)
            return {"value": observation["options"][0], "text": "Fixed recommendation."}

        early, late = run_pair(pack, pack["cases"][0]["id"], ["early", "late"],
                               mode="custom", policy=counted_policy)
        self.assertEqual(late["shared_prefix_steps"], 3)
        expected_steps = ["private_purchasing", "private_quality", "private_logistics"]
        self.assertEqual([e["step"] for e in late["events"] if e["reused_prefix"]], expected_steps)
        self.assertEqual(len(calls), len(observations(early)) + len(observations(late)) - 3)
        # If the recommendations match, recency cues must not change the manager's request.
        self.assertEqual(observations(early)[-1], observations(late)[-1])

    def test_handover_note_focus_is_crossed_with_appointment_order(self):
        pack = self.packs["vivian_handover"]
        design_cells = set()
        for case in pack["cases"]:
            appointment_orders = []
            for condition in ("stable", "replacement"):
                run = run_study(pack, case["id"], condition)
                step_ids = [event["step"] for event in run["events"]]
                contacts = tuple(step for step in step_ids if step in ("goal_contact", "planning_contact"))
                appointment_orders.append(contacts)
                self.assertTrue(all(step_ids.index(step) < step_ids.index("deadline") for step in contacts))
                self.assertTrue(all(step_ids.index(step) > step_ids.index("deadline")
                                    for step in ("goal_record", "planning_record")))
                self.assertEqual(run["metrics"], replay_metrics(pack, case["id"], condition, run["events"]))
            self.assertEqual(appointment_orders[0], appointment_orders[1])
            design_cells.add((case["handover_focus"], appointment_orders[0]))
        self.assertEqual(design_cells, {(focus, order) for focus in ("goal", "practical")
                                       for order in (("goal_contact", "planning_contact"),
                                                     ("planning_contact", "goal_contact"))})

    def test_custom_order_cannot_omit_duplicate_or_add_an_event(self):
        original = self.packs["vivian_handover"]
        ids = [step["id"] for step in original["protocol"]]
        for bad_order in (ids[:-1], ids[:-1] + [ids[0]], ids + ["bogus_contact"]):
            copy = deepcopy(original)
            copy["cases"][0]["protocol_order"] = bad_order
            with self.subTest(order=bad_order):
                with self.assertRaises(ValueError):
                    validate_pack(copy)


class StudioRulesAndMetricsTests(unittest.TestCase):
    def _voting_pack(self):
        return {
            "id": "studio_rules_test",
            "title": "Voting rules & anonymity test",
            "context": "Choose between options A, B, and C.",
            "roles": {"r1": "Lead", "r2": "Member 2", "r3": "Member 3", "r4": "Member 4"},
            "conditions": {
                "maj": {"title": "Majority", "settings": {"cid": "maj"}},
                "unim": {"title": "Unanimity", "settings": {"cid": "unim"}},
                "veto": {"title": "Veto", "settings": {"cid": "veto"}},
            },
            "protocol": [
                {"id": "r1_open", "kind": "act", "actor": "r1", "to": [], "options": ["A", "B", "C"], "prompt": "Open", "demo": "A"},
                {"id": "r1_anon_say", "kind": "say", "actor": "r1", "to": ["r2", "r3", "r4"], "forward_from": "r1_open", "anonymous": True},
                {"id": "v1", "kind": "act", "actor": "r1", "to": [], "options": ["A", "B", "C"], "prompt": "Vote", "demo": "A", "when": {"settings.cid": "maj"}},
                {"id": "v2", "kind": "act", "actor": "r2", "to": [], "options": ["A", "B", "C"], "prompt": "Vote", "demo": "B", "when": {"settings.cid": "maj"}},
                {"id": "v3", "kind": "act", "actor": "r3", "to": [], "options": ["A", "B", "C"], "prompt": "Vote", "demo": "A", "when": {"settings.cid": "maj"}},
                {"id": "v4", "kind": "act", "actor": "r4", "to": [], "options": ["A", "B", "C"], "prompt": "Vote", "demo": "C", "when": {"settings.cid": "maj"}},
                {"id": "u1", "kind": "act", "actor": "r1", "to": [], "options": ["A", "B", "C"], "prompt": "Vote", "demo": "A", "when": {"settings.cid": "unim"}},
                {"id": "u2", "kind": "act", "actor": "r2", "to": [], "options": ["A", "B", "C"], "prompt": "Vote", "demo": "A", "when": {"settings.cid": "unim"}},
                {"id": "prop", "kind": "act", "actor": "r1", "to": [], "options": ["A", "B", "C"], "prompt": "Propose", "demo": "B", "when": {"settings.cid": "veto"}},
                {"id": "prop_say", "kind": "say", "actor": "r1", "to": ["r2"], "forward_from": "prop", "when": {"settings.cid": "veto"}},
                {"id": "veto_r2", "kind": "act", "actor": "r2", "to": [], "options": ["Approve", "Veto"], "prompt": "Check", "demo": "Approve", "when": {"settings.cid": "veto"}},
            ],
            "metrics": {
                "group_choice": {
                    "if": {"settings.cid": "maj"},
                    "then": {"op": "majority", "items": ["$answers.v1", "$answers.v2", "$answers.v3", "$answers.v4"], "options": ["A", "B", "C"]},
                    "else": {
                        "if": {"settings.cid": "unim"},
                        "then": {"op": "unanimity", "items": ["$answers.u1", "$answers.u2"], "options": ["A", "B", "C"]},
                        "else": {"op": "veto", "proposal": "$answers.prop", "vetoes": ["$answers.veto_r2"], "reject": "Veto"},
                    },
                },
                "final_disagreement": {
                    "if": {"settings.cid": "maj"},
                    "then": {"op": "disagreement", "items": ["$answers.v1", "$answers.v2", "$answers.v3", "$answers.v4"]},
                    "else": {"op": "disagreement", "items": ["$answers.r1_open"]},
                },
                "r1_shift": {
                    "if": {"settings.cid": "maj"},
                    "then": {"op": "shift_rate", "before": ["$answers.r1_open"], "after": ["$answers.v1"]},
                    "else": None,
                },
                "aligned_r1": {
                    "if": {"settings.cid": "maj"},
                    "then": {"op": "match_rate", "items": ["$answers.v2", "$answers.v3", "$answers.v4"], "target": "$answers.v1"},
                    "else": None,
                },
            },
            "cases": [{"id": "c1", "brief": "Pick one.", "private": {}, "truth": {"expected": "A"}}],
        }

    def test_majority_deadlock_and_win_plus_process_metrics(self):
        pack = self._voting_pack()
        validate_pack(pack)
        # Scripted maj: votes A, B, A, C -> 2/4 is NOT strict > 50% -> no_decision
        run = run_study(pack, "c1", "maj")
        self.assertEqual(run["metrics"]["group_choice"], "no_decision")
        self.assertEqual(run["metrics"]["final_disagreement"], 0.625)
        self.assertEqual(run["metrics"]["r1_shift"], 0.0)
        self.assertEqual(run["metrics"]["aligned_r1"], 0.3333)
        self.assertEqual(run["metrics"], replay_metrics(pack, "c1", "maj", run["events"]))

        # 3 of 4 vote B (r1 shifts A -> B) -> strict majority wins, shift_rate == 1.0
        votes = {"r1": ["A", "B"], "r2": ["B"], "r3": ["B"], "r4": ["C"]}
        counts = {"r1": 0, "r2": 0, "r3": 0, "r4": 0}
        def policy(obs):
            role = obs["role"]
            idx = counts[role]
            counts[role] += 1
            return {"value": votes[role][idx], "text": "Choice."}
        win = run_study(pack, "c1", "maj", mode="custom", policy=policy)
        self.assertEqual(win["metrics"]["group_choice"], "B")
        self.assertEqual(win["metrics"]["r1_shift"], 1.0)
        self.assertEqual(win["metrics"]["aligned_r1"], 0.6667)

    def test_unanimity_and_veto_rules(self):
        pack = self._voting_pack()
        # Unanimity passes when all agree
        run_ok = run_study(pack, "c1", "unim")
        self.assertEqual(run_ok["metrics"]["group_choice"], "A")
        # Unanimity deadlocks when split
        split = run_study(pack, "c1", "unim", mode="custom",
                          policy=lambda obs: {"value": "A" if obs["role"] == "r1" else "B", "text": "Split"})
        self.assertEqual(split["metrics"]["group_choice"], "no_decision")
        # Veto approves when Approve, blocks to vetoed when Veto
        v_ok = run_study(pack, "c1", "veto")
        self.assertEqual(v_ok["metrics"]["group_choice"], "B")
        v_block = run_study(pack, "c1", "veto", mode="custom",
                            policy=lambda obs: {"value": "Veto" if "Veto" in obs["options"] else "B", "text": "Block"})
        self.assertEqual(v_block["metrics"]["group_choice"], "vetoed")
        self.assertEqual(v_block["metrics"], replay_metrics(pack, "c1", "veto", v_block["events"]))

    def test_anonymous_relay_masks_peer_inboxes_but_preserves_researcher_log(self):
        pack = self._voting_pack()
        run = run_study(pack, "c1", "maj")
        events = {e["step"]: e for e in run["events"]}
        self.assertTrue(events["r1_anon_say"].get("anonymous"))
        self.assertEqual(events["r1_anon_say"]["actor"], "r1")
        # Peer r2 sees sender == "anonymous"
        r2_inbox = events["v2"]["observation"]["inbox"]
        self.assertEqual(len(r2_inbox), 1)
        self.assertEqual(r2_inbox[0]["sender"], "anonymous")
        # Original speaker r1 still sees own identity on self-echo
        r1_inbox = events["v1"]["observation"]["inbox"]
        self.assertTrue(all(m["sender"] == "r1" for m in r1_inbox))

    def test_condition_act_count_filters_static_condition_settings(self):
        pack = self._voting_pack()
        self.assertEqual(condition_act_count(pack, "maj"), 5)   # r1_open + v1..v4
        self.assertEqual(condition_act_count(pack, "unim"), 3)  # r1_open + u1..u2
        self.assertEqual(condition_act_count(pack, "veto"), 3)  # r1_open + prop + veto_r2
