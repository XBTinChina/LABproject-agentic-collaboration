"""Each adapter uses its documented wire format. All transports are mocked."""
from io import BytesIO
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from providers import OUTPUT_LIMIT, ParticipantProvider, ProviderError, _NoRedirect, provider_catalog


SECRET = "fixture-only-student-token"
OBSERVATION = {"role": "member", "options": ["A", "B"], "prompt": "Pick one option."}


def config(provider, **extra):
    entry = next(item for item in provider_catalog() if item["id"] == provider)
    return {"provider": provider, "model": entry["model"], "api_key": SECRET, **extra}


def service_reply(provider):
    inner = json.dumps({"value": "B", "text": "I recommend B."})
    if provider == "gemini":
        return {"modelVersion": "gemini-version", "candidates": [{"finishReason": "STOP",
                 "content": {"parts": [{"thought": True, "text": "hidden"}, {"text": inner}]}}],
                "usageMetadata": {"promptTokenCount": 10, "candidatesTokenCount": 4, "totalTokenCount": 16,
                                  "thoughtsTokenCount": 2}}
    return {"model": "serving-model-1", "choices": [{"finish_reason": "stop", "message": {"content": inner,
            "reasoning_content": "hidden"}}], "usage": {"prompt_tokens": 10, "completion_tokens": 4,
            "total_tokens": 14, "untrusted_extra": SECRET}}


class ProviderTests(unittest.TestCase):
    def test_all_providers_use_selected_endpoint_and_scoped_observation(self):
        routes = [
            (config("kimi", region="global"), "https://api.moonshot.ai/v1/chat/completions"),
            (config("kimi", region="cn"), "https://api.moonshot.cn/v1/chat/completions"),
            (config("deepseek"), "https://api.deepseek.com/chat/completions"),
            (config("azure", model="team-deployment", resource="cuhk-research"),
             "https://cuhk-research.openai.azure.com/openai/v1/chat/completions"),
            (config("openai"), "https://api.openai.com/v1/chat/completions"),
            (config("gemini"), "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent"),
        ]
        for conf, address in routes:
            with self.subTest(route=address):
                api = ParticipantProvider(conf)
                with patch.object(api._opener, "open", return_value=BytesIO(
                        json.dumps(service_reply(conf["provider"])).encode())) as send:
                    answer = api(OBSERVATION)
                request = send.call_args.args[0]
                data = json.loads(request.data)
                headers = {name.lower(): value for name, value in request.headers.items()}
                self.assertEqual(request.full_url, address)
                self.assertEqual(request.get_method(), "POST")
                self.assertEqual(answer["value"], "B")
                self.assertEqual(answer["text"], "I recommend B.")
                if conf["provider"] == "gemini":
                    self.assertEqual(headers["x-goog-api-key"], SECRET)
                    self.assertEqual(json.loads(data["contents"][0]["parts"][0]["text"]), OBSERVATION)
                    self.assertEqual(data["generationConfig"]["maxOutputTokens"], OUTPUT_LIMIT)
                    self.assertEqual(data["generationConfig"]["responseMimeType"], "application/json")
                    self.assertEqual(api.usage["reasoning_tokens"], 2)
                else:
                    self.assertEqual(headers["authorization"], "Bearer " + SECRET)
                    self.assertEqual(json.loads(data["messages"][1]["content"]), OBSERVATION)
                    self.assertEqual(data["model"], conf["model"])
                    self.assertEqual(data["response_format"], {"type": "json_object"})
                    token_field = "max_tokens" if conf["provider"] == "deepseek" else "max_completion_tokens"
                    self.assertEqual(data[token_field], OUTPUT_LIMIT)
                self.assertEqual(api.usage["requests"], 1)
                self.assertEqual(api.usage["prompt_tokens"], 10)
                self.assertNotIn(SECRET, json.dumps([data, answer, api.metadata, api.usage]))
                self.assertNotIn("hidden", json.dumps(answer))

    def test_editable_model_and_catalog_data(self):
        catalog = provider_catalog()
        catalog[0]["regions"].clear()
        self.assertEqual(len(provider_catalog()[0]["regions"]), 2)
        provider = ParticipantProvider(config("openai", model="fine-tuned:custom-01"))
        self.assertEqual(provider.metadata["model"], "fine-tuned:custom-01")

    def test_invalid_fields_cannot_redirect_requests(self):
        examples = [config("kimi", region="unexpected"), config("azure", resource="http://local", model="demo"),
                    config("azure", resource="valid.openai.azure.com", model="demo"),
                    config("openai", model="../../endpoint"), config("gemini", model="x?key=value"),
                    config("deepseek", api_key="A\r\nB"), config("openai", model=SECRET),
                    config("openai", model="project-" + SECRET + "-draft"),
                    config("azure", resource="lab-" + SECRET + "-test", model="demo")]
        for item in examples:
            with self.subTest(provider=item["provider"]), self.assertRaises(ProviderError) as error:
                ParticipantProvider(item)
            self.assertNotIn(SECRET, str(error.exception))
        with self.assertRaises(ProviderError):
            _NoRedirect().redirect_request(None, None, 307, "", {}, "https://example.invalid/")

    def test_one_call_on_provider_error_and_no_body_or_key_in_diagnostic(self):
        api = ParticipantProvider(config("openai"))
        error = HTTPError(api.endpoint, 401, SECRET, {}, BytesIO(SECRET.encode()))
        with patch.object(api._opener, "open", side_effect=error) as send:
            with self.assertRaisesRegex(ProviderError, "key") as caught:
                api(OBSERVATION)
        self.assertNotIn(SECRET, str(caught.exception))
        self.assertEqual(send.call_count, 1)
        self.assertEqual(api.usage, {"requests": 1})

    def test_malformed_failed_or_truncated_decisions_are_not_accepted(self):
        client = ParticipantProvider(config("openai"))
        for response in [None, [], {"error": SECRET},
                         {"choices":[{"message":{"content":"unexpected " + SECRET}}]},
                         {"choices":[{"finish_reason":"length","message":{"content":'{"value":"B","text":"OK"}'}}]},
                         {"choices":[{"message":{"content":"{}"}}]}]:
            with self.subTest(response_type=type(response)), patch.object(client._opener, "open",
                    return_value=BytesIO(json.dumps(response).encode())):
                with self.assertRaises(ProviderError) as error:
                    client(OBSERVATION)
                self.assertNotIn(SECRET, str(error.exception))
