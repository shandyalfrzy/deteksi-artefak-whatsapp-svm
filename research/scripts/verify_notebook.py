"""Execute the research notebook with the current interpreter, save actual outputs."""
import sys
import nbformat
from nbclient import NotebookClient
from .pipeline import ROOT


def run():
    notebook = nbformat.read(ROOT/'research/notebooks/TracePix_Research.ipynb', as_version=4)
    client = NotebookClient(notebook, timeout=600, resources={'metadata': {'path': str(ROOT)}})
    client.create_kernel_manager()
    client.km.kernel_spec.argv = [sys.executable, '-m', 'ipykernel_launcher', '-f', '{connection_file}']
    client.execute()
    target = ROOT/'outputs/simulated/TracePix_Research.executed.ipynb'
    target.parent.mkdir(parents=True, exist_ok=True)
    nbformat.write(notebook, target)
    print(target)


if __name__ == '__main__':
    run()
