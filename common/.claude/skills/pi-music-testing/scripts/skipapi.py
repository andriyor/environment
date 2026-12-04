# Measure skip latency as Spotify reports it: send next, poll until the new track plays,
# estimate its start as poll time minus reported position.
import sys, time, statistics, spotipy
from spotipy.oauth2 import SpotifyOAuth
sp = spotipy.Spotify(auth_manager=SpotifyOAuth(scope="user-read-playback-state user-modify-playback-state", cache_path="/data/.spotify_token", open_browser=False))
prefix, n = sys.argv[1], int(sys.argv[2])
dev = next(d for d in sp.devices()["devices"] if d["name"].startswith(prefix))
p = sp.current_playback()
if not (p and p["is_playing"] and p["device"]["id"] == dev["id"]):
    if p and p["device"]["id"] == dev["id"]:
        sp.start_playback(device_id=dev["id"])  # transfer does not resume an active device
    else:
        sp.transfer_playback(dev["id"], force_play=True)
    for _ in range(40):
        time.sleep(1); p = sp.current_playback()
        if p and p["is_playing"] and p["item"] and p["device"]["id"] == dev["id"]: break
    time.sleep(5)
seen, starts = [], []
for i in range(n):
    old = sp.current_playback()["item"]["id"]
    t0 = time.time(); sp.next_track(dev["id"])
    switched = start = None
    while time.time() - t0 < 20:
        p = sp.current_playback(); t = time.time()
        if p and p["item"] and p["item"]["id"] != old:
            switched = switched or t - t0
            if p["is_playing"] and p["progress_ms"] > 300:
                start = (t - p["progress_ms"] / 1000) - t0; break
        time.sleep(0.15)
    print(f"skip {i+1}: new track reported {switched and round(switched,2)} s, playing from {start and round(start,2)} s")
    if switched: seen.append(switched)
    if start is not None: starts.append(start)
    time.sleep(12)
sp.pause_playback(dev["id"])
print(f"median: reported {statistics.median(seen):.2f} s, playing from {statistics.median(starts):.2f} s")
