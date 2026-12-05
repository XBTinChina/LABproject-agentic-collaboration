"""Inspect and run a study pack without the browser interface."""
import argparse
import csv
import json
import os
from pathlib import Path
import sys
import tempfile

from engine import run_pair, run_study
from providers import ParticipantProvider, provider_catalog
from workbench_version import WORKBENCH_COMMIT, WORKBENCH_VERSION


STUDIES = Path(__file__).resolve().parent / "studies"


def load_pack_file(path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


def study_files():
    return [(path, load_pack_file(path)) for path in sorted(STUDIES.glob("*.json"))]


def find_study(value):
    path = Path(value)
    if path.is_file():
        return load_pack_file(path)
    for path, pack in study_files():
        if value in (path.stem, pack["id"]):
            return pack
    raise ValueError(f"Unknown study {value!r}. Run with --list to see the available IDs.")


def write_bundle(path, bundle):
    """Write a complete run bundle or leave any previous output intact."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    scratch_path = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as file:
            scratch_path = Path(file.name)
            json.dump(bundle, file, ensure_ascii=False, indent=2)
            file.write("\n")
        os.replace(scratch_path, path)
    finally:
        if scratch_path is not None and scratch_path.exists():
            scratch_path.unlink()


def write_csv(path, runs):
    """Write a tidy per-episode scores table atomically."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    metric_keys = []
    for run in runs:
        for key in run.get("metrics", {}):
            if key not in metric_keys:
                metric_keys.append(key)
    columns = ["study", "case", "repetition", "condition", "mode", "provider", "model", "status",
               "workbench_version", "workbench_commit", *metric_keys]
    scratch_path = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", newline="", dir=path.parent, delete=False) as file:
            scratch_path = Path(file.name)
            writer = csv.DictWriter(file, fieldnames=columns)
            writer.writeheader()
            for run in runs:
                prov = run.get("provider") or {}
                row = {
                    "study": run.get("study", ""),
                    "case": run.get("case", ""),
                    "repetition": run.get("repetition", 1),
                    "condition": run.get("condition", ""),
                    "mode": run.get("mode", ""),
                    "provider": prov.get("provider", ""),
                    "model": prov.get("model", ""),
                    "status": run.get("status", ""),
                    "workbench_version": WORKBENCH_VERSION,
                    "workbench_commit": WORKBENCH_COMMIT or "",
                }
                for key in metric_keys:
                    val = run.get("metrics", {}).get(key, "")
                    row[key] = "" if val is None else val
                writer.writerow(row)
        os.replace(scratch_path, path)
    finally:
        if scratch_path is not None and scratch_path.exists():
            scratch_path.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", action="version", version=WORKBENCH_VERSION)
    parser.add_argument("--list", action="store_true", help="Show studies, case IDs and condition IDs.")
    parser.add_argument("--study", help="Built-in study ID or path to your edited JSON file.")
    case_group = parser.add_mutually_exclusive_group()
    case_group.add_argument("--case", help="Case ID. Default: first case in the file.")
    case_group.add_argument("--cases", nargs="+", metavar="CASE", help="Run multiple named case IDs.")
    case_group.add_argument("--all-cases", action="store_true", help="Run every case in the study.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--condition", help="Run one condition. Default: first condition in the file.")
    group.add_argument("--pair", nargs=2, metavar=("A", "B"), help="Compare two different named conditions.")
    group.add_argument("--first-pair", action="store_true", help="Compare the first two conditions.")
    group.add_argument("--conditions", nargs="+", metavar="COND", help="Run one or more named conditions.")
    group.add_argument("--all-conditions", action="store_true", help="Run every condition in the study.")
    parser.add_argument("--repetitions", type=int, default=1,
                        help="Number of repetitions per case (seed increments each repetition; default 1).")
    parser.add_argument("--live", action="store_true", help="Use the configured model API. Model usage may incur charges.")
    parser.add_argument("--provider", choices=[p["id"] for p in provider_catalog()],
                        help="Use the same provider adapter as the web interface. Set MAIO_API_KEY in your environment.")
    parser.add_argument("--model", help="Provider model ID or Azure deployment name (default: provider preset).")
    parser.add_argument("--region", choices=["global", "cn"], help="Region of a Kimi account.")
    parser.add_argument("--resource", help="Azure resource name, without a URL.")
    parser.add_argument("--seed", type=int, default=0, help="Starting seed recorded for the run. Hosted model reproducibility varies.")
    parser.add_argument("--output", type=Path, help="Save the study definition, exact events and scores as JSON. Replaces the named output file.")
    parser.add_argument("--csv", type=Path, help="Save a merged per-episode scores table as CSV. Replaces the named file.")
    args = parser.parse_args()
    if args.list:
        for path, pack in study_files():
            print(f"{pack['id']}  {pack['title']}")
            print("  Cases:      " + ", ".join(str(c["id"]) for c in pack["cases"]))
            print("  Conditions: " + ", ".join(pack["conditions"]))
        return 0
    if not args.study:
        parser.error("Supply --study or use --list.")
    if args.repetitions < 1:
        parser.error("--repetitions must be at least 1.")
    pack = find_study(args.study)
    all_case_ids = [c["id"] for c in pack["cases"]]
    if args.all_cases:
        cases = all_case_ids
    elif args.cases:
        if len(set(args.cases)) != len(args.cases):
            parser.error("List distinct case IDs for --cases.")
        cases = args.cases
    else:
        cases = [args.case or all_case_ids[0]]
    available = list(pack["conditions"])
    mode = "live" if args.live else "scripted"
    if args.first_pair and len(available) < 2:
        parser.error("The study needs at least two conditions to use --first-pair.")
    if args.all_conditions:
        selected_conditions = available
    elif args.conditions:
        if len(set(args.conditions)) != len(args.conditions):
            parser.error("List distinct condition IDs for --conditions.")
        selected_conditions = args.conditions
    elif args.first_pair:
        selected_conditions = available[:2]
    elif args.pair:
        if args.pair[0] == args.pair[1]:
            parser.error("Select two different conditions.")
        selected_conditions = list(args.pair)
    else:
        selected_conditions = [args.condition or available[0]]
    if args.provider and not args.live:
        parser.error("Use --live with --provider to send a request to a model.")
    if not args.provider and any((args.model, args.region, args.resource)):
        parser.error("Choose --provider when supplying model connection options.")
    provider = None
    if args.provider:
        preset = next(p for p in provider_catalog() if p["id"] == args.provider)
        provider = ParticipantProvider({
            "provider": args.provider, "model": args.model or os.environ.get("MAIO_MODEL") or preset["model"],
            "api_key": os.environ.get("MAIO_API_KEY", ""), "region": args.region, "resource": args.resource,
        })
    runs = []
    stopped = False
    for rep in range(1, args.repetitions + 1):
        seed = args.seed + rep - 1
        for case_id in cases:
            if len(selected_conditions) == 2:
                pair_runs = run_pair(pack, case_id, selected_conditions, mode=mode, seed=seed,
                                     live_provider=provider, stop_on_failure=mode == "live")
                for run in pair_runs:
                    run["repetition"] = rep
                    runs.append(run)
                if mode == "live" and (len(pair_runs) < 2 or any(r["status"] != "complete" for r in pair_runs)):
                    stopped = True
                    break
            else:
                for cond in selected_conditions:
                    run = run_study(pack, case_id, cond, mode=mode, seed=seed, live_provider=provider)
                    run["repetition"] = rep
                    runs.append(run)
                    if mode == "live" and run["status"] != "complete":
                        stopped = True
                        break
            if stopped:
                break
        if stopped:
            break
    bundle = {"workbench_version": WORKBENCH_VERSION, "workbench_commit": WORKBENCH_COMMIT,
              "study_definition": pack, "runs": runs}
    if len(cases) > 1 or args.repetitions > 1:
        bundle["batch"] = {"cases": cases, "conditions": selected_conditions, "repetitions": args.repetitions}
    if args.output:
        write_bundle(args.output, bundle)
    if args.csv:
        write_csv(args.csv, runs)
    if mode == "scripted":
        print("Scripted walkthrough. Outcomes illustrate the rules of the study.")
    is_batch = len(cases) > 1 or args.repetitions > 1
    for run in runs:
        prefix = f"{run['case']} | rep {run['repetition']} | " if is_batch else ""
        print(f"{prefix}{run['condition']} | {run['status']} | " + json.dumps(run["metrics"], ensure_ascii=False))
        if run.get("error"):
            print(run["error"], file=sys.stderr)
    if args.output:
        print(f"Saved {args.output.resolve()}")
    if args.csv:
        print(f"Saved CSV {args.csv.resolve()}")
    return int(any(run["status"] in {"failed", "incomplete", "invalid", "error"} for run in runs))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, IndexError, TypeError, RuntimeError) as exc:
        print(f"Could not run study: {exc}", file=sys.stderr)
        sys.exit(2)
