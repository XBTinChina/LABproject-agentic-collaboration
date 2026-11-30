import copy
from http.client import HTTPResponse
import json
import os
from pathlib import Path
import socket
import sys
import threading
import time
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import app
from engine import ParticipantCallError


class Handler(app.WorkbenchHandler):
    def log_message(self, *args):
        pass


class Transport:
    """Exercise the real HTTP handler without depending on a free TCP port."""
    port = 8765

    def request(self, method, path, body=None, origin=None):
        wire = json.dumps(body).encode() if body is not None else b""
        lines = [f"{method} {path} HTTP/1.1", "Host: 127.0.0.1:8765", "Connection: close",
                 "Content-Type: application/json", f"Content-Length: {len(wire)}"]
        if origin:
            lines.append(f"Origin: {origin}")
        client, peer = socket.socketpair()
        stub = type("Stub", (), {"server_address": ("127.0.0.1", self.port)})()

        def serve():
            with peer:
                Handler(peer, ("127.0.0.1", 10001), stub)

        thread = threading.Thread(target=serve)
        thread.start()
        with client:
            client.sendall(("\r\n".join(lines) + "\r\n\r\n").encode() + wire)
            reply = HTTPResponse(client)
            reply.begin()
            status = reply.status
            data = reply.read()
        thread.join(2)
        self_type = reply.getheader("Content-Type", "")
        return status, json.loads(data) if self_type.startswith("application/json") else data


class FakeParticipant:
    system_prompt = "Choose an allowed option."

    def __init__(self, config):
        self.metadata = {"provider": "openai", "model": config["model"]}
        self.usage = {"requests": 0}

    def __call__(self, observation):
        self.usage["requests"] += 1
        return {"value": observation["options"][0], "text": "Independent test response."}


class BrowserRunTests(unittest.TestCase):
    def setUp(self):
        self.transport = Transport()
        self.pack = json.loads((ROOT / "studies" / "xinyi_supplier.json").read_text())
        self.secret = "private-test-value-28"
        self.body = {"mode": "live", "pack": self.pack, "case": self.pack["cases"][0]["id"],
                     "conditions": ["early", "late"], "connection": {
                         "provider": "openai", "model": "mock-model", "api_key": self.secret}}

    def wait_for_result(self, job_id):
        deadline = time.monotonic() + 3
        while time.monotonic() < deadline:
            code, report = self.transport.request("GET", f"/api/jobs/{job_id}")
            self.assertEqual(code, 200)
            if report["status"] not in {"running", "cancelling"}:
                return report
            time.sleep(0.005)
        self.fail("Job didn't finish")

    def test_study_and_provider_pages_are_available_and_demo_uses_no_provider(self):
        self.assertEqual(self.transport.request("GET", "/")[0], 200)
        code, info = self.transport.request("GET", "/api/providers")
        self.assertEqual(code, 200)
        self.assertEqual({p["id"] for p in info["providers"]},
                         {"openai", "kimi", "deepseek", "azure", "gemini"})
        self.assertEqual(info["max_live_calls"], app.MAX_LIVE_CALLS)
        self.assertEqual(len(self.transport.request("GET", "/api/studies")[1]["studies"]), 3)
        self.body.update(mode="scripted", connection={"api_key": self.secret})
        with patch.object(app, "ParticipantProvider", side_effect=AssertionError("Used a key for demo")):
            code, result = self.transport.request("POST", "/api/run", self.body)
        self.assertEqual(code, 200)
        self.assertEqual(result["usage"]["requests"], 0)
        self.assertNotIn(self.secret, json.dumps(result))
        self.assertEqual(result["runs"][1]["shared_prefix_steps"], 3)

    def test_job_records_paid_calls_only_once_and_no_credentials(self):
        with patch.object(app, "ParticipantProvider", FakeParticipant):
            code, job = self.transport.request("POST", "/api/jobs", self.body)
            self.assertEqual(code, 202)
            result = self.wait_for_result(job["job_id"])
        self.assertEqual(result["status"], "complete")
        self.assertEqual(result["workbench_version"], (ROOT / "VERSION").read_text().strip())
        self.assertEqual(result["workbench_commit"], app.WORKBENCH_COMMIT)
        self.assertEqual(result["calls_completed"], 11)
        self.assertEqual(result["usage"]["requests"], 11)
        self.assertTrue(all(r["mode"] == "live" and r["status"] == "complete" for r in result["runs"]))
        self.assertEqual(result["runs"][1]["provider"]["model"], "mock-model")
        self.assertNotIn(self.secret, json.dumps(result))

    def test_error_keeps_output_and_avoids_further_provider_charges(self):
        class Broken(FakeParticipant):
            def __call__(inner, obs):
                if inner.usage["requests"] == 1:
                    inner.usage["requests"] += 1
                    raise ParticipantCallError("Check the model name.")
                return super().__call__(obs)
        with patch.object(app, "ParticipantProvider", Broken):
            code, start = self.transport.request("POST", "/api/jobs", self.body)
            self.assertEqual(code, 202)
            result = self.wait_for_result(start["job_id"])
        self.assertEqual(result["skipped_conditions"], ["late"])
        self.assertEqual(result["runs"][0]["status"], "incomplete")
        self.assertFalse(result["runs"][0]["metrics"])
        self.assertEqual(len(result["runs"][0]["events"]), 2)
        self.assertIn("model name", result["runs"][0]["error"])
        self.assertEqual(result["usage"]["requests"], 2)

    def test_cancel_live_job_and_prevent_duplicate_launch(self):
        entered, release = threading.Event(), threading.Event()
        class Slow(FakeParticipant):
            def __call__(inner, obs):
                entered.set()
                release.wait(2)
                return super().__call__(obs)
        with patch.object(app, "ParticipantProvider", Slow):
            code, start = self.transport.request("POST", "/api/jobs", self.body)
            self.assertEqual(code, 202)
            try:
                self.assertTrue(entered.wait(1))
                self.assertEqual(self.transport.request("POST", "/api/jobs", self.body)[0], 409)
                code, status = self.transport.request("POST", "/api/jobs/" + start["job_id"] + "/cancel", {})
                self.assertEqual((code, status["status"]), (200, "cancelling"))
            finally:
                release.set()
            result = self.wait_for_result(start["job_id"])
        self.assertEqual(result["status"], "cancelled")
        self.assertEqual(result["usage"]["requests"], 1)
        self.assertEqual(result["calls_completed"], 1)
        self.assertEqual(result["runs"][0]["events"][0]["accepted"], True)

    def test_unknown_provider_error_text_never_echoes_an_api_key(self):
        secret = self.secret
        class Broken(FakeParticipant):
            def __call__(inner, observation):
                raise RuntimeError("connection secret " + secret)
        with patch.object(app, "ParticipantProvider", Broken):
            code, result = self.transport.request("POST", "/api/run", self.body)
        self.assertEqual(code, 200)
        self.assertEqual(result["runs"][0]["status"], "incomplete")
        self.assertNotIn(secret, json.dumps(result))

    def test_live_limits_and_same_origin(self):
        with patch.object(app, "MAX_LIVE_CALLS", 1):
            self.assertEqual(self.transport.request("POST", "/api/jobs", self.body)[0], 400)
        self.assertEqual(self.transport.request("POST", "/api/run", self.body, "https://unrelated.example")[0], 403)
        with patch.dict(os.environ, {"CODESPACES": "true", "CODESPACE_NAME": "my-space",
                                     "GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN": "app.github.dev"}):
            host = "my-space-8765.app.github.dev"
            self.assertTrue(app.allowed_origin(host, f"https://{host}", 8765))
            self.assertTrue(app.allowed_origin("localhost:8765", f"https://{host}", 8765))
            self.assertFalse(app.allowed_origin(host, "https://someone-8765.app.github.dev", 8765))

    def test_skips_foreign_study_keys_before_any_request(self):
        self.body["pack"] = copy.deepcopy(self.pack)
        self.body["pack"]["context"] += " " + self.secret
        with patch.object(app, "ParticipantProvider", FakeParticipant):
            code, error = self.transport.request("POST", "/api/jobs", self.body)
        self.assertEqual(code, 400)
        self.assertNotIn(self.secret, json.dumps(error))


if __name__ == "__main__":
    unittest.main()
