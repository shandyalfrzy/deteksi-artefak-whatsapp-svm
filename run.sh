#!/usr/bin/env sh
set -eu
trace_root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if [ -x "$trace_root/backend/.venv/bin/python" ]; then
    trace_python="$trace_root/backend/.venv/bin/python"
elif command -v python3 >/dev/null 2>&1; then
    trace_python=python3
else
    echo 'Python 3.11+ belum ditemukan. Instal Python terlebih dahulu.' >&2
    exit 1
fi
exec "$trace_python" "$trace_root/scripts/run.py" --mode "${DATASET_MODE:-simulated}" "$@"
