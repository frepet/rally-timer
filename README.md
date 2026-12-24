# Rally Timing

Motorsport timing system for rally, rallycross, relay races and training. RFID tags on competing cars are read by UHF gates; times are recorded and displayed on live result pages. In a rally the app schedules the starts and a gate times the finish of each stage.

## Components

### `rally-timer-app/` — Web app
SvelteKit (TypeScript) app serving the timing UI and REST API. Backed by PostgreSQL.

- Driver, class, event and gate management
- Rally stages with a start screen, rallycross heats, relay teams and training sessions
- Live gate event streaming (SSE) using PostgreSQL LISTEN/NOTIFY
- Live leaderboards with time deltas, and championship standings per class
- Keycloak authentication for admin operations

### `uhf-gate/` — Gate client
Python app running on a Raspberry Pi at each timing gate. Reads RFID EPC tags from a YRM100 UHF reader, deduplicates by RSSI threshold, and POSTs events to the API with offline SQLite queuing for resilience.

## Deployment

The web app runs on a personal Kubernetes cluster (`fph-cluster`) at **https://rally-dev.peteri.se**.

Images are built automatically via GitHub Actions on push to `main` and deployed by ArgoCD Image Updater — no manual steps needed.

## Architecture

```
[Car with RFID tag]
       |
[YRM100 UHF reader] -- serial --> [uhf-gate Python client]
                                         |
                                    HTTP POST /api/gate-event
                                         |
                              [rally-timer-app SvelteKit]
                                    |          |
                              [PostgreSQL]   [SSE stream]
                              (CloudNativePG)    |
                                             [Browser UI]
```

## Quick start

```bash
# Web app with an empty database, without login (needs Docker)
npm install --prefix rally-timer-app
./dev-env.sh

# Gate client
cd uhf-gate
pip install -r requirements.txt
cp .env.example .env
python uhf_gate.py
```

Before changing the code, read [AGENTS.md](AGENTS.md) and
[rally-timer-app/AGENTS.md](rally-timer-app/AGENTS.md).
