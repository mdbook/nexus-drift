# Development

## Setup

You need Node.js 24 or newer (CI and the Docker image use 24) and npm.

```bash
npm ci
npm run dev      # Vite dev server, on this machine only
```

The dev server uses port 5173, or the next free one. Set `PORT` to start from another port: `PORT=3000 npm run dev`.

## Scripts

```bash
npm run typecheck     # type checking
npm test              # unit tests (612 tests)
npm run lint
npm run format:check
npm run build         # typecheck + production build into dist/
npm run preview       # serve dist/ on port 4173, on all network interfaces
npm run sim           # headless simulation harness (below)
```

## Testing

612 tests across `src/game/__tests__/`, `src/sim/`, `src/lib/`, and `src/components/`. See [docs/agent/operations.md](agent/operations.md) for the per-file breakdown.

## Beta indicator

`npm run dev` and any host whose name starts with `nexus-drift-beta` show an amber `BETA` pill next to the version button, a tinted favicon, and a `[BETA]` title prefix. Detection lives in `src/lib/isBetaBuild.ts`.

## Simulation harness

`npm run sim` runs the game headless and exports its state and telemetry for balance analysis. It needs no browser, it's read-only, and a given seed always produces the same output. The code is in `src/sim/` and reuses the pure sim core (`createInitialGameState` + `advanceGame` + `computeDerived`) without changing gameplay logic.

```bash
# Snapshot the derived metrics at specific ticks (deterministic for a given seed)
npm run sim -- --seed 42 --ticks 200 --snapshot 50,100,200

# Periodic snapshots, include the full GameState, write to a file
npm run sim -- --seed 42 --ticks 5000 --every 500 --state --out run.json

# Capture autobuy + worker-target decision traces (why each choice was made)
npm run sim -- --seed 42 --ticks 5000 --trace --out run.json
```

`--seed` and `--ticks` are required. The rest are optional:

- `--snapshot <csv>` and/or `--every <n>` pick which ticks to capture. Default is just the final tick.
- `--state` adds the full `GameState`, which is heavy. Without it you get the lightweight `DerivedState` only.
- `--trace` captures decision traces into `result.traces`. Tracing doesn't change the sim; the run is byte-identical with it off.
- `--autobuy-master <all|none|custom>` sets the master autobuy switch for the run. Default is `all`; `none` runs without autobuy.
- `--out <path>` writes JSON to a file instead of stdout.

Export uses plain `JSON.stringify`, and the output reloads through the existing `migrateGameState` path. See [`docs/agent/sim-harness.md`](agent/sim-harness.md) for the full API and design.

## Build and deploy

```bash
npm run build

# Docker (Nginx serves the static build on port 80)
docker build -t nexus-drift .
docker run --rm -p 8080:80 nexus-drift

# Compose (same thing on http://localhost:8080)
docker compose up --build
```

The repo also deploys a static preview to GitHub Pages on every push to `main` (`.github/workflows/pages.yml`). It sets `GITHUB_PAGES=true` so Vite uses `base: "/nexus-drift/"`. Normal builds keep `base: "/"`.

## CI

GitLab CI runs:

- **verify**: `npm ci`, `npm run typecheck`, `npm run format:check`, `npm run lint`, `npm test`
- **image build**: a Kaniko build that publishes the container image
- **notifications**: success and failure alerts, skipped on branches that have no `WEBHOOK_URL`

Release images are built only for `main` and `dev`. A push publishes the commit SHA and the exact `package.json` version tag; `main` also moves `:latest` and `dev` also moves `:dev`. Only `main` publishes `:latest`. CI fails if the version tag already exists, or if it can't tell, so a version can't be silently retargeted.

The weekly scheduled pipeline rebuilds `main` to pick up base image updates. It runs the same **verify** checks first, then publishes only `:latest` and a dated tag such as `:2026-01-31`. It never touches a version tag.
