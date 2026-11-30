"""Exercise design drafting over the HTTP route without contacting a provider."""

import json
import sys
import unittest
from io import BytesIO
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent))
from app import LIVE_SLOT
from design_advisor import CARD_FIELDS, DESIGN_PROMPT
from test_web import Transport


KEY = "fixture-secret-for-design"


def card(identifier, title):
    return {**dict.fromkeys(CARD_FIELDS, "Compare paired outcomes within each case."),
            "id": identifier, "title": title}


def wire_reply(cards):
    content = json.dumps({"designs": cards})
    return BytesIO(json.dumps({"choices": [{"message": {"content": content},
                                            "finish_reason": "stop"}]}).encode())


class DesignAdvisorTests(unittest.TestCase):
    def setUp(self):
        self.transport = Transport()
        self.body = {"idea": "Does the communication route change a team's decision?",
                     "connection": {"provider": "openai", "model": "mock", "api_key": KEY}}
        self.cards = [card("discussion_route", "Change who receives evidence"),
                      card("manual", "Manipulate evidence quality")]

    def request(self, **kwargs):
        return self.transport.request("POST", "/api/design", self.body, **kwargs)

    def test_one_call_sends_only_idea_and_returns_only_validated_cards(self):
        with patch("urllib.request.OpenerDirector.open", return_value=wire_reply(self.cards)) as send:
            status, response = self.request()
        self.assertEqual(status, 200)
        self.assertEqual(response, {"designs": self.cards})
        send.assert_called_once()
        req = send.call_args.args[0]
        self.assertEqual(req.get_header("Authorization"), "Bearer " + KEY)
        wire = json.loads(req.data)
        self.assertEqual(wire["messages"][0]["content"], DESIGN_PROMPT)
        self.assertEqual(json.loads(wire["messages"][1]["content"]), {"idea": self.body["idea"]})
        self.assertNotIn(KEY, json.dumps([wire, response]))
        self.assertNotIn("tools", wire)

    def test_bad_ideas_unknown_fields_busy_or_foreign_origin_never_spend(self):
        with patch("urllib.request.OpenerDirector.open") as send:
            self.assertEqual(self.request(origin="https://foreign.invalid")[0], 403)
            LIVE_SLOT.acquire()
            try:
                self.assertEqual(self.request()[0], 409)
            finally:
                LIVE_SLOT.release()
            for idea in ["short", "a" * 3001, KEY + " in a research idea", "line\x00breaks here", [], None]:
                self.body["idea"] = idea
                status, response = self.request()
                self.assertEqual(status, 400)
                self.assertNotIn(KEY, json.dumps(response))
            self.body["pack"] = {"context": "No participant context may enter here."}
            self.assertEqual(self.request()[0], 400)
            send.assert_not_called()

    def test_unknown_extra_incomplete_or_oversized_model_fields_are_rejected(self):
        first, second = self.cards
        bad = [
            [], [first], [first, first], [first, second, first], [first, {**second, "id": "invented"}],
            [first, {**second, "title": KEY}], [first, {**second, "controls": ["invented"]}],
            [first, {**second, "pilot": " "}], [first, {**second, "question": "x" * 801}],
            [first, {**second, "title": "continued\udfff"}],
            [first, {**second, "template": "model-specified protocol"}],
        ]
        for index, output in enumerate(bad):
            with self.subTest(index=index), patch("urllib.request.OpenerDirector.open",
                                                  return_value=wire_reply(output)) as send:
                status, result = self.request()
                self.assertEqual(status, 400)
                self.assertEqual(set(result), {"error"})
                self.assertNotIn(KEY, result["error"])
                self.assertNotIn("invented", result["error"])
                send.assert_called_once()

    def test_provider_error_is_sanitized_and_does_not_spend_again(self):
        error = HTTPError("https://provider.invalid", 403, KEY, {}, BytesIO(KEY.encode()))
        with patch("urllib.request.OpenerDirector.open", side_effect=error) as send:
            status, result = self.request()
        self.assertEqual(status, 400)
        self.assertNotIn(KEY, json.dumps(result))
        send.assert_called_once()
        with patch("urllib.request.OpenerDirector.open", return_value=wire_reply(self.cards)):
            self.assertEqual(self.request()[0], 200)
