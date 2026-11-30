"""Inspect and run a study pack without the browser interface."""
import argparse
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", action="version", version=WORKBENCH_VERSION)
    parser.add_argument("--list", action="store_true", help="Show studies, case IDs and condition IDs.")
    parser.add_argument("--study", help="Built-in study ID or path to your edited JSON file.")
    parser.add_argument("--case", help="Case ID. Default: first case in the file.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--condition", help="Run one condition. Default: first condition in the file.")
    group.add_argument("--pair", nargs=2, metavar=("A", "B"), help="Compare two different named conditions.")
    group.add_argument("--first-pair", action="store_true", help="Compare the first two conditions.")
    parser.add_argument("--live", action="store_true", help="Use the configured model API. Model usage may incur charges.")
    parser.add_argument("--provider", choices=[p["id"] for p in provider_catalog()],
                        help="Use the same provider adapter as the web interface. Set MAIO_API_KEY in your environment.")
    parser.add_argument("--model", help="Provider model ID or Azure deployment name (default: provider preset).")
    parser.add_argument("--region", choices=["global", "cn"], help="Region of a Kimi account.")
    parser.add_argument("--resource", help="Azure resource name, without a URL.")
    parser.add_argument("--seed", type=int, default=0, help="Seed recorded for the run. Hosted model reproducibility varies.")
    parser.add_argument("--output", type=Path, help="Save the study definition, exact events and scores as JSON. Replaces the named output file.")
    args = parser.parse_args()
    if args.list:
        for path, pack in study_files():
            print(f"{pack['id']}  {pack['title']}")
            print("  Cases:      " + ", ".join(str(c["id"]) for c in pack["cases"]))
            print("  Conditions: " + ", ".join(pack["conditions"]))
        return 0
    if not args.study:
        parser.error("Supply --study or use --list.")
    pack = find_study(args.study)
    case = args.case or pack["cases"][0]["id"]
    available = list(pack["conditions"])
    mode = "live" if args.live else "scripted"
    if args.first_pair and len(available) < 2:
        parser.error("The study needs at least two conditions to use --first-pair.")
    pair = available[:2] if args.first_pair else args.pair
    if pair and pair[0] == pair[1]:
        parser.error("Select two different conditions.")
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
    if pair:
        runs = run_pair(pack, case, pair, mode=mode, seed=args.seed, live_provider=provider,
                        stop_on_failure=mode == "live")
    else:
        condition = args.condition or available[0]
        runs = [run_study(pack, case, condition, mode=mode, seed=args.seed, live_provider=provider)]
    bundle = {"workbench_version": WORKBENCH_VERSION, "workbench_commit": WORKBENCH_COMMIT,
              "study_definition": pack, "runs": runs}
    if args.output:
        write_bundle(args.output, bundle)
    if mode == "scripted":
        print("Scripted walkthrough. Outcomes illustrate the rules of the study.")
    for run in runs:
        print(f"{run['condition']} | {run['status']} | " + json.dumps(run["metrics"], ensure_ascii=False))
        if run.get("error"):
            print(run["error"], file=sys.stderr)
    if args.output:
        print(f"Saved {args.output.resolve()}")
    return int(any(run["status"] in {"failed", "incomplete", "invalid", "error"} for run in runs))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, IndexError, TypeError, RuntimeError) as exc:
        print(f"Could not run study: {exc}", file=sys.stderr)
        sys.exit(2)
