"""Builds demo/game.js from the parts in demo/src/.

The whole game runs inside one function, VOLYA_MAIN, so the parts are not
modules: they are consecutive slices of that function and share its scope.
00-main-begin.js opens the function and 99-start-and-boot.js closes it.
Edit the parts, then run:  python build.py   (from the demo folder)
and commit both src/ and the rebuilt game.js (GitHub Pages serves game.js).
"""
import io, os, sys
here = os.path.dirname(os.path.abspath(__file__))
src_dir = os.path.join(here, 'src')
parts = sorted(f for f in os.listdir(src_dir) if f.endswith('.js'))
out = ''.join(io.open(os.path.join(src_dir, f), encoding='utf-8', newline='').read() for f in parts)
target = os.path.join(here, 'game.js')
old = io.open(target, encoding='utf-8', newline='').read() if os.path.exists(target) else None
if '--check' in sys.argv:
    sys.exit(0 if old == out else 'game.js is out of date: run python build.py')
io.open(target, 'w', encoding='utf-8', newline='').write(out)
print('game.js: %d parts, %d lines%s' % (len(parts), out.count('\n'), '' if old != out else ' (unchanged)'))
