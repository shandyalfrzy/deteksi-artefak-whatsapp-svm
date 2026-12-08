"""Launcher must recognize its services and never stop unrelated processes."""
import importlib.util
from pathlib import Path
import json
import os
import subprocess
import sys
import pytest

spec = importlib.util.spec_from_file_location('tracepix_launcher', Path(__file__).resolve().parents[2]/'scripts/run.py')
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


def test_backend_identity_and_mode(monkeypatch):
    def response(path, port):
        return json.dumps({'info': {'title': 'TracePix API'}} if path == '/openapi.json' else {'status': 'ok', 'mode': 'simulated'}).encode()
    monkeypatch.setattr(launcher, 'request', response)
    assert launcher.backend_ready('simulated')
    assert not launcher.backend_ready('real')
    monkeypatch.setattr(launcher, 'request', lambda *args: b'{"status":"ok","mode":"simulated"}')
    assert not launcher.backend_ready('simulated')


def test_busy_port_is_rejected_before_starting_anything(monkeypatch):
    monkeypatch.setattr(sys, 'argv', ['run.py', '--mode', 'real', '--no-browser'])
    monkeypatch.setattr(launcher, 'occupied', lambda port: True)
    monkeypatch.setattr(launcher, 'backend_ready', lambda mode: False)
    with pytest.raises(RuntimeError, match='8000'):
        launcher.main()


def test_existing_servers_are_reused_without_bootstrap(monkeypatch):
    monkeypatch.setattr(sys, 'argv', ['run.py', '--mode', 'simulated', '--no-browser'])
    monkeypatch.setattr(launcher, 'occupied', lambda port: True)
    monkeypatch.setattr(launcher, 'backend_ready', lambda mode: True)
    monkeypatch.setattr(launcher, 'frontend_ready', lambda: True)
    monkeypatch.setattr(launcher, 'run', lambda *args, **kwargs: pytest.fail('Must not install or build when reusing servers'))
    assert launcher.main() == 0


def test_shutdown_only_stops_owned_process():
    options = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {'start_new_session': True}
    owned = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)'], **options)
    unrelated = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(60)'], **options)
    try:
        launcher.stop(owned)
        assert owned.poll() is not None
        assert unrelated.poll() is None
    finally:
        launcher.stop(owned)
        launcher.stop(unrelated)
