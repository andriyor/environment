# Read rms.py output on stdin; print each run of quiet 50 ms blocks (RMS below argv[1], default 150).
import sys
limit = float(sys.argv[1]) if len(sys.argv) > 1 else 150
runs = []
for line in sys.stdin:
    t, rms = line.split()
    if float(rms) >= limit: continue
    t = float(t)
    if runs and t - runs[-1][1] < 0.12: runs[-1][1] = t
    else: runs.append([t, t])
for a, b in runs: print("quiet %.3f..%.3f (%.2fs)" % (a, b, b - a + 0.05))
