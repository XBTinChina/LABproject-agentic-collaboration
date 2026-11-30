"""Identify the running workbench in a Git checkout or a downloaded archive."""
from pathlib import Path
import re
import subprocess


def checkout_commit(root):
    # An extracted archive inside someone else's Git checkout has no HEAD of its own.
    if not (root / ".git").exists():
        return None
    try:
        result = subprocess.run(["git", "--git-dir", str(root / ".git"), "rev-parse", "HEAD"],
                                cwd=root, capture_output=True, timeout=2, check=True)
    except (OSError, subprocess.SubprocessError):
        return None
    sha = result.stdout.strip()
    return sha.decode("ascii") if re.fullmatch(rb"(?:[0-9a-f]{40}|[0-9a-f]{64})", sha) else None


ROOT = Path(__file__).resolve().parent
WORKBENCH_VERSION = (ROOT / "VERSION").read_text(encoding="ascii").strip()
WORKBENCH_COMMIT = checkout_commit(ROOT)
