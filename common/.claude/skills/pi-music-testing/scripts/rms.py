# Tail a raw s16le stereo 44.1k file; print wall time and RMS every 50 ms of audio as it arrives.
import os, sys, time, struct, math
path, secs = sys.argv[1], float(sys.argv[2])
f = open(path, "rb"); f.seek(0, 2)
chunk = 44100 * 4 // 20
end = time.time() + secs
buf = b""
while time.time() < end:
    b = f.read(chunk - len(buf))
    if not b:
        time.sleep(0.005); continue
    buf += b
    if len(buf) < chunk: continue
    n = len(buf) // 2
    s = struct.unpack("<%dh" % n, buf)
    rms = math.sqrt(sum(x * x for x in s) / n)
    print("%.3f %d" % (time.time(), rms), flush=True)
    buf = b""
