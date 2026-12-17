"""Start Spencer's private search service without requiring account setup."""

import argparse
import os
import secrets
import subprocess
import sys
import time
from pathlib import Path


def docker_ready() -> bool:
    return subprocess.run(["docker", "info"], capture_output=True).returncode == 0

parser = argparse.ArgumentParser()
parser.add_argument("action", choices=("start", "stop"))
command = (
    ["up", "-d", "search"]
    if parser.parse_args().action == "start"
    else ["stop", "search"]
)

if command[0] == "up" and os.environ.get("SPENCER_ENRICHMENT_ENABLED", "true").lower() != "true":
    print("Product research is disabled; not starting the search service.")
    sys.exit()

if command[0] == "up" and not docker_ready() and sys.platform == "darwin":
    print("Starting Docker Desktop...", flush=True)
    subprocess.run(["open", "-a", "Docker"], check=True)
    deadline = time.time() + 120
    while not docker_ready():
        if time.time() > deadline:
            sys.exit("Docker Desktop did not start within 2 minutes.")
        time.sleep(2)

subprocess.run(
    ["docker", "compose", *command],
    cwd=Path(__file__).resolve().parents[1],
    env={
        **os.environ,
        "SPENCER_SEARCH_SECRET": os.environ.get("SPENCER_SEARCH_SECRET")
        or secrets.token_hex(32),
    },
    check=True,
)
