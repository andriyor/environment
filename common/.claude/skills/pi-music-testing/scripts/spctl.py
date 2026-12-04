# Drive Spotify playback through the Web API, with the token spotify-guess already holds.
# Usage (inside spotify-guess): python spctl.py devices | status | play|next|pause <device-name-prefix>
import sys, time, spotipy
from spotipy.oauth2 import SpotifyOAuth
sp = spotipy.Spotify(auth_manager=SpotifyOAuth(scope="user-read-playback-state user-modify-playback-state", cache_path="/data/.spotify_token", open_browser=False))
cmd = sys.argv[1]
if cmd == "devices":
    for d in sp.devices()["devices"]: print(d["name"], d["is_active"])
    sys.exit()
if cmd == "status":
    p = sp.current_playback()
    print(p and (p["device"]["name"], p["is_playing"], p["progress_ms"], p["item"] and p["item"]["name"]))
    sys.exit()
dev = next(d for d in sp.devices()["devices"] if d["name"].startswith(sys.argv[2]))
print(cmd.upper(), "AT", time.time())
if cmd == "play":
    p = sp.current_playback()
    if p and p["device"]["id"] == dev["id"]:
        sp.start_playback(device_id=dev["id"])  # transfer does not resume an already active device
    else:
        sp.transfer_playback(dev["id"], force_play=True)
elif cmd == "next":
    sp.next_track(dev["id"])
elif cmd == "pause":
    sp.pause_playback(dev["id"])
