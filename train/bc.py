"""Behavior cloning: teach the actor to steer like the scripted worker AI.

    train/.venv/bin/python train/bc.py --pool train/data/pool.jsonl --steps 3000 --out train/runs/bc

Collects (observation, scripted action) pairs from the env's `scripted` op, then fits the
actor's mean action with MSE. Writes bc.pt (for ppo.py --init) and policy.json.
"""

from __future__ import annotations

import argparse
import time
from pathlib import Path

import numpy as np
import torch

from envs import NodeVecEnv
from model import ActorCritic, RunningNorm, export_policy


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--pool", default=None)
    p.add_argument("--procs", type=int, default=6)
    p.add_argument("--remote", action="append", default=[], help="host:port of a server.ts --listen, one per process (repeatable)")
    p.add_argument("--envs", type=int, default=8)
    p.add_argument("--steps", type=int, default=3000, help="scripted steps per env")
    p.add_argument("--episode-ticks", type=int, default=6000)
    p.add_argument("--epochs", type=int, default=30)
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--out", default="train/runs/bc")
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    torch.manual_seed(a.seed)

    env = NodeVecEnv(a.procs, a.envs, a.pool, {"episodeTicks": a.episode_ticks}, seed=a.seed, remotes=a.remote)
    env.reset()
    xs, ys = [], []
    t0 = time.time()
    for step in range(a.steps):
        r = env.scripted()
        keep = r["actedOn"][:, 11] < 0.5  # skip reboot windows: the controller is not consulted there
        xs.append(r["actedOn"][keep])
        ys.append(r["action"][keep])
        if step % 250 == 0:
            print(f"collect {step}/{a.steps} {time.time() - t0:.0f}s", flush=True)
    env.close()
    x = np.concatenate(xs)
    y = np.concatenate(ys)
    np.savez_compressed(out / "bc-data.npz", x=x, y=y)
    print(f"dataset {x.shape} in {time.time() - t0:.0f}s", flush=True)

    norm = RunningNorm(x.shape[1])
    norm.update(x)
    xn = torch.from_numpy(norm(x))
    yt = torch.from_numpy(y)
    idx = torch.randperm(len(xn))
    split = int(len(xn) * 0.9)
    tr, va = idx[:split], idx[split:]

    model = ActorCritic(x.shape[1])
    opt = torch.optim.Adam(model.actor.parameters(), lr=1e-3)
    for epoch in range(a.epochs):
        perm = tr[torch.randperm(len(tr))]
        for i in range(0, len(perm), 1024):
            b = perm[i : i + 1024]
            loss = ((model.actor(xn[b]) - yt[b]) ** 2).mean()
            opt.zero_grad()
            loss.backward()
            opt.step()
        with torch.no_grad():
            val = ((model.actor(xn[va]) - yt[va]) ** 2).mean().item()
        print(f"epoch {epoch} train {loss.item():.4f} val {val:.4f}", flush=True)

    torch.save({"model": model.state_dict(), "norm": norm.state_dict()}, out / "bc.pt")
    export_policy(model, norm, str(out / "policy.json"))
    print(f"wrote {out / 'bc.pt'} and {out / 'policy.json'}")


if __name__ == "__main__":
    main()
