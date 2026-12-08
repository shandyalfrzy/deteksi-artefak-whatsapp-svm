"""One-command local launcher. Only stops processes started by this launcher."""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import time
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / '.tracepix'
FRONTEND = ROOT / 'frontend'
PYTHON = ROOT / 'backend' / '.venv' / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
URL = 'http://127.0.0.1:3000'


def request(path: str, port: int) -> bytes:
    with urllib.request.urlopen(f'http://127.0.0.1:{port}{path}', timeout=3) as response:
        return response.read()


def occupied(port: int) -> bool:
    with socket.socket() as connection:
        connection.settimeout(1)
        return connection.connect_ex(('127.0.0.1', port)) == 0


def backend_ready(mode: str) -> bool:
    try:
        schema = json.loads(request('/openapi.json', 8000))
        health = json.loads(request('/api/v1/health', 8000))
        return schema.get('info', {}).get('title') == 'TracePix API' and health.get('status') == 'ok' and health.get('mode') == mode
    except (OSError, ValueError):
        return False


def frontend_ready() -> bool:
    try:
        return b'TracePix' in request('/', 3000)
    except OSError:
        return False


def run(command: list[str], cwd: Path = ROOT, env: dict | None = None) -> None:
    subprocess.run(command, cwd=cwd, env=env, check=True)


def fingerprint() -> str:
    paths = list((FRONTEND / 'app').rglob('*')) + list((FRONTEND / 'public').rglob('*'))
    paths += [p for p in FRONTEND.iterdir() if p.is_file() and p.suffix in {'.json', '.mjs', '.ts', '.js'} and p.name != 'next-env.d.ts']
    digest = hashlib.sha256()
    for path in sorted(p for p in paths if p.is_file() and not p.name.endswith('.tsbuildinfo')):
        digest.update(path.relative_to(FRONTEND).as_posix().encode())
        digest.update(path.read_bytes())
    return digest.hexdigest()


def stop(process: subprocess.Popen) -> None:
    if process.poll() is not None:
        return
    if os.name == 'nt':
        subprocess.run(['taskkill', '/PID', str(process.pid), '/T', '/F'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        os.killpg(process.pid, signal.SIGTERM)
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()


def main() -> int:
    if sys.version_info < (3, 11):
        raise RuntimeError('Gunakan Python 3.11 atau lebih baru.')
    parser = argparse.ArgumentParser(description='TracePix local production launcher')
    parser.add_argument('--mode', choices=['real', 'simulated'], required=True)
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--check', action='store_true', help='Inspect readiness without changing files or starting services')
    args = parser.parse_args()
    print(f'\nTRACEPIX / {"SIMULATION MODE - bukan penelitian WhatsApp asli" if args.mode == "simulated" else "REAL DATA MODE"}', flush=True)
    if args.check:
        print(json.dumps({'python_environment': PYTHON.exists(), 'frontend_dependencies': (FRONTEND/'node_modules/next').exists(),
                          'production_build': (FRONTEND/'.next/BUILD_ID').exists(), 'backend_ready': backend_ready(args.mode),
                          'frontend_ready': frontend_ready()}, indent=2))
        return 0

    # Reuse only services whose HTTP identity and requested mode match.
    reuse_backend = occupied(8000)
    reuse_frontend = occupied(3000)
    if reuse_backend and not backend_ready(args.mode):
        raise RuntimeError('Port 8000 dipakai layanan lain atau mode berbeda. Hentikan terminal backend lama lalu jalankan ulang.')
    if reuse_frontend and not frontend_ready():
        raise RuntimeError('Port 3000 dipakai layanan lain. Hentikan layanan tersebut atau gunakan terminal TracePix yang sudah berjalan.')
    if reuse_backend and reuse_frontend:
        print(f'TracePix sudah berjalan: {URL}\nTidak membuat server duplikat.', flush=True)
        if not args.no_browser:
            webbrowser.open(URL)
        return 0

    if not PYTHON.exists():
        print('Menyiapkan virtual environment Python...', flush=True)
        run([sys.executable, '-m', 'venv', str(ROOT/'backend/.venv')])
    if Path(sys.prefix).resolve() != (ROOT/'backend/.venv').resolve():
        return subprocess.call([str(PYTHON), str(Path(__file__).resolve()), *sys.argv[1:]], cwd=ROOT)

    STATE.mkdir(exist_ok=True)
    if not reuse_backend:
        modules = ['fastapi', 'uvicorn', 'numpy', 'scipy', 'skimage', 'cv2', 'PIL', 'sklearn', 'pandas', 'multipart', 'joblib']
        if any(importlib.util.find_spec(name) is None for name in modules):
            print('Memasang dependensi backend (perlu internet saat pertama kali)...', flush=True)
            run([str(PYTHON), '-m', 'pip', 'install', '-r', 'backend/requirements.txt'])
        if args.mode == 'simulated' and not all((ROOT/f'models/simulated/{name}.joblib').exists() for name in ['svm', 'knn', 'random_forest']):
            print('Menyiapkan 30 pasangan sintetis dan model demo...', flush=True)
            run([str(PYTHON), '-m', 'research.scripts.simulate_compression', '--count', '30'])
            run([str(PYTHON), '-m', 'research.scripts.pipeline', 'train', '--mode', 'simulated'])
            for experiment in ['ablation', 'robustness']:
                run([str(PYTHON), '-m', 'research.scripts.experiments', experiment, '--mode', 'simulated'])

    if not reuse_frontend:
        import shutil
        node = shutil.which('node')
        npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
        if not node or not npm:
            raise RuntimeError('Node.js dan npm harus terpasang. Instal Node.js lalu buka ulang launcher.')
        if not (FRONTEND/'node_modules/next/dist/bin/next').exists():
            print('Memasang dependensi frontend...', flush=True)
            run([npm, 'ci'], cwd=FRONTEND)
        stamp = STATE/'frontend-build.sha256'
        source_hash = fingerprint()
        if not (FRONTEND/'.next/BUILD_ID').exists() or not stamp.exists() or stamp.read_text() != source_hash:
            print('Membangun frontend produksi. Build berikutnya hanya saat kode berubah...', flush=True)
            run([npm, 'run', 'build'], cwd=FRONTEND)
            stamp.write_text(fingerprint())

    processes: list[subprocess.Popen] = []
    logs = []
    env = os.environ.copy()
    env['DATASET_MODE'] = args.mode
    options = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {'start_new_session': True}
    def launch(command: list[str], name: str, cwd: Path) -> subprocess.Popen:
        log = (STATE/f'{name}.log').open('w', encoding='utf-8')
        logs.append(log)
        process = subprocess.Popen(command, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT, **options)
        processes.append(process)
        return process
    try:
        if not reuse_backend:
            launch([str(PYTHON), '-m', 'uvicorn', 'app.main:app', '--app-dir', 'backend', '--host', '127.0.0.1', '--port', '8000'], 'backend', ROOT)
        if not reuse_frontend:
            launch([node, str(FRONTEND/'node_modules/next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', '3000'], 'frontend', FRONTEND)
        deadline = time.monotonic() + 120
        while not (backend_ready(args.mode) and frontend_ready()):
            if any(process.poll() is not None for process in processes):
                raise RuntimeError(f'Server berhenti saat startup. Baca log di {STATE}')
            if time.monotonic() >= deadline:
                raise RuntimeError(f'Server belum siap setelah 120 detik. Baca log di {STATE}')
            time.sleep(1)
        print(f'\nSiap! {URL}\nAPI: http://127.0.0.1:8000/docs\nBiarkan jendela ini terbuka. Ctrl+C untuk menghentikan server yang diluncurkan di sini.\nLog: {STATE}', flush=True)
        if not args.no_browser:
            webbrowser.open(URL)
        while all(process.poll() is None for process in processes):
            time.sleep(1)
        raise RuntimeError(f'Salah satu server berhenti. Baca log di {STATE}')
    finally:
        for process in reversed(processes):
            stop(process)
        for log in logs:
            log.close()


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print('\nTracePix dihentikan.')
        raise SystemExit(0)
    except (OSError, RuntimeError, subprocess.CalledProcessError) as exc:
        print(f'\nGAGAL: {exc}', file=sys.stderr)
        raise SystemExit(1)
