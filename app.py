"""Serve the student workbench on the loopback interface."""

import argparse
import json
import os
import re
import secrets
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from design_advisor import DesignAdvisor
from engine import ParticipantCallError, condition_act_count, run_pair, run_study, validate_pack
from providers import ParticipantProvider, provider_catalog
from workbench_version import WORKBENCH_COMMIT, WORKBENCH_VERSION


ROOT = Path(__file__).resolve().parent
MAX_BODY = 1_000_000
MAX_LIVE_CALLS = 400
MAX_REPETITIONS = 20
LIVE_SLOT = threading.BoundedSemaphore(1)
DEFAULT_CSP = (
    "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; "
    "object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
)
ASSET_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
}
STATIC_DOCS = {
    "team-structures.html": (
        "docs/team-structures.html",
        "text/html; charset=utf-8",
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; "
        "img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'",
    ),
    "team-structures.md": (
        "docs/team-structures.md",
        "text/markdown; charset=utf-8",
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    ),
    "team-structures-scoping-search.md": (
        "docs/team-structures-scoping-search.md",
        "text/markdown; charset=utf-8",
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    ),
    "references.bib": (
        "docs/references.bib",
        "text/plain; charset=utf-8",
        "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    ),
}


def expected_codespace_host(port):
    if os.environ.get("CODESPACES") != "true":
        return None
    name = os.environ.get("CODESPACE_NAME", "")
    domain = os.environ.get("GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN", "")
    if re.fullmatch(r"[a-z0-9-]+", name) and re.fullmatch(r"[a-z0-9.-]+", domain):
        return f"{name}-{port}.{domain}"
    return None


def allowed_origin(host, origin, port):
    local_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
    codespace = expected_codespace_host(port)
    if host in local_hosts:
        # GitHub's proxy can rewrite Host to the local listener while keeping Origin.
        return origin is None or origin == f"http://{host}" or (
            codespace is not None and origin == f"https://{codespace}"
        )
    return bool(codespace and host == codespace and origin in {None, f"https://{codespace}"})


def checked_pack(body):
    if not isinstance(body, dict) or not isinstance(body.get("pack"), dict):
        raise ValueError("Choose a valid study.")
    pack = body["pack"]
    validate_pack(pack)
    if len(pack["protocol"]) > 500 or len(pack["roles"]) > 30:
        raise ValueError("The workbench supports up to 500 steps and 30 roles in one study.")
    return pack


def prepare_run(body, pack):
    conditions = body.get("conditions")
    mode = body.get("mode", "scripted")
    if mode not in ("live", "scripted"):
        raise ValueError("Choose live or scripted mode.")
    valid_cases = {item["id"] for item in pack["cases"]}
    if "cases" in body and body["cases"] is not None:
        cases = body["cases"]
        if (not isinstance(cases, list) or not 1 <= len(cases) <= 50
                or any(not isinstance(c, str) or c not in valid_cases for c in cases)
                or len(set(cases)) != len(cases)):
            raise ValueError("Select one to fifty distinct cases in this study.")
    else:
        case = body.get("case")
        if not isinstance(case, str) or case not in valid_cases:
            raise ValueError("Choose a case in this study.")
        cases = [case]
    repetitions = body.get("repetitions", 1)
    if isinstance(repetitions, bool) or not isinstance(repetitions, int) or not 1 <= repetitions <= MAX_REPETITIONS:
        raise ValueError(f"Choose between 1 and {MAX_REPETITIONS} repetitions.")
    if (not isinstance(conditions, list) or not 1 <= len(conditions) <= 8
            or any(not isinstance(c, str) or c not in pack["conditions"] for c in conditions)
            or len(set(conditions)) != len(conditions)):
        raise ValueError("Select one to eight distinct study conditions.")

    per_case_calls = sum(condition_act_count(pack, c) for c in conditions)
    call_limit = per_case_calls * len(cases) * repetitions
    provider = None
    if mode == "live":
        if call_limit > MAX_LIVE_CALLS:
            raise ValueError(f"This selection could make {call_limit} API calls. "
                             f"Choose fewer conditions, cases, repetitions or rounds to stay within {MAX_LIVE_CALLS}.")
        connection = body.get("connection")
        if not isinstance(connection, dict):
            raise ValueError("Enter the provider, model and API key for this run.")
        provider = ParticipantProvider(connection)
        key = connection.get("api_key")
        if isinstance(key, str) and key and key in json.dumps(pack, ensure_ascii=False):
            raise ValueError("An API key also appears in the study. Remove it from the study before running.")
    return dict(pack=pack, cases=cases, conditions=conditions, repetitions=repetitions, mode=mode,
                provider=provider, call_limit=call_limit)


def execute_run(pack, cases, conditions, mode, provider, call_limit, repetitions=1):
    if isinstance(cases, str):
        cases = [cases]
    runs = []
    planned = [(rep, case_id, cond)
               for rep in range(1, repetitions + 1)
               for case_id in cases
               for cond in conditions]
    stopped = False
    for rep in range(1, repetitions + 1):
        seed = rep - 1
        for case_id in cases:
            if len(conditions) == 2:
                pair_runs = run_pair(pack, case_id, conditions, mode=mode, seed=seed,
                                     live_provider=provider, stop_on_failure=mode == "live")
                for run in pair_runs:
                    run["repetition"] = rep
                    runs.append(run)
                if mode == "live" and (len(pair_runs) < 2 or any(r["status"] != "complete" for r in pair_runs)):
                    stopped = True
                    break
            else:
                for condition in conditions:
                    run = run_study(pack, case_id, condition, mode=mode, seed=seed, live_provider=provider)
                    run["repetition"] = rep
                    runs.append(run)
                    if mode == "live" and run["status"] != "complete":
                        stopped = True
                        break
            if stopped:
                break
        if stopped:
            break
    remaining = planned[len(runs):]
    skipped_episodes = [{"repetition": rep, "case": case_id, "condition": cond}
                        for rep, case_id, cond in remaining]
    if len(cases) == 1 and repetitions == 1:
        skipped_conditions = conditions[len(runs):]
    else:
        skipped_conditions = list(dict.fromkeys(item["condition"] for item in skipped_episodes))
    payload = {
        "workbench_version": WORKBENCH_VERSION, "workbench_commit": WORKBENCH_COMMIT,
        "runs": runs, "call_limit": call_limit, "skipped_conditions": skipped_conditions,
        "usage": provider.usage.copy() if provider is not None else {"requests": 0},
    }
    if len(cases) > 1 or repetitions > 1:
        payload["batch"] = {"cases": cases, "conditions": conditions, "repetitions": repetitions,
                            "skipped_episodes": skipped_episodes}
    return payload


def acquire_live_slot():
    if not LIVE_SLOT.acquire(blocking=False):
        raise BlockingIOError("A provider request is already active in this workbench. Wait for it to finish.")


def request_design(body):
    if not isinstance(body, dict) or set(body) != {"idea", "connection"}:
        raise ParticipantCallError("Enter the research idea and your provider connection details.")
    advisor = DesignAdvisor(body["connection"])
    acquire_live_slot()
    try:
        return advisor.draft(body["idea"])
    finally:
        LIVE_SLOT.release()


def run_request(body, pack):
    prepared = prepare_run(body, pack)
    if prepared["mode"] == "scripted":
        return execute_run(**prepared)
    acquire_live_slot()
    try:
        return execute_run(**prepared)
    finally:
        LIVE_SLOT.release()


class LiveJob:
    """The public record contains progress and results. Credentials live in the worker only."""

    def __init__(self, call_limit):
        self.lock = threading.Lock()
        self.cancelled = threading.Event()
        self.id = secrets.token_urlsafe(24)
        self.call_limit = call_limit
        self.calls_completed = 0
        self.status = "running"
        self.result = {}

    def snapshot(self):
        with self.lock:
            payload = dict(self.result)
            payload.update(job_id=self.id, status=self.status, calls_completed=self.calls_completed,
                           call_limit=self.call_limit)
            return payload

    def cancel(self):
        with self.lock:
            if self.status == "running":
                self.cancelled.set()
                self.status = "cancelling"

    def finish(self, result, status):
        with self.lock:
            self.status = "cancelled" if self.cancelled.is_set() else status
            self.result = result


class JobProvider:
    def __init__(self, provider, job):
        self.provider = provider
        self.job = job
        self.metadata = provider.metadata
        self.system_prompt = provider.system_prompt
        self.usage = provider.usage

    def __call__(self, observation):
        if self.job.cancelled.is_set():
            raise ParticipantCallError("Run cancelled before this model call.")
        try:
            return self.provider(observation)
        finally:
            with self.job.lock:
                self.job.calls_completed += 1


JOBS = {}
JOBS_LOCK = threading.Lock()
JOB_TTL = 15 * 60
JOB_ROUTE = re.compile(r"/api/jobs/([A-Za-z0-9_-]{32})(/cancel)?")


def expire_job(job_id):
    with JOBS_LOCK:
        JOBS.pop(job_id, None)


def start_job(body, pack):
    if body.get("mode") != "live":
        raise ValueError("Choose live mode to start a provider job.")
    prepared = prepare_run(body, pack)
    job = LiveJob(prepared["call_limit"])
    prepared["provider"] = JobProvider(prepared["provider"], job)
    acquire_live_slot()
    try:
        with JOBS_LOCK:
            # Keep at most four completed results plus the current job in memory.
            while len(JOBS) >= 5:
                oldest = next(iter(JOBS))
                del JOBS[oldest]
            JOBS[job.id] = job

        def work():
            try:
                result = execute_run(**prepared)
                job.finish(result, "complete")
            except Exception:
                job.finish({"error": "The run could not finish. Check the study definition."}, "failed")
            finally:
                # Timer retains only the ID, even if an older result is evicted early.
                prepared.clear()
                LIVE_SLOT.release()
                timer = threading.Timer(JOB_TTL, expire_job, args=(job.id,))
                timer.daemon = True
                timer.start()

        worker = threading.Thread(target=work, name="study-run", daemon=True)
        worker.start()
    except Exception:
        expire_job(job.id)
        LIVE_SLOT.release()
        raise
    return job.snapshot()


def lookup_job(job_id):
    with JOBS_LOCK:
        return JOBS.get(job_id)


class WorkbenchHandler(BaseHTTPRequestHandler):
    server_version = f"AgentStudy/{WORKBENCH_VERSION}"

    def log_request(self, code="-", size="-"):
        # Query strings, headers and request bodies never enter the access log.
        self.log_message("%s %s", self.command, str(code))

    def send_payload(self, status, payload, content_type="application/json; charset=utf-8", csp=None):
        if not isinstance(payload, bytes):
            payload = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", csp or DEFAULT_CSP)
        self.end_headers()
        self.wfile.write(payload)

    def local_request(self):
        return allowed_origin(self.headers.get("Host", ""), self.headers.get("Origin"),
                              self.server.server_address[1])

    def do_GET(self):
        if not self.local_request():
            self.send_payload(403, {"error": "Open this page from your own workbench address."})
            return
        match = JOB_ROUTE.fullmatch(self.path)
        if match and not match.group(2):
            self.send_job(match.group(1))
            return
        if self.path == "/api/providers":
            self.send_payload(200, {"providers": provider_catalog(), "max_live_calls": MAX_LIVE_CALLS})
            return
        if self.path == "/api/studies":
            try:
                packs = [json.loads(path.read_text(encoding="utf-8"))
                         for path in sorted((ROOT / "studies").glob("*.json"))]
                packs.sort(key=lambda p: (p.get("display_order", 100), p.get("title", "")))
            except (OSError, ValueError, TypeError) as error:
                self.send_payload(500, {"error": f"A study file could not be loaded. {error}"})
                return
            self.send_payload(200, {"studies": packs, "workbench_version": WORKBENCH_VERSION,
                                    "workbench_commit": WORKBENCH_COMMIT})
            return
        relative = "index.html" if self.path == "/" else self.path.removeprefix("/")
        if relative in STATIC_DOCS:
            doc_rel, content_type, csp = STATIC_DOCS[relative]
            doc_path = ROOT / doc_rel
            if doc_path.is_file():
                self.send_payload(200, doc_path.read_bytes(), content_type, csp=csp)
                return
        if re.fullmatch(r"[A-Za-z0-9_-]+\.(html|js|css|svg)", relative):
            asset = ROOT / "web" / relative
            if asset.is_file():
                self.send_payload(200, asset.read_bytes(), ASSET_TYPES[asset.suffix])
                return
        self.send_payload(404, {"error": "Page not found."})

    def send_job(self, job_id, cancel=False):
        job = lookup_job(job_id)
        if job is None:
            self.send_payload(404, {"error": "This run has expired or belongs to another workbench."})
            return
        if cancel:
            job.cancel()
        self.send_payload(200, job.snapshot())

    def do_POST(self):
        if not self.local_request():
            self.send_payload(403, {"error": "Open this page from your own workbench address."})
            return
        match = JOB_ROUTE.fullmatch(self.path)
        cancel_job = bool(match and match.group(2))
        if self.path not in {"/api/validate", "/api/run", "/api/jobs", "/api/design"} and not cancel_job:
            self.send_payload(404, {"error": "Page not found."})
            return
        if self.headers.get_content_type() != "application/json":
            self.send_payload(415, {"error": "Expected a JSON request."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                self.send_payload(413, {"error": "Choose a study file smaller than 1 MB."})
                return
            body = json.loads(self.rfile.read(length))
            if cancel_job:
                self.send_job(match.group(1), cancel=True)
                return
            if self.path == "/api/design":
                result = request_design(body)
            else:
                pack = checked_pack(body)
                if self.path == "/api/jobs":
                    result = start_job(body, pack)
                elif self.path == "/api/validate":
                    result = {"valid": True}
                else:
                    result = run_request(body, pack)
        except BlockingIOError as error:
            self.send_payload(409, {"error": str(error)})
            return
        except ParticipantCallError as error:
            self.send_payload(400, {"error": str(error)})
            return
        except (ValueError, TypeError, KeyError, IndexError, RecursionError) as error:
            message = ("Could not read the design request." if self.path == "/api/design"
                       else f"Could not use this study. {error}")
            self.send_payload(400, {"error": message})
            return
        except Exception:
            self.send_payload(500, {"error": "The workbench encountered an unexpected error."})
            return
        self.send_payload(202 if self.path == "/api/jobs" else 200, result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", action="version", version=WORKBENCH_VERSION)
    parser.add_argument("--port", type=int, default=8765, help="Local port (default 8765)")
    parser.add_argument("--no-browser", action="store_true", help="Print the address without opening it")
    args = parser.parse_args()
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", args.port), WorkbenchHandler)
    except OSError as error:
        sys.exit(f"Cannot start the workbench: {error}. Try python3 app.py --port 8766.")
    url = f"http://127.0.0.1:{httpd.server_address[1]}/"
    print(f"Agent Study Workbench\n{url}\nPress Ctrl+C to stop.", flush=True)
    if not args.no_browser and not expected_codespace_host(httpd.server_address[1]):
        threading.Timer(0.4, webbrowser.open, args=(url,)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
