"""Request-scoped, standard-library model clients for the student workbench."""
from __future__ import annotations

import copy
import http.client
import json
import re
import urllib.error
import urllib.request

from engine import ParticipantCallError, SYSTEM_PROMPT


OUTPUT_LIMIT = 2048
RESPONSE_BYTE_LIMIT = 2_000_000
MODEL_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:-]{0,199}", re.ASCII)
RESOURCE = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", re.ASCII)
CATALOG = (
    {
        "id": "kimi", "label": "Kimi / Moonshot", "model": "kimi-k3",
        "suggestions": ["kimi-k3", "kimi-k3.1-pro"],
        "regions": [{"id": "global", "label": "International · moonshot.ai",
                     "keys_url": "https://platform.moonshot.ai/console/api-keys"},
                    {"id": "cn", "label": "Mainland China · moonshot.cn",
                     "keys_url": "https://platform.moonshot.cn/console/api-keys"}],
        "help": "Select the region where you created your Moonshot API key.",
        "docs": "https://platform.kimi.ai/docs/get-your-api-key",
        "keys_url": "https://platform.moonshot.ai/console/api-keys",
    },
    {
        "id": "deepseek", "label": "DeepSeek", "model": "deepseek-flash",
        "suggestions": ["deepseek-flash", "deepseek-v4-pro"],
        "help": "Use an API key from the DeepSeek API platform.",
        "docs": "https://api-docs.deepseek.com/api/create-chat-completion/",
        "keys_url": "https://platform.deepseek.com/api_keys",
    },
    {
        "id": "openai", "label": "OpenAI API", "model": "gpt-4.1-mini",
        "suggestions": ["gpt-4.1-mini"],
        "help": "Use an OpenAI Platform project API key. API usage is billed separately from a ChatGPT subscription.",
        "docs": "https://developers.openai.com/api/docs/models/gpt-4.1-mini",
        "keys_url": "https://platform.openai.com/api-keys",
    },
    {
        "id": "gemini", "label": "Google Gemini", "model": "gemini-3.1-flash-lite",
        "suggestions": ["gemini-3.1-flash-lite", "gemini-4-hydrogen"],
        "help": "Use a Google AI Studio Gemini Developer API key and a text model ID.",
        "docs": "https://ai.google.dev/api/generate-content",
        "keys_url": "https://aistudio.google.com/apikey",
    },
    {
        "id": "azure", "label": "Azure OpenAI", "model": "", "suggestions": [],
        "requires_resource": True,
        "help": "Enter the resource name before .openai.azure.com, the name of your deployed chat model, and its resource API key.",
        "docs": "https://learn.microsoft.com/en-us/azure/ai-studio/ai-services/concepts/endpoints",
        "keys_url": "https://portal.azure.com/",
    },
)


def provider_catalog():
    """Return only public connection metadata."""
    return [copy.deepcopy({"regions": [], "requires_resource": False, **item}) for item in CATALOG]


class ProviderError(ParticipantCallError):
    """A curated diagnostic that can be shown to the student."""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ProviderError("The provider redirected the request. Check the selected provider or Azure resource.")


_HTTP_HINT = {
    400: "The provider rejected the request. Check that your model supports structured chat or JSON output.",
    401: "The provider declined the key. Check the API key and the selected provider or region.",
    402: "Your provider account needs API credit.",
    403: "This key lacks access. Check model permissions, region, and account billing.",
    404: "The model or deployment was not found. Check the model ID and your provider account.",
    413: "The provider rejected the input size. Shorten the case or conversation.",
    429: "The provider's rate limit or quota was reached. Check your provider account before trying again.",
}


def _usage(value, fields):
    """Limit provider-supplied metadata to numeric token counters."""
    if not isinstance(value, dict):
        return {}
    return {name: value[key] for name, key in fields.items()
            if type(value.get(key)) is int and 0 <= value[key] < 2**53}


class JSONProvider:
    """Request-scoped transport shared by participant and design requests."""

    def __init__(self, config):
        if not isinstance(config, dict):
            raise ProviderError("Choose a provider and enter your connection details.")
        self.provider = config.get("provider")
        if self.provider not in [item["id"] for item in CATALOG]:
            raise ProviderError("Choose a supported provider.")
        model = config.get("model")
        if not isinstance(model, str) or not MODEL_ID.fullmatch(model.strip()):
            raise ProviderError("Enter a model ID or Azure deployment name without a URL or spaces.")
        self.model = model.strip()
        key = config.get("api_key")
        if not isinstance(key, str):
            raise ProviderError("Enter the API key for this provider.")
        self._key = key.strip()
        if not re.fullmatch(r"[!-~]{1,4096}", self._key, re.ASCII):
            raise ProviderError("Enter an API key with no spaces or line breaks.")
        self.metadata = {"provider": self.provider, "model": self.model, "max_output_tokens": OUTPUT_LIMIT}
        if self.provider == "kimi":
            region = config.get("region") or "global"
            hosts = {"global": "api.moonshot.ai", "cn": "api.moonshot.cn"}
            if not isinstance(region, str) or region not in hosts:
                raise ProviderError("Choose the region that issued your Kimi key.")
            self.endpoint = "https://" + hosts[region] + "/v1/chat/completions"
            self.metadata["region"] = region
        elif self.provider == "azure":
            resource = config.get("resource")
            if not isinstance(resource, str) or not RESOURCE.fullmatch(resource.strip().lower()):
                raise ProviderError("Enter the Azure resource name alone, for example campus-research.")
            resource = resource.strip().lower()
            self.endpoint = "https://" + resource + ".openai.azure.com/openai/v1/chat/completions"
            self.metadata["resource"] = resource
        elif self.provider == "gemini":
            self.endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + self.model + ":generateContent"
        elif self.provider == "deepseek":
            self.endpoint = "https://api.deepseek.com/chat/completions"
        else:
            self.endpoint = "https://api.openai.com/v1/chat/completions"
        if self._key in self.model or self._key.lower() in self.metadata.get("resource", ""):
            raise ProviderError("Keep the API key in the key field only.")
        self._opener = urllib.request.build_opener(_NoRedirect())
        self.usage = {"requests": 0}

    def _request(self, observation):
        content = json.dumps(observation, ensure_ascii=False, allow_nan=False)
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if self.provider == "gemini":
            headers["x-goog-api-key"] = self._key
            body = {"systemInstruction": {"parts": [{"text": self.system_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": content}]}],
                    "generationConfig": {"responseMimeType": "application/json", "maxOutputTokens": OUTPUT_LIMIT}}
        else:
            headers["Authorization"] = "Bearer " + self._key
            body = {"model": self.model, "messages": [
                {"role": "system", "content": self.system_prompt}, {"role": "user", "content": content}],
                "response_format": {"type": "json_object"}}
            if self.provider == "deepseek":
                body.update(max_tokens=OUTPUT_LIMIT, thinking={"type": "disabled"})
            else:
                body["max_completion_tokens"] = OUTPUT_LIMIT
            if self.provider == "kimi" and self.model.startswith("kimi-k3"):
                body["reasoning_effort"] = "low"
        return urllib.request.Request(self.endpoint, data=json.dumps(body).encode("utf-8"),
                                      headers=headers, method="POST")

    def _read(self, request):
        self.usage["requests"] += 1
        try:
            with self._opener.open(request, timeout=60) as response:
                data = response.read(RESPONSE_BYTE_LIMIT + 1)
        except urllib.error.HTTPError as error:
            error.close()
            raise ProviderError(_HTTP_HINT.get(error.code, f"The provider returned HTTP {error.code}.")) from None
        except (OSError, http.client.HTTPException):
            raise ProviderError("The application could not reach the provider. Check your connection and try again.") from None
        if len(data) > RESPONSE_BYTE_LIMIT:
            raise ProviderError("The response exceeded the allowed size.")
        try:
            return json.loads(data)
        except (ValueError, UnicodeError, RecursionError):
            raise ProviderError("The provider returned an unreadable response.") from None

    def json_reply(self, observation):
        response = self._read(self._request(observation))
        try:
            if self.provider == "gemini":
                usage = _usage(response.get("usageMetadata"), {
                    "prompt_tokens": "promptTokenCount", "completion_tokens": "candidatesTokenCount",
                    "total_tokens": "totalTokenCount", "reasoning_tokens": "thoughtsTokenCount"})
            else:
                usage = _usage(response.get("usage"), {
                    "prompt_tokens": "prompt_tokens", "completion_tokens": "completion_tokens",
                    "total_tokens": "total_tokens"})
            for field, count in usage.items():
                self.usage[field] = self.usage.get(field, 0) + count

            if self.provider == "gemini":
                version = response.get("modelVersion")
                candidate = response["candidates"][0]
                finish = candidate.get("finishReason")
                parts = candidate["content"]["parts"]
                content = "".join(part["text"] for part in parts if "text" in part and not part.get("thought"))
            else:
                version = response.get("model")
                choice = response["choices"][0]
                finish = choice.get("finish_reason")
                content = choice["message"]["content"]
            if finish in ("MAX_TOKENS", "length"):
                raise ProviderError("The model reached its output limit. Try a shorter input or a less verbose model.")
            if finish not in (None, "STOP", "stop"):
                raise ProviderError("The provider did not finish its response.")
            if not isinstance(content, str) or self._key in content:
                raise ProviderError("The provider did not return a usable response.")
            reply = json.loads(content)
            if not isinstance(reply, dict):
                raise ProviderError("The model must return a JSON object.")
        except ProviderError:
            raise
        except (ValueError, TypeError, KeyError, AttributeError, IndexError, RecursionError):
            raise ProviderError("The provider returned no usable JSON object.") from None
        audit = {"usage": usage}
        if isinstance(version, str) and MODEL_ID.fullmatch(version) and self._key not in version:
            audit["provider_model"] = version
        return reply, audit


class ParticipantProvider(JSONProvider):
    system_prompt = SYSTEM_PROMPT + (
        ' Example JSON format: {"value":"<one of this turn\'s options>",'
        '"text":"<your message>"}'
    )

    def __call__(self, observation):
        reply, audit = self.json_reply(observation)
        if not all(isinstance(reply.get(field), str) and self._key not in reply[field]
                   for field in ("value", "text")):
            raise ProviderError("The model must return a JSON choice and message.")
        return {"value": reply["value"], "text": reply["text"], "_audit": audit}
