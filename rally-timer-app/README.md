# rally-timer-app

SvelteKit web app for the rally timing system: the timing UI, the REST API and the live results.

To find your way in the code, or before changing it, read [AGENTS.md](AGENTS.md). It has the map
of the code, the conventions, all commands and how the tests work.

## Local development

You need Node.js 24+ and Docker.

```bash
npm install
../dev-env.sh        # starts an empty PostgreSQL and the app, without login
```

`../seed.sh` fills that database with test data.

To use another database, such as a port-forward to the cluster's (see [../AGENTS.md](../AGENTS.md)):

```bash
export DATABASE_URL="postgres://user:pass@localhost:5432/rally_timer"
npm run dev
```

## Environment variables

| Variable                                                                          | Description                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `DATABASE_URL`                                                                    | PostgreSQL connection string. Required.                          |
| `KEYCLOAK_BASE`, `KEYCLOAK_REALM`                                                 | Where the server checks logins. Defaults in `src/lib/auth/`.     |
| `PUBLIC_KEYCLOAK_URL`, `PUBLIC_KEYCLOAK_REALM`, `PUBLIC_KEYCLOAK_CLIENT_ID`       | Where the browser logs in. Same defaults.                        |
| `PUBLIC_FEATURE_DRIVER_RATINGS`                                                   | `true` shows driver ratings.                                     |
| `PUBLIC_BUILD_SHA`                                                                | Build shown in the footer; set by the Docker build.              |
| `SKIP_AUTH`, `PUBLIC_SKIP_AUTH`                                                   | `true` turns login off. Ignored by the server in production.     |
| `NODE_ENV`                                                                        | `production` in production.                                      |

## Production

GitHub Actions builds the `Dockerfile` on every push to `main`, and ArgoCD deploys it. See
[../AGENTS.md](../AGENTS.md#ci-and-deployment).
