# Neural worker trainer

A research toy: train a small neural net to steer one worker (the first miner) while the rest of the colony stays on the scripted AI. The sim side lives in [`src/sim/neural/`](../src/sim/neural/); this folder is the Python trainer. Design notes: [docs/agent/sim-harness.md](../docs/agent/sim-harness.md#neural-worker-env).

Nothing here touches the game. The browser build never loads a policy.

## Setup

You need Node.js 20+ (with `npm ci` done in the repo root) and Python 3.10+. Linux, macOS and Windows all work (on Windows, `train\.venv\Scripts\python` stands in for `train/.venv/bin/python`). No GPU needed: the sim is the bottleneck. [uv](https://docs.astral.sh/uv/) is the quickest way to get the venv:

```bash
uv venv train/.venv --python 3.11
uv pip install --python train/.venv/bin/python -r train/requirements.txt \
  --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple
```

Plain `python -m venv train/.venv && train/.venv/bin/pip install -r train/requirements.txt` works too. Training runs on the CPU; a GPU buys little for a net this small.

## Run it

All commands run from the repo root.

```bash
# 1. Start states: mid-game snapshots of scripted colonies (a few minutes)
npx tsx src/sim/neural/snapshots.ts --seeds 1-48 --at 3000,10000,25000,50000,80000 --out train/data/pool.jsonl
npx tsx src/sim/neural/snapshots.ts --seeds 101-106 --at 10000,25000,50000,80000 --out train/data/eval.jsonl

# 2. Behavior cloning: copy the scripted worker's steering
train/.venv/bin/python train/bc.py --pool train/data/pool.jsonl --out train/runs/bc

# 3. PPO, starting from the cloned policy (calm curriculum first, then enemies)
train/.venv/bin/python train/ppo.py --pool train/data/pool.jsonl --init train/runs/bc/bc.pt --out train/runs/ppo1

# 4. Neural vs scripted on held-out starts
npx tsx src/sim/neural/eval.ts --policy train/runs/ppo1/policy.json --pool train/data/eval.jsonl
```

Want a two-minute end-to-end check first? Skip step 1 (no `--pool` starts fresh colonies) and shrink everything:

```bash
train/.venv/bin/python train/bc.py --procs 2 --envs 2 --steps 60 --epochs 2 --episode-ticks 200 --out train/runs/smoke-bc
train/.venv/bin/python train/ppo.py --procs 2 --envs 2 --rollout 32 --updates 3 --calm-updates 1 \
  --episode-ticks 80 --init train/runs/smoke-bc/bc.pt --out train/runs/smoke-ppo
```

## What you get

- `bc.pt` / `ckpt.pt`: PyTorch checkpoints (`--init` takes either).
- `policy.json`: the actor's weights plus the observation normalizer. [`policy.ts`](../src/sim/neural/policy.ts) runs it in TypeScript with no Python, which is what `eval.ts` uses.
- `progress.csv` (PPO): per update, reward per step, packs banked / deaths / damage per 1k steps, action std and steps per second.

## Knobs

`--procs` Node processes times `--envs` envs each is the batch. The sim is the bottleneck (about 1.5k ticks/s per core, 4 ticks per decision), so set `--procs` near your free core count. `--calm-updates` is how long PPO trains with enemies wiped before switching them on. Reward weights live in `REWARD` in [`env.ts`](../src/sim/neural/env.ts). `ppo.py --discrete` swaps continuous steering for 9 choices (stand still, or full speed toward one of 8 compass headings); `policy.json` then carries the action table and play takes the top logit. `ppo.py --reward '{"progress": 5}'` overrides individual weights for one run without editing code. To end a PPO run early, `touch <out>/STOP`: it saves `ckpt.pt` and `policy.json` after the current update and exits. `--help` on either script lists the rest.

### Sims on other machines

The trainer can drive sim processes on other boxes over TCP. On each box (repo checked out, `npm ci` done, Node 20+):

```bash
node node_modules/tsx/dist/cli.mjs src/sim/neural/server.ts --listen 7790
```

Then add one `--remote host:7790` per process you want there (repeat it), on top of or instead of local `--procs`:

```bash
train/.venv/bin/python train/ppo.py --pool train/data/pool.jsonl --procs 3 --remote box-a:7790 --remote box-a:7790 --remote box-b:7790 --out train/runs/ppo1
```

Each connection gets its own Node process on that box (about one core). Pool snapshots go over the wire, so the boxes need no `train/data/`. The server runs whatever sim requests it gets, so keep the port on a trusted network.

`train/data/` and `train/runs/` are gitignored.
