"""Vectorized client for src/sim/neural/server.ts: a few Node processes, each hosting a batch of envs."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parent.parent


class NodeVecEnv:
    def __init__(self, procs: int, envs_per_proc: int, pool: str | None, opts: dict, seed: int = 1):
        self.n = procs * envs_per_proc
        self.per = envs_per_proc
        self.procs = [
            subprocess.Popen(
                # node + tsx's CLI directly: works on Windows (where npx is a .cmd) and skips the npm exec wrapper.
                ["node", "node_modules/tsx/dist/cli.mjs", "src/sim/neural/server.ts"],
                cwd=REPO,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                text=True,
                bufsize=1,
            )
            for _ in range(procs)
        ]
        replies = self._all(
            [{"op": "config", "n": envs_per_proc, "seed": seed * 1000 + i, "pool": pool, "opts": opts} for i in range(procs)]
        )
        self.obs_dim = replies[0]["obsDim"]
        self.pool_size = replies[0]["pool"]

    def _all(self, reqs: list[dict]) -> list[dict]:
        # Write every request first so the processes work in parallel, then collect.
        for proc, req in zip(self.procs, reqs):
            proc.stdin.write(json.dumps(req) + "\n")
            proc.stdin.flush()
        out = []
        for proc in self.procs:
            line = proc.stdout.readline()
            if not line:
                raise RuntimeError("env server exited")
            reply = json.loads(line)
            if "error" in reply:
                raise RuntimeError(f"env server: {reply['error']}")
            out.append(reply)
        return out

    def _merge(self, replies: list[dict]) -> dict:
        merged: dict = {}
        for key in replies[0]:
            merged[key] = [item for r in replies for item in r[key]]
        return merged

    def set_opts(self, opts: dict) -> None:
        self._all([{"op": "opts", "opts": opts}] * len(self.procs))

    def reset(self) -> np.ndarray:
        return np.asarray(self._merge(self._all([{"op": "reset"}] * len(self.procs)))["obs"], dtype=np.float32)

    def step(self, actions: np.ndarray) -> dict:
        acts = actions.tolist()
        reqs = [{"op": "step", "actions": acts[i * self.per : (i + 1) * self.per]} for i in range(len(self.procs))]
        return self._arrays(self._merge(self._all(reqs)))

    def scripted(self) -> dict:
        out = self._merge(self._all([{"op": "scripted"}] * len(self.procs)))
        res = self._arrays(out)
        res["action"] = np.asarray(out["action"], dtype=np.float32)
        res["actedOn"] = np.asarray(out["actedOn"], dtype=np.float32)
        return res

    @staticmethod
    def _arrays(m: dict) -> dict:
        return {
            "obs": np.asarray(m["obs"], dtype=np.float32),
            "reward": np.asarray(m["reward"], dtype=np.float32),
            "terminated": np.asarray(m["terminated"], dtype=bool),
            "truncated": np.asarray(m["truncated"], dtype=bool),
            "final": m["final"],
            "info": m["info"],
        }

    def close(self) -> None:
        for proc in self.procs:
            proc.stdin.close()
            proc.wait(timeout=10)
