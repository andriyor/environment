# Projects

## Personal

[Personal blog](https://github.com/andriyor/blog)

[Runway Budget: balances, runway and Monobank spending](https://github.com/andriyor/runway-budget)

[Archivegram: keep up with friends' Instagram stories](https://github.com/andriyor/archivegram)

[spotify-guess: local multiplayer Spotify guessing game on the Pi's speakers](https://github.com/andriyor/spotify-guess)

[Track channel messages based on keywords and receive notification from bot](https://github.com/andriyor/tele-track)

## Third party

[louislam/uptime-kuma: A fancy self-hosted monitoring tool](https://github.com/louislam/uptime-kuma)

[pi-hole/pi-hole: A black hole for Internet advertisements](https://github.com/pi-hole/pi-hole)

[getwud/wud: container image updates with release notes links, on 3010](https://github.com/getwud/wud)

[gethomepage/homepage: personal start page and new tab dashboard, on 3000](https://github.com/gethomepage/homepage)


# Tools

## pm2

[Unitech/pm2: Node.js Production Process Manager with a built-in Load Balancer.](https://github.com/Unitech/pm2)

## docker

[docker/docker-install: Docker installation script](https://github.com/docker/docker-install)


# Compose layout

`docker-compose.yml` only `include:`s the files in `stacks/` (home, media, arr,
network, monitoring, files, apps, tools), all as one `raspbery` project. Run
everything from this folder as before: `docker compose up -d`,
`docker compose pull radarr`.

- `project_directory: .` on each include keeps `./...` paths and `.env`
  relative to this folder, not `stacks/`. Don't run a stack file on its own
  with `-f` for `up` — it would resolve paths and the project name from
  `stacks/`.
- Act on one stack by its service list:
  `docker compose pull $(docker compose -f stacks/arr.yml config --services)`.
- `stacks/unused/` holds standalone stacks not in use (elastic, kafka,
  monitoring, nextcloud, firefly, keepard, nextexplorer, ezbookkeeping, grafana, and `misc.yml` with kavita, seerr, nocodb, portainer,
  open-webui, fladder, matter-server), not included. Run one with `docker compose -f stacks/unused/kafka.yml up -d`;
  its project is then named `unused`, so pass `-p raspbery` to reuse the old
  `raspbery_*` volumes (it will warn about orphans — never add
  `--remove-orphans` there, it would stop the whole main stack).

## Healthchecks

Only images that ship their own `HEALTHCHECK` have one (jellyfin,
karakeep, filebrowser, shelfmark, mtproto-proxy), plus
`keepard-db` because `keepard` waits on it with `condition: service_healthy`.
Adding one to every service was tried and reverted (Nov 2026):

- Nothing acts on "unhealthy": `restart: unless-stopped` only restarts when the
  process exits, there's no autoheal, and Gatus checks only external endpoints.
- Every probe is an `exec` every 30s, and Docker writes each result to
  `/var/lib/docker`, which is on the SD card (the I/O bottleneck).

Add one per service only with a consumer: a `depends_on: service_healthy`, or
an autoheal container for something that hangs without exiting. For "is it
down?" alerts, add the service to Gatus (`config.yaml`) instead. The probes
were verified working, if needed again:

| Service | Probe |
| --- | --- |
| prowlarr / radarr / lidarr / whisparr | `curl -fsS http://localhost:<port>/ping` |
| bazarr | `curl -fsS http://localhost:6767/api/system/ping` |
| flaresolverr / influxdb / meilisearch | `curl -fsS http://localhost:<port>/health` |
| grafana | `wget -qO /dev/null http://localhost:3000/api/health` |
| homeassistant | `curl -fsS http://localhost:8123/manifest.json` (give it `start_period: 2m`) |
| matter-server | `curl -sS -o /dev/null http://localhost:5580/` (websocket, any response = up) |
| stash | `wget -qO /dev/null http://localhost:9999/healthz` |
| ezbookkeeping | `wget -qO /dev/null http://localhost:8080/healthz.json` |
| adguardhome | `wget -qO /dev/null http://127.0.0.1:80/login.html` |
| toggl-wrapper | `wget ... http://127.0.0.1:5173/` (vite is IPv4-only, not `localhost`) |
| toggl-lock | `nc -z 127.0.0.1 8790` (no GET route, `/` is 404) |
| runway | `node -e "fetch('http://127.0.0.1:3000/')..."` (no curl/wget) |
| archivegram / airtable-wrapper | `python3 -c "import urllib.request as u; u.urlopen(...)"` |
| blog | `bash -c 'exec 3<>/dev/tcp/127.0.0.1/80'` (httpd, no curl/wget) |
| beszel / beszel-agent | `/beszel health --url http://localhost:8090`, `/agent health` (distroless) |
| gatus | none possible: scratch image, no shell, no health subcommand |

# Stash theme

`stash/custom.css` is a custom theme ("Velvet": dark glass, rose → violet
accent). `stash-config/` is root-owned and gitignored, so apply the theme
through the API (open on 9999, no auth) instead of copying files:

```sh
jq -n --rawfile css stash/custom.css \
  '{query:"mutation($css:String!){configureInterface(input:{css:$css,cssEnabled:true}){cssEnabled}}",variables:{css:$css}}' \
  | curl -s localhost:9999/graphql -H 'content-type: application/json' -d @-
```

Hard-refresh the browser afterwards. To turn it off: Settings › Interface ›
Custom CSS.

# Home Assistant

- Image is pinned to `2026.12.0b2` (beta) for guppy3 3.2.0, see the profiler
  note below. Switch `stacks/home.yml` back to `:stable` once 2026.12.0 ships
  (expected 2026-12-02).
- `configuration.yaml` lists the parts of `default_config` by hand to skip the
  unused ones; the comment at its top says which and why.
- Disabled to save memory (Settings → Devices & services → the integration →
  Enable to undo, pairings are kept):
  - Matter: no paired devices; `matter-server` is in `stacks/unused/misc.yml`.
  - Apple TV "Bedroom": kept dropping off the network, `Errno 113` reconnect spam.
  - ESPHome: one device (XIAO Smart IR Mate), unreachable and unused. It was the
    only thing needing `assist_pipeline` + `conversation`, so those are gone too.
- Memory is ~600–720 MB. About 390 MB of it is code loaded at startup
  (HA core ~185 MB, integrations ~200 MB); the rest is runtime state.
  - `influxdb` imports the v1 client, which loads pandas (~38 MB) even though we
    use API v2. Fixed upstream in home-assistant/core#195150 (open).
  - Marketplace keeps its whole catalog in memory (~7.5k repos, ~26 MB). Left on
    because it updates `bluetti` and `waveshare_ups_hat`.
- Don't run `profiler.memory`. On 2026.11 it segfaults HA (guppy3 3.1.7,
  home-assistant/core#180290). On 2026.12 it fails instead, on a cffi bug
  (`_cffi_backend.thread_canary has a NULL metatype`) until a cffi release with
  python-cffi/cffi#274 lands. `profiler.start_log_objects` and
  `profiler.lru_stats` are safe.
- After any HA crash, check `homeassistant/core` (a core dump, ~2 GB). Delete it,
  or every backup carries it. `homeassistant/home-assistant.log.fault` has the
  Python stack.
- Bluetti (cloud WebSocket integration) drops offline every so often and comes back
  reporting battery `0` for up to a minute. The low/charged automations skip changes
  from a non-number (and the charged one from `0`), so blips don't send Telegram alerts.
- `HA_TOKEN` in `.env` is a long-lived token for the REST API, e.g. reload automations:
  `curl -X POST -H "Authorization: Bearer $HA_TOKEN" localhost:8123/api/services/automation/reload`.
- `waveshare_ups_hat` attaches a device without a config entry, which stops
  working in 2027.8.0; needs a fix in the integration.


## NotchAlert

[Propeller-Crew/ha-notchalert](https://github.com/Propeller-Crew/ha-notchalert) (custom integration,
not in HACS here): air-raid alert, threat type, drone nearby, targets over the oblast and the power
outage schedule for Черкаський р-н, from the «Тривога в нотчі» app. Entities are
`*.cherkaskii_r_n_*`; the place and the outage group (1.1) are set in the app, and the key is tied to them.

- Installed by copying `custom_components/notchalert` from tag v0.2.0 into
  `homeassistant/custom_components/` (gitignored, like `bluetti` and `waveshare_ups_hat`). Update the same
  way with a newer tag, then `docker restart homeassistant`.
- The key from the app (Settings → Home Assistant) is entered in the integration's config flow and
  lives in Home Assistant's storage, not here. «Видати новий ключ» in the app invalidates it and HA asks again.
- It replaced the core `ukraine_alarm` integration, which only had on/off per alert type.

# Memory

- The four .NET arr apps (radarr, lidarr, prowlarr, whisparr) run with
  `DOTNET_GCConserveMemory=9`: ~850 → ~700 MB together. bazarr is Python on
  Alpine (musl), so there's no equivalent knob (`MALLOC_ARENA_MAX` is glibc-only).
- The Pi boots headless (`multi-user.target`). Desktop back:
  `sudo systemctl set-default graphical.target && sudo systemctl start lightdm`.
- cups, cups-browsed and ModemManager are disabled.
- Beszel keeps per-container memory history in `beszel_data/data.db`, table
  `container_stats` (JSON per interval: `n` = name, `m` = MB). Useful for
  before/after comparisons:
  `sudo sqlite3 beszel_data/data.db "select created, stats from container_stats where type='120m'"`.


# FileBrowser Quantum

[gtsteffaniak/filebrowser](https://github.com/gtsteffaniak/filebrowser) on 9090,
replaced the original `filebrowser/filebrowser`.

- Pinned to `1.5.8-stable` (Docker tags have no `v`): `:stable` is v2, which needs
  a database + config migration
  ([guide](https://filebrowserquantum.com/en/docs/getting-started/v2/migration/)).
  Glisk links to it at `/files/storage/{path}` and `/files/nas/{path}`.
- `filebrowser/config.yaml` is mandatory — exits FATAL without it.
- With more than one source, each needs `defaultEnabled: true`, else
  `500 user has no access to source`.
- `viewable: true` on the `pi` source disables indexing of `/`: still fully
  browsable and writable, but no search and no recursive folder sizes.


# Beszel

Hub on http://192.168.1.65:9099, built on the Pi from the `rp` branch of
[andriyor/beszel](https://github.com/andriyor/beszel/tree/rp): upstream `main` plus
port links in the containers table (henrygd/beszel#2950) and per-container usage charts
(henrygd/beszel#2695). `internal/dockerfile_hub_full` also builds the web UI, which upstream's
Dockerfile expects prebuilt. Agent is the official image.

- Update after pushing to `rp`: `docker compose build --pull beszel && docker compose up -d beszel` (~2 min).
- `pull_policy: never` keeps `docker compose pull` from looking for `beszel:rp` on Docker Hub;
  WUD can't check it either (`wud.watch=false`).
- For links to the right host, the system's Host in Beszel is `192.168.1.65`; the agent
  connects over WebSocket, so the Host isn't used for the connection.


# Homepage

[gethomepage/homepage](https://github.com/gethomepage/homepage) on http://192.168.1.65:3000, in
`stacks/monitoring.yml`: the personal start page. Chrome opens it as the new tab through the
`pi-newtab` extension in `homepage/pi-newtab/` (load it with `chrome://extensions` → Developer mode →
Load unpacked), which shows the page in an `<iframe>` instead of redirecting, so the tab doesn't flash.
Its background colour matches the theme in `custom.css`; change both together.

Config in `homepage/`: `services.yaml` (cards), `widgets.yaml` (clock, Open-Meteo for Cherkasy),
`bookmarks.yaml` (links), `settings.yaml` (layout) and `custom.css` (the dark theme).

- Secrets come from `.env` as `HOMEPAGE_VAR_*`: `HA_TOKEN`, `HOMEPAGE_BESZEL_USER`/`_PASSWORD`
  (Beszel superuser), `HOMEPAGE_TODOIST_TOKEN`,
  `HOMEPAGE_JELLYFIN_KEY` and `HOMEPAGE_READWISE_TOKEN`; the WUD
  card reuses `WUD_ADMIN_USER`/`_PASSWORD`.
  After editing `.env`, run `docker compose up -d homepage`: a restart doesn't reread it.
- Fill in credentials before adding a widget that logs in. qBittorrent and AdGuard ban an IP
  after failed logins, empty credentials included. `docker restart qbittorrent` lifts the ban.
- `HOMEPAGE_ALLOWED_HOSTS` lists `raspberrypi.local`, the LAN IP and the Tailscale IP, each with `:3000`.
- `homepage/custom.js` is gitignored because it holds the plug webhook id, so it has no backup.
  It draws the Beszel panel, the Runway balance with NBU rates, the Readwise quote and the plug
  button. It reads data through Homepage's own proxy
  (`/api/services/proxy?group=…&service=…&index=…`), so tokens stay on the server.
- Plug button: Home Assistant automation `homepage_plug_toggle`, triggered by a webhook whose id
  is `homepage_plug_webhook` in `homeassistant/secrets.yaml` (this repo is public). Edit it in
  `automations.yaml`, not the HA UI, which writes the id in place of `!secret`. The webhook is
  `local_only`, so the button works on the LAN but not over Tailscale.
- The Runway card and the NBU rates read `http://runway:3000/api/accounts` and `/api/rates`;
  Runway caches the NBU rates.
- GitHub card: unread notifications, review requests and my latest open PRs for `andriyor`, from
  three `customapi` requests with `HOMEPAGE_GITHUB_TOKEN` (classic token; `notifications` +
  `public_repo` is enough). GitHub rejects requests without a `User-Agent` header. The search API
  allows 30 requests a minute and each page load makes two, so very frequent new tabs can hit it.
- Icons are local in `icons/` (Homepage `/icons/…`, Glance `/assets/icons/…`): dashboard-icons dropped
  the GitHub, Home Assistant and X logos, and jsDelivr then answered 200, 403 or 404 depending on
  the node. Add new icons there instead of linking the CDN.
- The Jellyfin widget needs `version: 2`: Jellyfin 12 accepts the API key only in the
  `Authorization` header.
- Alerts and power come from the NotchAlert integration in Home Assistant (below). A second
  `homeassistant` widget on the Home Assistant card returns its sensors as one JSON template;
  `custom.js` turns that into the header pill (Calm / Alert), a red banner above the cards during
  an alert, and the 24-hour outage strip in the Home Assistant card.

Design rules:

- One screen: the page fits a laptop screen without scrolling. A new card means another one
  shrinks or goes.
- Card or link: a card earns its place only if it shows something that changes what I do today.
  Totals that rarely matter are links (Karakeep, AdGuard and qBittorrent went that way), and
  always-zero fields are hidden.
- Order by importance: money (Runway), then tasks, quote, GitHub; in the Pi section power (Home
  Assistant) first, then Beszel, then media.
- Values first: numbers bold and white, labels small and muted, one size and weight for card titles.
- Colour means state: green for fine, amber at 65–85 %, red at 85 % and above and for alerts. The
  only decorative colour is the "aurora" background and the currency badges.
- Themes: Aurora (dark, navy base `#0b1020` with glass cards; the same colour is the `pi-newtab`
  background) and Paper (light, the Obsidian Minimal palette: `#fcf5e4` paper, `#e4dcc8` panels,
  `#262626` ink, `#519d5c` accent, JetBrains Mono). The ☀/☾ button by the weather switches them and
  is remembered per browser; Paper styles are the `html:not(.dark)` block in `custom.css`. Opening a
  new tab in Paper flashes the navy `pi-newtab` background first.
- No gaps: cards fill the grid (Beszel and Home Assistant span two rows). After adding or removing
  a card, check for empty slots.
- `custom.js` panels touch the page only when their content changed: rewriting it on every
  mutation sets off the `MutationObserver` again and freezes the tab.

Next:

- Obsidian note card: read a note from the private vault repo `andriyor/notes` through
  `https://api.github.com/repos/andriyor/notes/contents/<path>`, with a fine-grained token that has
  read-only Contents access to that repo only (`HOMEPAGE_VAR_GITHUB_NOTES_TOKEN`). `custom.js`
  decodes the base64 content and renders the markdown. It is as fresh as the last vault backup
  push (about hourly). Candidates: today's journal note `journey/YYYY/YYYY-MM/YYYY-MM-DD.md`, a
  pinned `dashboard.md`, or open tasks gathered from notes.
- Back up `custom.js`: move the webhook id out so the file can be committed.
- A calendar (iCal).

# Glance

[glanceapp/glance](https://github.com/glanceapp/glance) on http://192.168.1.65:3001, in
`stacks/monitoring.yml`: the same dashboard as Homepage rebuilt in Glance (Go). It uses about 12 MB
of RAM against Homepage's 160 MB and is the new tab (`pi-newtab` points at :3001); Homepage on :3000
stays as a fallback for now.

Config in `glance/`: `glance.yml` (page and widgets) and `assets/` (`custom.css`, `custom.js`).

- Every card is a `custom-api` widget: the request and the Go template run on the server, so
  tokens stay there. Secrets are `${VAR}` from `.env` (the same values Homepage uses, plus
  `PLUG_WEBHOOK_ID`, a copy of `homepage_plug_webhook` from `homeassistant/secrets.yaml`), so all
  files here are committed.
- Beszel logs in inside the template (`newRequest … withStringBody … getResponse`) and then
  reads `systems`; Home Assistant values, NotchAlert and the outage strip come from one
  `/api/template` POST.
- Template maths takes `int` or `float` only: `.Unix` is `int64` and fails, so times are turned
  into seconds with `(t.Sub $epoch).Seconds`.
- GitHub search queries go in `parameters:`; `+` in the URL gets re-encoded and finds nothing.
- While the tab is open, `custom.js` re-fetches `/api/pages/home/content/` every 20 s and swaps in
  the header (alert pill and banner), Home Assistant and Beszel widgets (classes `live-header`,
  `icon-ha`, `icon-beszel`), so alerts stay current without a reload.
- Widgets render on the server once per `cache` period. After the plug webhook, `custom.js`
  re-fetches `/api/pages/home/content/` and swaps in only the new plug button (no reload); the
  Home Assistant card has `cache: 5s` so the new state shows within a few seconds.
- Themes are Glance presets: `default` is Aurora, `paper` the Obsidian palette. The ☀ button
  switches between them; the choice is kept in a cookie.
- Glance caches `/assets` for 2 hours. `custom.css` gets a new `?v=` on every restart (so
  `docker restart glance` after editing it); `custom.js` is versioned by hand in `glance.yml`.

# Karakeep

[karakeep-app/karakeep](https://github.com/karakeep-app/karakeep) on http://192.168.1.65:3002, in
`stacks/tools.yml`, with `karakeep-meilisearch` for search.

- Workers `video`, `webhook`, `feed`, `embeddings` are disabled (`WORKERS_DISABLED_WORKERS`).
  Each worker costs only a few MB; most of the ~130 MB per process is fixed overhead.
- `NODE_OPTIONS=--max-old-space-size=256` is below upstream's suggested 512: raise it if a
  large import logs `JavaScript heap out of memory`.
- Meilisearch has `MEILI_UPGRADE_DB=true`, so a version bump migrates the index instead of
  crash-looping. If search misses bookmarks, reindex with `KARAKEEP_TOKEN` from `.env`:
  `curl -X POST -H "Authorization: Bearer $KARAKEEP_TOKEN" -H "Content-Type: application/json" -d '{}' localhost:3002/api/v1/admin/jobs/trigger/reindex`.


# What's Up Docker

WUD on http://192.168.1.65:3010, in `stacks/monitoring.yml`, built on the Pi from
[andriyor/wud `feat/compose-include`](https://github.com/andriyor/wud/tree/feat/compose-include)
(getwud/wud#1604, issue #1603): its `dockercompose` trigger follows `include:` from
`docker-compose.yml` into `stacks/*.yml`, which upstream doesn't. Login from
`WUD_ADMIN_USER` / `WUD_ADMIN_PASSWORD` in `.env`.

- Each service has `wud.link.changelog` (release notes), or `wud.watch=false` if
  built here. Labels apply only on recreate.
- Most images are pinned to an exact version. The Update button (`dockercompose` trigger,
  `AUTO=false`, `PRELOAD=true`) rewrites the tag in `stacks/*.yml` and recreates the
  container, so afterwards commit the change. By hand: bump the tag, then
  `docker compose pull <svc> && docker compose up -d <svc>`, and commit.
  Stash, flaresolverr, mtproto-proxy and shelfmark stay on floating tags.
- WUD picks the "newest" tag by name, so give a service `wud.tag.include` when its image
  has variants or several tag schemes (grafana `-ubuntu`, hotio `v3-<commit>`). Write the
  regex in single quotes and end it with `$$`, so neither YAML nor compose rewrites it.
- WUD mounts `docker-compose.yml` read-only and `stacks/` read-write at the host paths,
  so `com.docker.compose.project.config_files` resolves without path mapping. It runs
  as root: after an update check `stacks/*.yml` is still `aoriekhov` 644 (getwud/wud#1577).
- Rebuild WUD itself (it has `wud.watch=false`):
  `docker compose build --pull wud && docker compose up -d wud`.
- Before this, the `docker` trigger recreated containers without touching compose;
  that's how meilisearch and influxdb drifted from it.


# Securo

[securo-finance/securo: self-hosted personal finance manager](https://github.com/securo-finance/securo)

Ships its own compose stack (postgres + redis + backend + frontend + 2 celery
workers), so it is **not** in `docker-compose.yml`. It runs from an upstream
clone outside this repo, at `~/apps/securo`:

```bash
git clone https://github.com/securo-finance/securo.git ~/apps/securo
cd ~/apps/securo
cp .env.example .env
docker compose -f docker-compose.prod.yml up -d
```

Use `docker-compose.prod.yml`, not the bare `docker compose up` from the
upstream quick start — the repo-root `docker-compose.yml` is the dev stack
(`build: ./backend`, frontend via `Dockerfile.dev` on Vite) and would compile
from source on ARM. The prod file uses prebuilt `ghcr.io` images and runs
migrations on boot. This is what upstream's own `install.sh` does.

Local `.env` deviations from `.env.example` (it is gitignored upstream):

- `SECRET_KEY` — generated with `openssl rand -hex 32`
- `FRONTEND_PORT=3001`, `BACKEND_PORT=8001` — 3000 is grafana, 8000 is
  airtable-wrapper
- `FRONTEND_URL=http://192.168.0.162:3001` — drives CORS and OAuth callbacks,
  must match how the app is opened

Passkeys will not work on this URL: WebAuthn forbids both bare IPs and plain
HTTP (except `localhost`). Needs a domain over HTTPS behind a reverse proxy.
Password login is unaffected.

Update with `git -C ~/apps/securo pull && docker compose -f
docker-compose.prod.yml up -d --pull always`. Migrations run automatically on
backend start, so snapshot the `securo_pgdata` volume first.


# Runway Budget

[andriyor/runway-budget](https://github.com/andriyor/runway-budget) on http://192.168.1.65:8087,
in `stacks/apps.yml`: `runway-api` (Fastify, SQLite in `./runway-budget/data`) and `runway-web`
(nginx, proxies `/api` to the API), both built on the Pi from `main`. The API syncs one Monobank
card at 09:00 and 21:00 Kyiv time (`TZ=Europe/Kyiv`).

One-time setup, from this folder on the Pi. `runway-budget/` is gitignored:

```bash
install -d -m 700 runway-budget runway-budget/data
umask 077
cat > runway-budget/.env <<EOF
MONO_TOKEN=<personal token from api.monobank.ua>
MONO_ACCOUNT=<card account id from /personal/client-info>
EOF
docker compose up -d --build runway-api runway-web
```

The database is created on first start. To move an existing one, copy it to
`runway-budget/data/data.db` before starting (`sqlite3 data.db ".backup copy.db"` makes a safe
copy of a database in use). Older history: one sync per earlier 31-day window, a minute apart,
e.g. `curl -X POST "localhost:8087/api/accounts/mono/sync?to=$(date -d '-31 days' +%s)"`.

Update after pushing to `main`: `docker compose up -d --build runway-api runway-web`.

# Archivegram

[andriyor/archivegram](https://github.com/andriyor/archivegram) (private) on http://192.168.1.65:8088,
in `stacks/apps.yml`: one container, the FastAPI API serving the built web app. It downloads the
current stories of all subscribed profiles about every 6 hours (`DOWNLOAD_INTERVAL_HOURS`), stories
grouped by Kyiv day (`TZ=Europe/Kyiv`). The repo is private, so it is built from a clone in
`archivegram/src` rather than a git URL. `archivegram/` is gitignored.

One-time setup, from this folder on the Pi. The Instagram session comes from a machine where you
logged in with Instaloader (`~/.config/instaloader/session-<account>`, see the Archivegram README):

```bash
install -d -m 700 archivegram archivegram/instaloader
git clone https://github.com/andriyor/archivegram.git archivegram/src
mkdir -p archivegram/data  # or copy an existing api/data here
echo "INSTAGRAM_USERNAME=<account>" > archivegram/.env && chmod 600 archivegram/.env
scp <machine>:.config/instaloader/session-<account> archivegram/instaloader/
docker compose up -d --build archivegram
```

Update after pushing to `master`: `git -C archivegram/src pull && docker compose up -d --build archivegram`.

Run only one instance per Instagram account: two would download with the same session and double
the requests Instagram sees.

# spotify-guess

[andriyor/spotify-guess](https://github.com/andriyor/spotify-guess) at https://spotify.oreh.uk (Cloudflare
tunnel → http://localhost:8765; also http://192.168.1.65:8765 on the network), in `stacks/apps.yml`: a guessing
game whose hosts log in with Spotify and share a room link, plus a Now playing view with lyrics. Players join from
any phone or computer without Spotify, and songs play on the host's speakers, such as the Pi through raspotify (see
"Raspotify" below). `spotify-guess/` (credentials, host tokens, sessions and cache) is gitignored.

One-time setup, from this folder on the Pi. Create an app at https://developer.spotify.com/dashboard
(Web API, owner needs Premium) with redirect URI `https://spotify.oreh.uk/api/callback`, and add every host's
account under User Management (only those can log in):

```bash
install -d -m 700 spotify-guess spotify-guess/data
printf 'SPOTIPY_CLIENT_ID=<id>\nSPOTIPY_CLIENT_SECRET=<secret>\nGENIUS_TOKEN=<optional>\n' > spotify-guess/.env && chmod 600 spotify-guess/.env
docker compose up -d --build spotify-guess
```

Then each host opens https://spotify.oreh.uk and presses "Log in with Spotify". Their token lands in
`spotify-guess/data/tokens` and refreshes itself.

Update after pushing to `main`: `docker compose up -d --build spotify-guess`.
Rooms are in memory, so an update ends every room; hosts stay logged in.

# Raspotify

[dtcooper/raspotify](https://github.com/dtcooper/raspotify) (apt package,
Spotify Connect via librespot) on the IQaudIO DAC. Settings are in
`raspotify.conf` here, not `/etc/raspotify/conf`: a systemd drop-in
(`/etc/systemd/system/raspotify.service.d/override.conf`, set up by
`install.sh`) clears the package's `EnvironmentFile` and points it at this
file. systemd reads it before sandboxing, so `ProtectHome=true` doesn't block
it, and package upgrades never touch it. After editing:
`sudo systemctl restart raspotify`.


# Raspberry Pi I2C

The Waveshare UPS HAT talks over the Pi's hardware I2C bus (`i2c-1`). Enable it
in `/boot/firmware/config.txt` (older images: `/boot/config.txt`):

```ini
dtparam=i2c_arm=on
dtparam=i2c_arm_baudrate=50000
```

- `dtparam=i2c_arm=on` enables the ARM I2C controller, creating `/dev/i2c-1`.
  Without it the UPS HAT cannot be read.
- `dtparam=i2c_arm_baudrate=50000` lowers the bus clock to 50 kHz (default is
  100 kHz). The UPS HAT (E) MCU at `0x2d` is slow to respond and NAKs reads
  while busy, surfacing as `OSError(121) "Remote I/O error"` and sometimes
  wedging the bus (SDA stuck low). Running slower makes reads far more reliable.

Reboot after editing, then verify: `i2cdetect -y 1` (UPS HAT (E) shows at
`0x2d`, INA219-based HATs at `0x42`).

Home Assistant reads it via the `waveshare_ups_hat` integration from my fork
[andriyor/hacs_waveshare_ups_hat](https://github.com/andriyor/hacs_waveshare_ups_hat)
(adds UPS HAT (E) support, `ups_hat_e.py`; upstream mykhailog's only handles
INA219 HATs). Install it in HACS as a custom repository pointing at the fork,
not the upstream one.


# Raspberry Pi USB current cap

Two USB SSDs were tripping `over-current` and unmounting mid-copy. Fixed in
`/boot/firmware/config.txt` (reboot required):

```ini
usb_max_current_enable=1
```

Powering the Pi over the GPIO header (UPS HAT (E)) skips USB-C PD negotiation,
so firmware caps all USB ports at 600mA total; this raises it to 1.6A. Safe
here — the HAT draws only 14.5W during a dual-disk copy off a 19.5V PD brick.


# Router (Synology SRM)

Synology SRM at `192.168.1.1`, UI at `http://192.168.1.1:8000`. The WAN IP is
public (no CGNAT), so port forwards work. The Pi (eth0 `2c:cf:67:87:8d:c2`) has
a DHCP reservation for `192.168.1.65`.

Port forwards:

| Name | Port | Protocol | Target |
|---|---|---|---|
| qbittorrent | 6881 → 6881 | TCP+UDP | 192.168.1.65 |

Without the 6881 forward, qBittorrent can still download from seeders that
accept incoming connections, but torrents whose few seeders are also firewalled
never connect. UPnP is enabled on the router, but qBittorrent's UPnP can't help:
the container runs on a Docker bridge, so it would map to its `172.18.x` address.

Check whether the forward works from the Pi (needs NAT loopback, which SRM does):
`timeout 5 bash -c '</dev/tcp/<WAN IP>/6881' && echo open`.

## SRM web API

Changes can be made from the Pi without a browser:

- Login: POST `http://192.168.1.1:8000/webapi/auth.cgi` with
  `api=SYNO.API.Auth&version=3&method=login&account=…&passwd=…&session=webui&format=sid&enable_syno_token=yes`.
  It returns `sid` and `synotoken`.
- Calls: POST `/webapi/_______________________________________________________entry.cgi`
  (yes, that many underscores) with `api`, `method`, `version`, `_sid`,
  `SynoToken`, and each parameter JSON-encoded.
- `GET /webapi/query.cgi?api=SYNO.API.Info&version=1&method=query&query=all`
  lists every API (no login needed).
- Port forwards: `SYNO.Core.Network.Router.PortForward` v1, `get` / `set`.
  `set` takes `rules=[…]` and **replaces the whole list**, so always send the
  existing rules plus the new one. A rule is
  `{"id":0,"enabled":true,"service":"qbittorrent","sourcePort":"6881","targetIP":"192.168.1.65","targetPort":"6881","protocol":"all"}`.
  `protocol` must be `tcp`, `udp` or `all` (TCP+UDP); anything else returns HTTP 500.
- DHCP reservations: `SYNO.Core.Network.DHCPServer.Reservation` v2 `get`
  with `ifname="lbr0"`.
- Field names for other settings come from the UI code:
  `/webman/modules/nsm-Home/NSMHome.js` (fetch with cookie `id=<sid>`).


# Unused

Not running; kept so they can be started again. Their stacks live in
`stacks/unused/` (see Compose layout), and their data and config folders are kept.

## Keepard

[sars/keepard](https://github.com/sars/keepard): self-hosted spending tracker
that imports monobank through its personal API. In `stacks/unused/keepard.yml` (not in use):
`keepard-db` (postgres), `keepard` (dashboard, built from the `lan-hosts`
branch of my fork [andriyor/keepard](https://github.com/andriyor/keepard/tree/lan-hosts),
compiled on the Pi) and `keepard-sync`, a loop that replaces upstream's systemd
timers. Upstream's `compose.yaml` and `/opt` + `/etc/private-finances` layout
are not used: `./keepard/config` is mounted as `/etc/private-finances`.

One-time setup, from this folder on the Pi:

```bash
install -d -m 755 keepard/config keepard/state
install -d -m 700 keepard/config/credentials keepard/state/consent keepard/state/sync
sudo install -d -m 755 -o root -g root keepard/config/schedules
```

`keepard/config/db.env` (mode 600), with `openssl rand -hex 32`:

```ini
POSTGRES_PASSWORD=<generated>
```

`keepard/config/app.env` (mode 600), the same password in `DATABASE_URL`, host
`keepard-db`. Keepard requires exactly two members; member 2 is a dummy that
never signs in and has no bank token. Passwords at least 20 characters
(`openssl rand -hex 24`), applied at every start; there is no reset by email.

```ini
DATABASE_URL=postgresql://private-finances:<generated>@keepard-db:5432/private_finances
MEMBER_1_NAME=Andrii
MEMBER_1_EMAIL=<my email>
MEMBER_1_PASSWORD=<generated>
MEMBER_2_NAME=Nobody
MEMBER_2_EMAIL=<any other address>
MEMBER_2_PASSWORD=<generated>
LAN_HOSTS=192.168.1.65:3300
```

A password with `$` must be in single quotes (`MEMBER_1_PASSWORD='...'`), or
Compose reads `$...` as a variable and cuts it.

monobank token from [api.monobank.ua](https://api.monobank.ua/). The file name
is fixed (`rodion` is keepard's internal key for member 1), owned by the
container user (`KEEPARD_UID`, default 1000 = `id -u`), mode 600:

```bash
read -rsp "Token: " v; echo; umask 077
printf "%s\n" "$v" > keepard/config/credentials/monobank-rodion-token; unset v
```

Turn imports on. The scheduler only trusts markers owned by root and not
group/other-writable, so these are written with sudo:

```bash
echo local-restore-verified | sudo tee keepard/config/local-restore-verified >/dev/null
echo monobank-rodion | sudo tee keepard/config/schedules/monobank-rodion.enabled >/dev/null
sudo chmod 644 keepard/config/local-restore-verified keepard/config/schedules/monobank-rodion.enabled
```

Start: `docker compose -p raspbery -f stacks/unused/keepard.yml up -d --build keepard keepard-db keepard-sync`. The
first build compiles TypeScript on the Pi and takes a while.

Open http://192.168.1.65:3300. Upstream accepts only Host `localhost:3300` or
an HTTPS `PUBLIC_ORIGIN` and always sends a `Secure` session cookie; the fork's
`LAN_HOSTS` adds that address and drops `Secure` for it. Plain HTTP: password
and session cross the Wi-Fi unencrypted, and the iPhone home-screen install
still needs HTTPS. Without `LAN_HOSTS`: `ssh -L 3300:localhost:3300 rp`, then
http://localhost:3300.

A run killed mid-import (e.g. recreating `keepard-sync`) leaves a
`keepard/state/sync/monobank-rodion.blocked` latch, and later runs log
`"result":"blocked"`. Leave it: after 10 minutes the scheduler sees the attempt
still `running` with no live lease and retries by itself, or press "Retry import"
on Bank connections. Don't mark the attempt failed in the database or delete the
latch by hand — that hides the evidence the auto-recovery looks for
([docs/scheduling.md](https://github.com/sars/keepard/blob/main/docs/scheduling.md)).

Previous years, once (monobank allows one request a minute, so pause the loop):

```bash
docker compose -p raspbery -f stacks/unused/keepard.yml stop keepard-sync
docker compose -p raspbery -f stacks/unused/keepard.yml run --rm keepard-sync node dist/src/backfill-cli.js monobank rodion 2020-01-01 2026-11-04
docker compose -p raspbery -f stacks/unused/keepard.yml start keepard-sync
```

Logs: `docker compose -p raspbery -f stacks/unused/keepard.yml logs -f keepard-sync`; `"result":"disabled"` means a
marker above is missing or not root-owned.

## Firefly III

[firefly-iii](https://github.com/firefly-iii/firefly-iii) on http://192.168.1.65:8085,
in `stacks/unused/firefly.yml` (not in use). The image is the release `fireflyiii/core:version-6.7.9`
with 3 files of my dashboard currency switcher
([andriyor/firefly-iii `currency-switch`](https://github.com/andriyor/firefly-iii/tree/currency-switch),
issue firefly-iii#13160) downloaded over it, so nothing is compiled on the Pi.
Before bumping the tag, rebase the branch onto it. SQLite in the
`firefly-database` volume, no separate database container. `firefly-cron` calls
the cron endpoint daily at 03:00 (recurring transactions, exchange rates).

One-time setup, from this folder on the Pi. `firefly/` is gitignored and is
also the build context:

```bash
install -d -m 700 firefly
umask 077
cat > firefly/.env <<EOF
APP_ENV=production
APP_KEY=$(openssl rand -hex 16)
STATIC_CRON_TOKEN=$(openssl rand -hex 16)
APP_URL=http://192.168.1.65:8085
SITE_OWNER=<my email>
TZ=Europe/Kyiv
DEFAULT_LANGUAGE=en_US
DB_CONNECTION=sqlite
ENABLE_EXCHANGE_RATES=true
ENABLE_EXTERNAL_RATES=true
EOF
docker compose -p raspbery -f stacks/unused/firefly.yml up -d --build firefly firefly-cron
```

`APP_KEY` encrypts data: keep it, a new one makes the database unreadable.
Open the URL and register; the first account is the admin.

Update the switcher after pushing to the branch:
`docker compose -p raspbery -f stacks/unused/firefly.yml build --no-cache firefly && docker compose -p raspbery -f stacks/unused/firefly.yml up -d firefly`.
