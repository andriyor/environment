---
name: pi-music-testing
description: Test Music Assistant, Spotify Connect (Soloist, go-librespot), raspotify and the Sendspin player on the Raspberry Pi homelab. Use when reproducing a playback bug on the Pi, trying a Music Assistant fork change on the real server, or measuring skip delay. Covers reaching the Pi, patching the running container, driving Spotify from the Web API, measuring at the DAC, and putting everything back.
---

# Testing music playback on the Pi

The music setup lives in `raspbery/stacks/home.yml` (`music-assistant`, `sendspin`) and
`raspbery/stacks/apps.yml` (`spotify-guess`). raspotify is a systemd service on the host,
configured by `raspbery/raspotify.conf`. All of it plays on the same IQaudIO DAC.

## Reaching the Pi

- `ssh -o HostName=raspberrypi rp`: `raspberrypi.local` does not always resolve.
- Compose project: `~/apps/environment/raspbery` on the Pi.
- Wrap long remote commands in `timeout` shorter than the tool's own timeout, and put
  cleanup in a `trap ... EXIT` in a script on the Pi, so a cut-off run still restores state.
- Never `pkill -f` a pattern that also matches your own ssh command line: it kills the
  session (exit 255). Kill by exact name (`pkill -x librespot`) or PID.

## Music Assistant API

Use the MA web UI tab in Chrome and call the API from the page, with the token the UI
keeps in `localStorage.ma_access_token`:

```js
const t = localStorage.getItem('ma_access_token');
await fetch('/api', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + t},
  body: JSON.stringify({command: 'config/providers/reload', args: {instance_id: 'spotify_connect'}})});
```

Useful commands: `config/providers/reload` (reloads a provider, a common repro trigger),
`config/providers/save` with `values: {log_level: 'DEBUG'}` (and back to `'GLOBAL'` when done).

Logs: `docker logs --since 60s music-assistant 2>&1 | sed -E "s/\x1b\[[0-9;]*m//g" | grep ...`.

## Trying a fork change on the real server

1. Start from the stock image so earlier patches are gone:
   `docker compose up -d --force-recreate music-assistant`.
2. Copy `scripts/patch_ma.py`, fill `EDITS` with the change. Write anchors against the
   deployed file, not the fork: the release may differ from `dev`. Log the new code path
   at INFO with a marker such as `FIX`, so it shows without debug logging.
3. `docker cp` it in, run it with `/app/venv/bin/python`, then
   `/app/venv/bin/python -m compileall -q <changed files>` and `docker restart music-assistant`
   (about 50 s until `curl localhost:8095` answers).
4. The patch lives only in the container: a recreate or image update removes it. Say so
   when reporting.

## Driving Spotify

Copy the scripts into `spotify-guess`, which has `spotipy` and a Spotify login cached at
`/data/.spotify_token` (the app's own host logins are in `/data/tokens/<spotify id>.json`):

```bash
docker cp spctl.py spotify-guess:/tmp/ && docker exec spotify-guess python /tmp/spctl.py devices
docker exec spotify-guess python /tmp/spctl.py play "Pi speaker"   # MA's Spotify Connect device
docker exec spotify-guess python /tmp/spctl.py status
```

- Device names: `Pi speaker | Music Assistant` (MA plugin), `raspotify (raspberrypi)`.
  Matching is by prefix.
- Transfer with `force_play` does **not** resume a device that is already active but
  paused, and `next` on a paused device stays paused: `spctl.py play` sends an explicit
  play in that case. Check `status` shows `True` before measuring anything.
- raspotify keeps no saved login, so it is only controllable after someone picked it in a
  Spotify app since its last restart. A test librespot in its place is not visible to the
  Web API until the user picks it.

## Measuring skip delay

**Web API (any device, no setup):** `python /tmp/skipapi.py "<device prefix>" 5` prints,
per skip, when Spotify reports the new track and when it started playing (poll time minus
reported position), then the medians. It measures the engine, not the speaker: for MA
devices, MA and Sendspin buffering add 1 to 3 s before the sound.

**At the DAC (what you hear):** swap the Sendspin player for one that also writes to a file:

```bash
cat > /tmp/tap-asound.conf <<EOF
pcm.tap {
  type file
  slave.pcm "hw:CARD=IQaudIODAC,DEV=0"
  file "/tmp/tap/tap.raw"
  format "raw"
}
EOF
mkdir -p /tmp/tap; docker compose stop sendspin
docker run -d --rm --name sendspin-dbg --network host --device /dev/snd -v $PWD/sendspin:/data \
  -v /tmp/tap-asound.conf:/etc/asound.conf:ro -v /tmp/tap:/tmp/tap \
  -e "SENDSPIN_NAME=Pi speaker" -e SENDSPIN_OUTPUT=tap -e SENDSPIN_SERVER=127.0.0.1:8927 \
  -e SENDSPIN_RELEASE_DEVICE=true -e SENDSPIN_ALLOW_UNPAIRED=true ghcr.io/music-assistant/local-audio-addon:0.3.3
```

Then `sudo python3 rms.py /tmp/tap/tap.raw 90 > rms.log &`, send skips with `spctl.py next`
about 22 s apart, and read `quiet_runs.py < rms.log`: a quiet run starting shortly after a
skip is the old track stopping, its end is the new one sounding. A track with a quiet
intro makes a skip unreadable; discard it. Restore with `docker stop sendspin-dbg &&
docker compose up -d sendspin`.

A tap in front of raspotify did not work: the test librespot stopped writing after a
pause. Use the Web API for raspotify.

## Known repro: Soloist stall

Restart the player mid-song (`docker restart sendspin`), then `spctl.py play "Pi speaker"`:
stock 2.10.15 never starts a stream. Fixed by music-assistant/server#8549.

## Cleanup checklist

- Spotify paused; raspotify `systemctl is-active raspotify` is `active`.
- The compose `sendspin` is back (`docker logs sendspin` shows the `hw:CARD=IQaudIODAC` output).
- Plugin log level back to `GLOBAL`.
- Scripts removed from the Pi's `/tmp`, from `spotify-guess:/tmp` and from `music-assistant:/tmp`.
- Patched MA: either recreate it from the image, or tell the user the patch is still live.
