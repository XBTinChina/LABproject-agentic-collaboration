#!/usr/bin/env bash
# Start one workbench per Codespace, including after a stopped Codespace resumes.
set -eu
cd "$(dirname "$0")/.."
umask 077
runtime_dir="${TMPDIR:-/tmp}/maio-workbench-$(id -u)"
mkdir -p "$runtime_dir"
if ! curl --noproxy '*' --fail --silent --max-time 2 http://127.0.0.1:8765/api/studies >/dev/null 2>&1; then
  nohup flock -n "$runtime_dir/start.lock" python3 -u app.py --no-browser \
    </dev/null >>"$runtime_dir/server.log" 2>&1 &
fi
for attempt in {1..25}; do
  if curl --noproxy '*' --fail --silent --max-time 1 http://127.0.0.1:8765/api/studies >/dev/null 2>&1; then
    echo 'Workbench ready. Open port 8765 in the Ports panel.'
    exit 0
  fi
  sleep 0.2
done
echo "Workbench did not respond on port 8765. See $runtime_dir/server.log or run python3 app.py --no-browser in the terminal." >&2
exit 1
