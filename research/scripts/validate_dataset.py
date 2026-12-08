import sys
from .pipeline import run
if __name__ == '__main__':
    sys.argv.insert(1, 'validate')
    run()
