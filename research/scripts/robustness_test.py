import sys
from .experiments import run
if __name__ == '__main__':
    sys.argv.insert(1, 'robustness')
    run()
