"""blender -b --factory-startup -P tools/blender/build.py -- valkyrie [part ...]"""
import sys, os, importlib, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[sys.argv.index("--") + 1:]
mod = importlib.import_module(args[0])
for p in args[1:] or list(mod.PARTS):
    t = time.time()
    try:
        mod.PARTS[p]()
        print(f"  {p} {time.time() - t:.1f}s", flush=True)
    except Exception:
        traceback.print_exc()
        print("FAILED", args[0], p, flush=True)
