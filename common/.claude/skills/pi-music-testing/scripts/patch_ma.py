# Template: apply a fork change to the music-assistant container's installed package.
# Copy, fill EDITS, then: docker cp it in, run with /app/venv/bin/python, compileall, docker restart.
# Each old string must occur exactly once, so a drifted release fails loudly instead of half-patching.
B = "/app/venv/lib/python3.14/site-packages/music_assistant/"
EDITS = [
    # ("providers/spotify_connect/provider.py", "old text\n", "new text\n"),
]
for path, old, new in EDITS:
    p = B + path
    s = open(p).read()
    assert s.count(old) == 1, (path, s.count(old), old[:70])
    open(p, "w").write(s.replace(old, new))
print("patched", len(EDITS))
