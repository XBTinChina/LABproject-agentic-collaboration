"""A small declarative experiment runner. Cases, organizational rules and scorers live in study packs."""

from __future__ import annotations

import copy
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Mapping


SYSTEM_PROMPT = (
    "You are a participant in the situation described in your input. Use the information "
    "available to you. Choose exactly one of the allowed options. Respond with a JSON object "
    'with keys "value" (the exact option string) and "text" (a short statement appropriate '
    "for the requested action). Only that choice and statement can be transmitted to others."
)
class ParticipantCallError(ValueError):
    """A provider failure whose message is safe to show to the person running the study."""


MISSING = object()
PUBLIC_ROOTS = {"case", "settings"}
PLACEHOLDER = re.compile(r"\{((?:case|settings|answers|truth|demo|messages)(?:\.[A-Za-z0-9_-]+)+)\}")
WHOLE_REF = re.compile(r"^\$([a-z]+(?:\.[A-Za-z0-9_-]+)+)$")


def _lookup(path, context, visible=False):
    bits = path.split(".")
    if visible and (
        bits[0] not in PUBLIC_ROOTS
        or (bits[0] == "case" and (len(bits) < 2 or bits[1] in {"truth", "demo", "private", "id"}))
    ):
        raise ValueError(f"Private or researcher reference in participant-facing material: {path}")
    value = context
    for key in bits:
        if not isinstance(value, Mapping) or key not in value:
            return MISSING
        value = value[key]
    return value


def _resolve(value, context, *, visible=False, missing=False):
    if isinstance(value, dict) and set(value) == {"if", "then", "else"}:
        # Selecting a rule (e.g. enabled routes) can legitimately depend on condition settings.
        chosen = value["then"] if _when(value["if"], context, visible=visible) else value["else"]
        return _resolve(chosen, context, visible=visible, missing=missing)
    if isinstance(value, list):
        return [_resolve(v, context, visible=visible, missing=missing) for v in value]
    if not isinstance(value, str):
        return value
    match = WHOLE_REF.fullmatch(value)
    if match:
        result = _lookup(match.group(1), context, visible)
        if result is MISSING and not missing:
            raise ValueError(f"Unavailable reference: {value}")
        return result

    def substitute(match):
        field = _lookup(match.group(1), context, visible)
        if field is MISSING or isinstance(field, (dict, list)):
            raise ValueError(f"Expected a scalar reference: {match.group(1)}")
        return str(field)

    return PLACEHOLDER.sub(substitute, value)


def _expression(spec, context, *, visible=False):
    if isinstance(spec, dict) and set(spec) == {"if", "then", "else"}:
        chosen = spec["then"] if _when(spec["if"], context, visible=visible) else spec["else"]
        return _expression(chosen, context, visible=visible)
    if not isinstance(spec, dict) or "op" not in spec:
        return _resolve(spec, context, missing=True, visible=visible)
    op = spec["op"]
    if op in {"plurality", "majority", "unanimity"}:
        options = _resolve(spec.get("options"), context, visible=visible)
        items = spec.get("items")
        if (not isinstance(options, list) or not options
                or not all(isinstance(option, str) and option for option in options)
                or len(set(options)) != len(options) or not isinstance(items, list) or not items):
            raise ValueError(f"{op.capitalize()} scoring needs distinct ordered options and at least one ballot")
        counts = dict.fromkeys(options, 0)
        ballots = []
        for item in items:
            ballot = _expression(item, context, visible=visible)
            if not isinstance(ballot, str) or ballot not in counts:
                raise ValueError("A required ballot was missing or invalid")
            counts[ballot] += 1
            ballots.append(ballot)
        if op == "unanimity":
            if len(set(ballots)) == 1:
                return ballots[0]
            return _expression(spec.get("fallback", "no_decision"), context, visible=visible)
        best = max(counts.values())
        winners = [option for option in options if counts[option] == best]
        if op == "majority":
            if len(winners) == 1 and best > len(ballots) / 2:
                return winners[0]
            return _expression(spec.get("fallback", "no_decision"), context, visible=visible)
        tie_ballot = _expression(spec.get("tie"), context, visible=visible)
        return tie_ballot if tie_ballot in winners else winners[0]
    if op == "veto":
        proposal = _expression(spec.get("proposal"), context, visible=visible)
        if proposal is MISSING:
            return MISSING
        vetoes = spec.get("vetoes")
        if not isinstance(vetoes, list) or not vetoes:
            raise ValueError("Veto scoring requires a nonempty list of vetoes")
        reject = spec.get("reject")
        reject_values = None
        if reject is not None:
            resolved_reject = _resolve(reject, context, visible=visible, missing=True)
            reject_values = set(resolved_reject) if isinstance(resolved_reject, list) else {resolved_reject}
        for item in vetoes:
            ballot = _expression(item, context, visible=visible)
            if ballot is MISSING:
                continue
            if reject_values is not None:
                if ballot in reject_values:
                    return _expression(spec.get("fallback", "vetoed"), context, visible=visible)
            elif ballot != proposal:
                return _expression(spec.get("fallback", "vetoed"), context, visible=visible)
        return proposal
    if op == "disagreement":
        items = spec.get("items")
        if not isinstance(items, list) or not items:
            raise ValueError("Disagreement requires a nonempty list of items")
        values = [v for v in (_expression(x, context, visible=visible) for x in items) if v is not MISSING]
        if not values:
            return MISSING
        counts = {}
        for value in values:
            counts[value] = counts.get(value, 0) + 1
        total = len(values)
        return round(1.0 - sum((c / total) ** 2 for c in counts.values()), 4)
    if op == "shift_rate":
        before = spec.get("before")
        after = spec.get("after")
        if not isinstance(before, list) or not isinstance(after, list) or not before or len(before) != len(after):
            raise ValueError("shift_rate requires matching nonempty before and after lists")
        pairs = []
        for left_item, right_item in zip(before, after):
            left_val = _expression(left_item, context, visible=visible)
            right_val = _expression(right_item, context, visible=visible)
            if left_val is not MISSING and right_val is not MISSING:
                pairs.append((left_val, right_val))
        if not pairs:
            return MISSING
        return round(sum(1 for a, b in pairs if a != b) / len(pairs), 4)
    if op == "match_rate":
        items = spec.get("items")
        if not isinstance(items, list) or not items:
            raise ValueError("match_rate requires a nonempty list of items")
        target = _expression(spec.get("target"), context, visible=visible)
        if target is MISSING:
            return MISSING
        values = [v for v in (_expression(x, context, visible=visible) for x in items) if v is not MISSING]
        if not values:
            return MISSING
        return round(sum(1 for v in values if v == target) / len(values), 4)
    if op in {"and", "or"}:
        items = spec.get("items")
        if not isinstance(items, list) or not items:
            raise ValueError(f"{op} requires a nonempty list of items")
        values = [_expression(x, context, visible=visible) for x in items]
        tests = [value is not MISSING and bool(value) for value in values]
        return all(tests) if op == "and" else any(tests)
    if op == "not":
        value = _expression(spec["item"], context, visible=visible)
        return value is not MISSING and not value
    left = _expression(spec.get("left"), context, visible=visible)
    if op == "exists":
        return left is not MISSING
    right = _expression(spec.get("right"), context, visible=visible)
    if left is MISSING or right is MISSING:
        return False
    if op == "eq":
        return left == right
    if op == "ne":
        return left != right
    if op == "in":
        return left in right
    raise ValueError(f"Unknown metric operator: {op}")


def _when(spec, context, *, visible=False):
    if not isinstance(spec, dict):
        raise ValueError("A condition must be a mapping")
    if "op" in spec:
        return bool(_expression(spec, context, visible=visible))
    for path, expected in spec.items():
        lhs = _lookup(path.lstrip("$"), context, visible)
        rhs = _resolve(expected, context, visible=visible, missing=True)
        if lhs is MISSING or rhs is MISSING or lhs != rhs:
            return False
    return True


def _schedule(protocol, case):
    """Resolve the case-specific order, retaining every protocol step exactly once."""
    if "protocol_order" not in case:
        return protocol
    ids = case["protocol_order"]
    by_id = {step["id"]: step for step in protocol}
    if (not isinstance(ids, list) or not all(isinstance(key, str) for key in ids)
            or len(ids) != len(by_id) or set(ids) != set(by_id)):
        raise ValueError(f"Case {case['id']} protocol_order must be a complete permutation of protocol step IDs")
    return [by_id[key] for key in ids]


def validate_pack(pack):
    """Validate pack structure. Dynamic actor IDs, audience and options are checked at each step."""
    if not isinstance(pack, dict):
        raise ValueError("A study pack must be an object")
    for field in ("id", "title", "context"):
        if not isinstance(pack.get(field), str) or not pack[field].strip():
            raise ValueError(f"Expected nonempty study {field}")
    roles = pack.get("roles")
    if not isinstance(roles, dict) or not roles or "environment" in roles:
        raise ValueError("Define named roles; the environment actor is reserved")
    for role, brief in roles.items():
        if not isinstance(role, str) or not role or not isinstance(brief, str):
            raise ValueError("Roles must map identifiers to text")
    cases = pack.get("cases")
    if not isinstance(cases, list) or not cases:
        raise ValueError("Define at least one case")
    case_ids = set()
    for case in cases:
        if not isinstance(case, dict) or not isinstance(case.get("id"), str) or not case["id"] or case["id"] in case_ids:
            raise ValueError("Each case needs a unique identifier")
        case_ids.add(case["id"])
        if not isinstance(case.get("brief"), str) or not isinstance(case.get("private", {}), dict):
            raise ValueError("A case needs a brief and may provide private material by role")
        if set(case.get("private", {})) - roles.keys():
            raise ValueError("Unknown role in case private material")
        if not all(isinstance(v, str) for v in case.get("private", {}).values()):
            raise ValueError("Private material must be text")
    if not isinstance(pack.get("conditions"), dict) or not pack["conditions"]:
        raise ValueError("Define one or more conditions")
    for key, condition in pack["conditions"].items():
        if not isinstance(condition, dict) or not isinstance(condition.get("settings", {}), dict):
            raise ValueError(f"Invalid condition {key}")
    if not isinstance(pack.get("protocol"), list) or not pack["protocol"] or len(pack["protocol"]) > 500:
        raise ValueError("Supply between 1 and 500 protocol steps")
    ids = set()
    for step in pack["protocol"]:
        if not isinstance(step, dict) or not isinstance(step.get("id"), str) or not step["id"] or step["id"] in ids:
            raise ValueError("Every protocol step needs a unique identifier")
        ids.add(step["id"])
        if step.get("kind") not in {"act", "say", "event"}:
            raise ValueError(f"Unknown step kind at {step['id']}")
        if step["kind"] == "act" and not {"actor", "prompt", "options"} <= step.keys():
            raise ValueError(f"Missing actor, prompt or options at {step['id']}")
    for case in cases:
        order = _schedule(pack["protocol"], case)
        earlier = set()
        for step in order:
            if "forward_from" in step and step["forward_from"] not in earlier:
                raise ValueError(f"Case {case['id']} attempts to forward a message before it exists at {step['id']}")
            earlier.add(step["id"])
    if not isinstance(pack.get("metrics", {}), dict):
        raise ValueError("Metrics must be a mapping")
    return True


def _context(pack, case_id, condition_id):
    validate_pack(pack)
    case = next((case for case in pack["cases"] if case["id"] == case_id), None)
    if case is None or condition_id not in pack["conditions"]:
        raise ValueError("Unknown case or condition")
    return {
        "case": case, "truth": case.get("truth", {}), "demo": case.get("demo", {}),
        "settings": pack["conditions"][condition_id].get("settings", {}),
        "answers": {}, "messages": {},
    }


def _roles(step, context, roles):
    kind = step["kind"]
    actor = _resolve(step.get("actor", "environment"), context)
    if actor not in roles and (actor != "environment" or kind == "act"):
        raise ValueError(f"Unknown or ineligible actor at {step['id']}: {actor}")
    recipients = _resolve(step.get("to", []), context)
    if not isinstance(recipients, list) or any(not isinstance(r, str) or r not in roles for r in recipients):
        raise ValueError(f"Invalid recipients at {step['id']}")
    return actor, list(dict.fromkeys(recipients))


def _observe(pack, step, actor, inbox, context):
    if "inbox_order" in step:
        ordered = _resolve(step["inbox_order"], context)
        if not isinstance(ordered, list) or len(ordered) != len(set(ordered)):
            raise ValueError("inbox_order must list unique step identifiers")
        by_step = {item["step"]: item for item in inbox}
        inbox = [by_step[key] for key in ordered if key in by_step]
    opts = _resolve(step["options"], context, visible=True)
    if (not isinstance(opts, list) or not opts or
        any(not isinstance(o, str) or not o.strip() for o in opts) or len(opts) != len(set(opts))):
        raise ValueError(f"Invalid allowed options at {step['id']}")
    brief = context["case"]["brief"]
    role_private = context["case"].get("private", {}).get(actor, "")
    obs = {
        "role": actor, "role_brief": _resolve(pack["roles"][actor], context, visible=True),
        "context": _resolve(pack["context"], context, visible=True),
        "brief": _resolve(brief, context, visible=True),
        "private": _resolve(role_private, context, visible=True),
        "inbox": [{k: item[k] for k in ("sender", "value", "text")} for item in inbox],
        "prompt": _resolve(step["prompt"], context, visible=True), "options": opts,
    }
    return obs, [x["step"] for x in inbox]


def _scores(pack, context):
    scores = {}
    for key, spec in pack.get("metrics", {}).items():
        if isinstance(spec, dict) and not _when(spec.get("when", {}), context):
            scores[key] = None
            continue
        expression = spec.get("value") if isinstance(spec, dict) and "value" in spec and "op" not in spec else spec
        answer = _expression(expression, context)
        scores[key] = None if answer is MISSING else answer
    return scores


def replay_metrics(pack, case_id, condition_id, events):
    """Re-score the actions of one complete, valid episode without contacting a model."""
    context = _context(pack, case_id, condition_id)
    turn = 0
    for step in _schedule(pack["protocol"], context["case"]):
        if not _when(step.get("when", {}), context):
            continue
        if turn >= len(events):
            raise ValueError("Cannot score an incomplete episode")
        event = events[turn]
        if event.get("step") != step["id"] or event.get("accepted") is not True:
            raise ValueError(f"Missing or invalid event at {step['id']}")
        actor, recipients = _roles(step, context, pack["roles"])
        if event.get("actor") != actor or event.get("recipients") != recipients or event.get("kind") != step["kind"]:
            raise ValueError(f"Unexpected actor, recipients or kind at {step['id']}")
        value = event.get("value")
        if step["kind"] == "act" and value not in _resolve(step["options"], context, visible=True):
            raise ValueError(f"Out-of-protocol action at {step['id']}")
        if step["kind"] != "act":
            expected = _announcement(step, context)
            if value != expected["value"] or event.get("text") != expected["text"]:
                raise ValueError(f"Unexpected scheduled event at {step['id']}")
        context["answers"][step["id"]] = value
        context["messages"][step["id"]] = event.get("text", "")
        turn += 1
    if turn != len(events):
        raise ValueError("Unexpected events after episode completion")
    return _scores(pack, context)


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("The configured endpoint redirected. Supply its final base URL explicitly.")


class _LiveModel:
    def __init__(self):
        base = os.environ.get("MAIO_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        parsed = urllib.parse.urlsplit(base)
        local = parsed.hostname in {"127.0.0.1", "::1", "localhost"}
        if (not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment or
                (parsed.scheme != "https" and not (parsed.scheme == "http" and local))):
            raise ValueError("MAIO_BASE_URL must be HTTPS or a loopback development endpoint, without credentials or query")
        official = base == "https://api.openai.com/v1"
        keyvar = "MAIO_OPENAI_API_KEY" if official else "MAIO_API_KEY"
        self.key = os.environ.get(keyvar)
        self.model = os.environ.get("MAIO_MODEL")
        if not self.model or (not self.key and not local):
            raise ValueError(f"Live runs require MAIO_MODEL and {keyvar} for this endpoint")
        self.url = base + "/chat/completions"
        self.opener = urllib.request.build_opener(_NoRedirect)
        self.seed = None

    def __call__(self, observation):
        content = json.dumps(observation, ensure_ascii=False)
        request_data = {
            "model": self.model, "messages": [
                {"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": content}
            ],
            "response_format": {"type": "json_object"}, "max_completion_tokens": 600,
        }
        if self.seed is not None:
            request_data["seed"] = self.seed
        headers = {"Content-Type": "application/json"}
        if self.key:
            headers["Authorization"] = "Bearer " + self.key
        request = urllib.request.Request(self.url, json.dumps(request_data).encode("utf-8"), headers, method="POST")
        try:
            with self.opener.open(request, timeout=60) as response:
                raw_bytes = response.read(2_000_001)
                if len(raw_bytes) > 2_000_000:
                    raise ValueError("Response exceeded size bound")
        except urllib.error.HTTPError as error:
            raise ValueError(f"Model endpoint returned HTTP {error.code}") from None
        response = json.loads(raw_bytes)
        content = response["choices"][0]["message"]["content"]
        try:
            reply = json.loads(content)
        except (ValueError, TypeError):
            reply = {}
        if not isinstance(reply, dict):
            reply = {}
        reply["_audit"] = {"raw_response": content, "provider_model": response.get("model"),
                           "usage": response.get("usage")}
        return reply


def _announcement(step, context):
    if "forward_from" in step:
        source = step["forward_from"]
        if source not in context["messages"]:
            raise ValueError(f"Missing source for forwarding at {step['id']}: {source}")
        return {"value": context["answers"][source], "text": context["messages"][source]}
    text = _resolve(step.get("text", ""), context, visible=True)
    value = _resolve(step.get("value"), context, visible=True)
    return {"value": value, "text": text}


def _scripted_reply(step, context):
    if "demo" not in step:
        raise ValueError(f"Offline action {step['id']} needs a demo value")
    value = _resolve(step["demo"], context)
    text = _resolve(step.get("demo_text", ""), context)
    return {"value": value, "text": text}


def _run(pack, case_id, condition_id, mode, seed, policy, prefix=None, live_provider=None):
    context = _context(pack, case_id, condition_id)
    if mode not in {"live", "scripted", "custom"}:
        raise ValueError("mode must be scripted, live or custom")
    if (policy is not None and mode != "custom") or (mode == "custom" and not callable(policy)):
        raise ValueError("Provide a callable policy only in custom mode")
    if live_provider is not None and (mode != "live" or not callable(live_provider)):
        raise ValueError("A live provider can only run in live mode")
    model = live_provider
    if mode == "live" and model is None:
        model = _LiveModel()
        model.seed = seed
    provider_info = model.metadata.copy() if live_provider is not None else None
    result = {
        "study": pack["id"], "case": case_id, "condition": condition_id, "mode": mode,
        "seed": seed if live_provider is None else None, "status": "complete",
        "model": provider_info.get("model") if provider_info else (model.model if model else None),
        "system_prompt": getattr(model, "system_prompt", SYSTEM_PROMPT) if mode == "live" else None,
        "events": [], "metrics": {}, "shared_prefix_steps": 0,
    }
    if provider_info is not None:
        result["provider"] = provider_info
    try:
        return _perform_episode(pack, context, result, mode, policy, model, prefix)
    except (ValueError, TypeError, IndexError, KeyError, RecursionError) as error:
        result["status"] = "incomplete"
        result["error"] = f"The study could not complete its protocol or scoring: {str(error)[:300]}"
        result["metrics"] = {}
        return result


def _perform_episode(pack, context, result, mode, policy, model, prefix):
    inboxes = {role: [] for role in pack["roles"]}
    prefix_intact = prefix is not None
    for step in _schedule(pack["protocol"], context["case"]):
        if not _when(step.get("when", {}), context):
            continue
        actor, recipients = _roles(step, context, pack["roles"])
        event = {
            "index": len(result["events"]), "step": step["id"], "kind": step["kind"], "actor": actor,
            "recipients": recipients, "accepted": True, "value": None, "text": "", "reused_prefix": False,
        }
        earlier = None
        if prefix_intact and len(prefix) > event["index"]:
            earlier = prefix[event["index"]]
            prefix_intact = bool(earlier.get("accepted")) and all(earlier[k] == event[k] for k in ("step", "kind", "actor", "recipients"))
        else:
            prefix_intact = False
        if step["kind"] == "act":
            obs, seen = _observe(pack, step, actor, inboxes[actor], context)
            event.update(observation=obs, visible_steps=seen)
            if prefix_intact:
                prefix_intact = earlier["observation"] == obs
            if mode == "scripted":
                reply = _scripted_reply(step, context)
                if prefix_intact:
                    prefix_intact = all(earlier[k] == reply[k] for k in ("value", "text"))
            elif prefix_intact:
                reply = {"value": earlier["value"], "text": earlier["text"]}
                if "provider" in earlier:
                    event["provider"] = copy.deepcopy(earlier["provider"])
            else:
                try:
                    decider = policy if mode == "custom" else model
                    reply = decider(copy.deepcopy(obs))
                except (OSError, ValueError, RuntimeError, TypeError, KeyError, IndexError) as error:
                    reply = {}
                    if isinstance(error, ParticipantCallError) or mode == "custom":
                        event["error"] = f"Participant call failed: {str(error)[:300]}"
                    else:
                        event["error"] = "The provider call failed before a valid action arrived."
            if not isinstance(reply, dict):
                reply = {}
            if mode == "live" and "_audit" in reply:
                event["provider"] = reply["_audit"]
            value, text = reply.get("value"), reply.get("text")
            valid = isinstance(value, str) and value in obs["options"] and isinstance(text, str) and len(text) <= 6000
            if not valid:
                event.update(accepted=False, value=value if isinstance(value, str) else None,
                             text=text[:6000] if isinstance(text, str) else "")
                event.setdefault("error", "Participant returned an invalid action or statement")
                result["events"].append(event)
                result["status"] = "incomplete"
                result["error"] = f"{event['step']}: {event['error']}"
                return result
            event.update(value=value, text=text)
        else:
            event.update(_announcement(step, context))
            if prefix_intact:
                prefix_intact = all(earlier[k] == event[k] for k in ("value", "text"))
        event["reused_prefix"] = prefix_intact
        if prefix_intact:
            result["shared_prefix_steps"] += 1
        anon = bool(_resolve(step.get("anonymous", False), context, visible=False))
        if anon:
            event["anonymous"] = True
        context["answers"][step["id"]] = event["value"]
        context["messages"][step["id"]] = event["text"]
        message = {"step": step["id"], "sender": actor, "value": event["value"], "text": event["text"]}
        anon_message = {"step": step["id"], "sender": "anonymous", "value": event["value"], "text": event["text"]}
        audience = list(recipients)
        if actor in inboxes and actor not in audience:
            audience.append(actor)
        for recipient in audience:
            inboxes[recipient].append(anon_message if (anon and recipient != actor) else message)
        result["events"].append(event)
    result["metrics"] = _scores(pack, context)
    return result


def condition_act_count(pack, condition_id):
    """Upper bound on participant act calls for one condition, skipping steps excluded by condition settings."""
    settings = pack["conditions"][condition_id].get("settings", {})
    total = 0
    for step in pack["protocol"]:
        if step["kind"] != "act":
            continue
        when = step.get("when")
        if isinstance(when, dict) and "op" not in when:
            excluded = False
            for path, expected in when.items():
                key = path.lstrip("$")
                if key.startswith("settings.") and not isinstance(expected, (dict, list)) and not (
                    isinstance(expected, str) and (WHOLE_REF.fullmatch(expected) or PLACEHOLDER.search(expected))
                ):
                    actual = _lookup(key, {"settings": settings})
                    if actual is MISSING or actual != expected:
                        excluded = True
                        break
            if excluded:
                continue
        total += 1
    return total


def run_study(pack, case_id, condition_id, mode="scripted", seed=0, policy=None, live_provider=None):
    """Run one independent episode. Scripted choices exercise the apparatus only."""
    return _run(pack, case_id, condition_id, mode, seed, policy, live_provider=live_provider)


def run_pair(pack, case_id, condition_ids, mode="scripted", seed=0, policy=None, live_provider=None, stop_on_failure=False):
    """Run two branches sharing observable action history until the first protocol divergence."""
    if not isinstance(condition_ids, (tuple, list)) or len(condition_ids) != 2 or condition_ids[0] == condition_ids[1]:
        raise ValueError("Choose two distinct conditions")
    # Check both intended branches before initiating any live request.
    for condition_id in condition_ids:
        _context(pack, case_id, condition_id)
    first = _run(pack, case_id, condition_ids[0], mode, seed, policy, live_provider=live_provider)
    if stop_on_failure and first["status"] != "complete":
        return [first]
    second = _run(pack, case_id, condition_ids[1], mode, seed, policy, prefix=first["events"],
                  live_provider=live_provider)
    return [first, second]
