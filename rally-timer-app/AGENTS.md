# AGENTS.md: rally-timer-app

## Commands

```bash
npm install
npm run dev          # dev server, needs DATABASE_URL
npm run dev:noauth   # the same without login; ../dev-env.sh also starts a database for it
npm run check        # type check
npm run lint         # Prettier + ESLint (npm run format fixes the formatting)
npm test             # unit tests; one file: npx vitest run src/lib/domain/rally/startOrder.test.ts
npm run test:e2e     # build, then end-to-end checks (see Tests)
```

## Where to look

Every feature uses the same name in every layer, so a change to relay teams is found under
`relay` in each of them. Only the texts of a rally are split further: `rallyAdmin`, `rallyResults`
and `stages`; texts used by several features are in `common`.

| To change…                                   | Look in                                                      |
| -------------------------------------------- | ------------------------------------------------------------ |
| a rule, a calculation, an order, a ranking   | `src/lib/domain/<feature>/`                                  |
| what a page or panel looks like              | `src/lib/features/<feature>/*.svelte`                        |
| what happens on a click in an admin page     | `src/lib/features/<feature>/*Admin.svelte.ts`, `*Actions.ts` |
| which panels a page shows                    | `src/routes/<page>/+page.svelte`                             |
| an endpoint                                  | `src/routes/api/<path>/+server.ts`                           |
| what an endpoint accepts                     | `src/lib/server/schemas/<feature>.ts`                        |
| what an endpoint returns                     | `src/lib/contracts/<feature>.ts`                             |
| what is read from or written to the database | `src/lib/server/<feature>/`                                  |
| the database schema                          | `src/lib/server/migrations/`                                 |
| a text the user sees                         | `src/lib/i18n/<feature>.ts`                                  |
| colours, fonts, sizes of the design          | `src/styles/theme.css`                                       |
| shared classes, `.panel` and `.data-table`   | `src/styles/{base,primitives}.css`                           |
| tables written in the text pages             | `src/styles/tables.css`                                      |
| the look or dates of the Christmas theme     | `src/lib/themes/christmas/`                                  |

Features: `championships`, `classes`, `drivers`, `events`, `gates`, `rally`, `rallycross`,
`relay`, `training`, plus `ratings`, `site` (header, menu, text pages, settings), `stage-start` (the start
screen) and `stage-events` (the log of one stage).

Shared by all features:

| Folder                       | Holds                                                                     |
| ---------------------------- | ------------------------------------------------------------------------- |
| `src/lib/components/`        | Building blocks: dialogs, chips, saved number fields, statistics          |
| `src/lib/ui/`                | Display helpers without markup: `UserAction`, `OpenModal`, dates, colours |
| `src/lib/api/`               | How the browser reaches the server: requests, live updates, polling       |
| `src/lib/audio/`             | Beeps, speech and the start countdown                                     |
| `src/lib/stores/`            | Login state and language                                                  |
| `src/lib/auth/`              | Login server defaults and who is an admin, for browser and server alike   |
| `src/lib/themes/`            | The list of themes, for browser and server alike, and their decorations   |
| `src/lib/domain/common/`     | Durations, rankings, statistics, scoring tables                           |
| `src/lib/server/http/`       | Request bodies, path parameters and event streams                         |
| `src/lib/server/events/`     | Which event a request is about, and whether it may change                 |
| `src/lib/server/realtime/`   | PostgreSQL `LISTEN`/`NOTIFY` channels                                     |
| `src/lib/server/metrics/`    | What `/metrics` reports to Prometheus                                     |
| `src/lib/server/submission/` | Turning a finished event into saved results                               |

Two paths worth knowing:

- **A gate pass**: `api/gate-event` or `api/gate-sync` → `server/gates/passIngestion.ts` stores it
  and links it to the event its gate belongs to → `server/realtime/` notifies → `api/liveRefresh.ts`
  reloads the result pages, which compute times from passes in `domain/`.
- **An admin page**: `routes/events/[id]/manage` → `features/<type>/<Type>Manager.svelte` → a
  `<Type>Admin` class with the state and actions → `api/apiClient.ts` → the endpoint.

## Layers

Imports only go down this list:

1. `routes`: pages compose features; endpoints check access, validate, call the server layer and
   the domain, and return JSON. No SQL and no rules here.
2. `features`: components and controllers for one feature. They may use other features' public
   pieces, such as `GateOptions`.
3. `components`, `ui`, `api`, `audio`, `stores`, `themes`, `i18n`, `auth`: know nothing about any
   feature. `auth` and `themes/siteTheme.ts` have no state, and the server uses them too.
4. `server`: SQL, authentication, notifications. Never imported by browser code. SQL reads and
   writes rows; it does not score, rank or aggregate (no `CASE`/`SUM`/`COUNT` that encode a rule).
5. `contracts`: types of what the API returns, shared by server and browser. No code.
6. `domain`: pure TypeScript, without SvelteKit, database or UI. All rules live here, each in one
   place. If two views need the same number, they call the same function.

## Conventions

**Files.** One concept per file. Components are `PascalCase.svelte`, everything else is
`camelCase.ts`, folders are kebab-case, and a test sits beside its file as `<name>.test.ts`. Files
with runes end in `.svelte.ts`.

**TypeScript.** Strict, no `any`. Exported functions and endpoints have explicit return types.
Constants are UPPER_SNAKE and named where they are used by more than one line or are not obvious;
durations come from `domain/common/duration.ts`. Imports: packages, then `$lib/…`, then relative,
separated by a blank line.

**Components.** Svelte 5 runes only. A short `/** … */` above `$props()` says what it is for when
its name does not. Use Flowbite Svelte before writing your own. Display only: sorting, grouping and
calculating belong in `domain`.

- Every button that calls the server goes through a `UserAction`, which guards against double
  clicks and shows failures.
- A page with several dialogs keeps one `OpenModal`:
  `bind:open={() => modal.name === 'edit', modal.setOpen}`.
- A settings field that saves by itself is a `SavedNumberField`.
- Fetched data is `$state.raw`. The value that decides whether a page can be shown is `null` until
  it has loaded.

**Texts.** Every string the user can see is in `src/lib/i18n/`, in Swedish and English, and is used
as `t.key`. Texts with values are functions: `(n: number) => \`Heat ${n}\``. The exception is what an endpoint
refuses with: that is in English.

**Endpoints.** Validate the body with `readBody(event, schema)` and path ids with `requireId` or
its siblings in `server/http/params.ts`. Changes start with `throwIfNotAdmin(event)` and run in
`inTransaction`, using `requireMutableEvent`, which locks the event and refuses a submitted one.
Refuse with `throw error(status, message)`; the message is shown to the user. A write that can
break a unique index goes through `refuseDuplicate`.

**SQL.** Tagged templates only (`` sql`…${value}` ``), never concatenated. PostgreSQL returns
`BIGINT` as text, so convert it with `toNumber` where the row is read.

**Browser requests.** Use `api` or `eventApi(eventId)` from `src/lib/api/apiClient.ts`; they add
the login and throw the server's message. What a page both polls and reloads after a change goes
through `latestAnswer`, so an older answer never replaces a newer one.

**Migrations.** Add `NNN_name.ts` with the next number, make it repeatable (`IF NOT EXISTS`,
`ON CONFLICT DO NOTHING`), and register it in `migrations/index.ts`. They run once, before the
first request, under a lock shared by all replicas. Never change one that has been released.

## Tests

Tests are part of a change, not a follow-up. For a domain function, write the test first.

- **Unit tests** (`npm test`) sit beside the code. Every domain function has them.
- **End-to-end checks** (`npm run test:e2e`; CI builds first and then runs only `test:events`)
  need Docker and Chrome, or the path of another Chromium in `CHROME_PATH`. They start their own
  PostgreSQL and the built server and never touch your database. `scripts/e2e/run.mjs` calls
  the checks, one file per area:
  - `migrations.mjs`: an empty database, and one from before events existed
  - `events.mjs`: events side by side, gate reuse, submitting and locking
  - `api-contract.mjs`: gate registration, bad input, repeated uploads
  - `rally.mjs`, `rallycross.mjs`, `relay.mjs`, `training.mjs`: whole races through the gate endpoints
  - `ui.mjs`: clicks through every page in a browser

  The other files there are helpers: `database.mjs` and `server.mjs` start what is tested,
  `ratings.mjs` holds assertions that several checks share, and `support.mjs` waiting and ports.

Before a pull request: `npm run check && npm run lint && npm test && npm run test:e2e`.
