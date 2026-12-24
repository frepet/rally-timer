# AGENTS.md: rally-timer

Rally timing system for motorsport events. RFID tags on the cars are read by gates; the web app
turns those passes into stage times, heats, laps and championship standings.

This file covers the repository as a whole. For the web app, read
[`rally-timer-app/AGENTS.md`](rally-timer-app/AGENTS.md): it has the map of where everything is.

## Repository layout

```
rally-timer-app/    SvelteKit app (TypeScript + PostgreSQL): UI, API and all timing logic
uhf-gate/           Python gate client for a Raspberry Pi with a YRM100 RFID reader
.github/workflows/  CI: checks every pull request, builds the Docker image from main
seed.sh             Fills an empty local database with a deterministic data set
verify.sh           Checks the API's answers for that data set
dev-env.sh          Starts a local database and the web app without login
docker-compose.yml  The local database
simulate-pass.py    Sends gate passes to a running app by hand
dump-prod-to-local.sh   Replaces the local database with a copy of production (needs kubectl)
docs/, RALLYCROSS_HEATS_PLAN.md   Plans written before features were built; history, not reference
```

## Data flow

1. UHF gates read the tags on the cars and queue each pass locally (`uhf-gate/`).
2. The gate posts passes to `/api/gate-event` or, in batches, `/api/gate-sync`. It registers with
   a public key, an admin accepts it, and every later request is signed with its private key.
   A gate id keeps its first key: a gate that has lost its key file needs a new `GATE_UUID`.
3. The app stores every pass in PostgreSQL. All timing is computed from passes by the domain
   layer; there are no SQL timing views.
4. Gates send heartbeats to `/api/gate/[id]/heartbeat` to show that they are online.
5. Passes reach open browsers through PostgreSQL `LISTEN`/`NOTIFY` and server-sent events, so it
   works across replicas. Pages also poll slowly in case the stream is down.

## Rules for the whole repository

- **Never edit `.argocd-source-rally-timer-dev.yaml`**: ArgoCD Image Updater commits that file and
  overwrites manual changes.
- Timestamps are `BIGINT` milliseconds since the epoch, never `INTEGER`.
- Never write tokens or keys to a log.

## Web app commands

See [`rally-timer-app/AGENTS.md`](rally-timer-app/AGENTS.md#commands).

## Gate client (`uhf-gate/`)

```bash
pip install -r requirements.txt
cp .env.example .env        # API URL, serial port, …
python uhf_gate.py
python -m pytest tests/
```

| File             | Holds                                                                    |
| ---------------- | ------------------------------------------------------------------------ |
| `reader.py`      | YRM100 binary protocol (length-based framing, checked by checksum)       |
| `event_queue.py` | SQLite queue; a separate thread uploads, reading tags never waits for it |
| `api.py`         | API client, including registration and signing                           |
| `ntp_sync.py`    | Offset between NTP and the system clock, applied to every timestamp      |
| `key_manager.py` | The gate's Ed25519 key pair and request signatures                       |
| `config.py`      | Settings from `.env`; generates and stores the gate's id                 |

## CI and deployment

`.github/workflows/build.yml` runs on every pull request and on `main`: type check, lint and unit
tests, the gate client's tests, and the end-to-end checks.

A push to `main` (or a `v*` tag) also builds `rally-timer-app/Dockerfile` and pushes
`ghcr.io/frepet/rally-timer:dev` and `:dev-<sha>`. ArgoCD Image Updater on fph-cluster notices the
new tag, commits it to `fph-cluster/main`, and ArgoCD rolls it out. No `kubectl` is needed.

The database runs in the same cluster, managed by the CloudNativePG operator. To use the dev
database locally, forward it and take the connection string from the secret
`rally-timer-dev-app`:

```bash
kubectl port-forward -n rally-timer-dev svc/rally-timer-dev-rw 5432:5432
```
