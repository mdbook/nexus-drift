"""PPO for the steered worker (CleanRL-style, continuous actions, CPU).

    train/.venv/bin/python train/ppo.py --pool train/data/pool.jsonl --init train/runs/bc/bc.pt --out train/runs/ppo1

Curriculum: starts with enemies wiped (learn to mine and haul), switches enemies on after
--calm-updates updates. Time limits are truncations: the return bootstraps from V(final obs).
Logs progress.csv and exports policy.json every --save-every updates.
"""

from __future__ import annotations

import argparse
import csv
import json
import time
from pathlib import Path

import numpy as np
import torch

from envs import NodeVecEnv
from model import ActorCritic, RunningNorm, export_policy


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--pool", default=None)
    p.add_argument("--init", default=None, help="bc.pt or a ppo checkpoint to start from")
    p.add_argument("--procs", type=int, default=6)
    p.add_argument("--remote", action="append", default=[], help="host:port of a server.ts --listen, one per process (repeatable)")
    p.add_argument("--envs", type=int, default=8)
    p.add_argument("--rollout", type=int, default=256)
    p.add_argument("--updates", type=int, default=2000)
    p.add_argument("--calm-updates", type=int, default=100)
    p.add_argument("--episode-ticks", type=int, default=6000)
    p.add_argument("--gamma", type=float, default=0.997)
    p.add_argument("--lam", type=float, default=0.95)
    p.add_argument("--lr", type=float, default=3e-4)
    p.add_argument("--epochs", type=int, default=8)
    p.add_argument("--minibatch", type=int, default=2048)
    p.add_argument("--clip", type=float, default=0.2)
    p.add_argument("--ent", type=float, default=0.0)
    p.add_argument("--vf", type=float, default=0.5)
    p.add_argument("--save-every", type=int, default=25)
    p.add_argument("--discrete", action="store_true", help="8 headings + stand still instead of continuous steering")
    p.add_argument("--reward", default=None, help='JSON overrides for REWARD in env.ts, e.g. \'{"progress": 5}\'')
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--out", default="train/runs/ppo")
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    torch.manual_seed(a.seed)
    torch.set_num_threads(2)

    calm = a.calm_updates > 0
    opts = {"episodeTicks": a.episode_ticks, "enemies": not calm}
    if a.reward:
        opts["reward"] = json.loads(a.reward)
    env = NodeVecEnv(a.procs, a.envs, a.pool, opts, seed=a.seed, remotes=a.remote)
    ck = torch.load(a.init, weights_only=False) if a.init else None
    discrete = ck.get("discrete", False) if ck else a.discrete
    model = ActorCritic(env.obs_dim, discrete=discrete)
    norm = RunningNorm(env.obs_dim)
    start = 0
    if ck:
        model.load_state_dict(ck["model"])
        norm.load_state_dict(ck["norm"])
        start = ck.get("update", 0)
    opt = torch.optim.Adam(model.parameters(), lr=a.lr, eps=1e-5)

    N, T = env.n, a.rollout
    obs_raw = env.reset()
    ret_rms, run_ret = RunningNorm(1), np.zeros(N)
    log = open(out / "progress.csv", "a", newline="")
    writer = csv.writer(log)
    if log.tell() == 0:
        writer.writerow(["update", "steps", "enemies", "reward_per_step", "banked_per_1k", "deaths_per_1k", "damage_per_1k", "std", "sps"])

    steps = 0
    for update in range(start, start + a.updates):
        if calm and update - start >= a.calm_updates:
            calm = False
            env.set_opts({"enemies": True})  # takes effect as each env resets
        t0 = time.time()
        b_obs = np.zeros((T, N, env.obs_dim), np.float32)
        b_act = np.zeros((T, N) if discrete else (T, N, 3), np.float32)
        b_logp = np.zeros((T, N), np.float32)
        b_rew = np.zeros((T, N), np.float32)
        b_val = np.zeros((T + 1, N), np.float32)
        b_done = np.zeros((T, N), np.float32)
        tot = {"reward": 0.0, "banked": 0.0, "deaths": 0.0, "damage": 0.0, "eps": 0}
        for t in range(T):
            norm.update(obs_raw)
            o = norm(obs_raw)
            with torch.no_grad():
                ot = torch.from_numpy(o)
                d = model.dist(ot)
                act = d.sample()
                b_logp[t] = model.log_prob(d, act).numpy()
                b_val[t] = model.value(ot).numpy()
            b_obs[t], b_act[t] = o, act.numpy()
            r = env.step(model.to_env(act.numpy()))
            rew = r["reward"].astype(np.float64)
            tot["reward"] += rew.sum()
            for info in r["info"]:
                tot["banked"] += info["banked"]
                tot["deaths"] += info["deaths"]
                tot["damage"] += info["damage"]
            ended = r["truncated"] | r["terminated"]
            # Truncation: fold the bootstrap value of the real final state into this reward.
            for i in np.nonzero(r["truncated"] & ~r["terminated"])[0]:
                with torch.no_grad():
                    fv = model.value(torch.from_numpy(norm(np.asarray([r["final"][i]], np.float32)))).item()
                rew[i] += a.gamma * fv * np.sqrt(ret_rms.var[0] + 1e-8)
            tot["eps"] += int(ended.sum())
            # Scale rewards by a running std of the discounted return (CleanRL NormalizeReward).
            run_ret = run_ret * a.gamma + rew
            ret_rms.update(run_ret.reshape(-1, 1))
            run_ret[ended] = 0
            b_rew[t] = rew / np.sqrt(ret_rms.var[0] + 1e-8)
            b_done[t] = ended
            obs_raw = r["obs"]
            steps += N
        t_roll = time.time() - t0
        with torch.no_grad():
            b_val[T] = model.value(torch.from_numpy(norm(obs_raw))).numpy()

        adv = np.zeros((T, N), np.float32)
        gae = np.zeros(N, np.float32)
        for t in reversed(range(T)):
            nonterm = 1.0 - b_done[t]
            delta = b_rew[t] + a.gamma * b_val[t + 1] * nonterm - b_val[t]
            gae = delta + a.gamma * a.lam * nonterm * gae
            adv[t] = gae
        ret = adv + b_val[:T]

        fo = torch.from_numpy(b_obs.reshape(T * N, -1))
        fa = torch.from_numpy(b_act.reshape((T * N,) + b_act.shape[2:]))
        flp = torch.from_numpy(b_logp.reshape(-1))
        fadv = torch.from_numpy(adv.reshape(-1))
        fret = torch.from_numpy(ret.reshape(-1))
        for _ in range(a.epochs):
            perm = torch.randperm(T * N)
            for i in range(0, T * N, a.minibatch):
                mb = perm[i : i + a.minibatch]
                d = model.dist(fo[mb])
                logp = model.log_prob(d, fa[mb])
                ratio = (logp - flp[mb]).exp()
                madv = (fadv[mb] - fadv[mb].mean()) / (fadv[mb].std() + 1e-8)
                pg = torch.max(-madv * ratio, -madv * ratio.clamp(1 - a.clip, 1 + a.clip)).mean()
                vloss = ((model.value(fo[mb]) - fret[mb]) ** 2).mean()
                loss = pg + a.vf * vloss - a.ent * model.entropy(d).mean()
                opt.zero_grad()
                loss.backward()
                torch.nn.utils.clip_grad_norm_(model.parameters(), 0.5)
                opt.step()

        k = 1000 / (T * N)  # per 1000 decisions (= 4000 ticks of one worker)
        sps = T * N / (time.time() - t0)
        writer.writerow(
            [update, steps, int(not calm), tot["reward"] / (T * N), tot["banked"] * k, tot["deaths"] * k,
             tot["damage"] * k, float(model.entropy(d).mean()) if discrete else float(model.log_std.exp().mean()), round(sps)]
        )
        log.flush()
        print(f"u{update} {'calm' if calm else 'enemies'} r/step {tot['reward'] / (T * N):.4f} banked/1k {tot['banked'] * k:.2f} deaths/1k {tot['deaths'] * k:.2f} sps {sps:.0f} (rollout {t_roll:.1f}s, update {time.time() - t0 - t_roll:.1f}s)", flush=True)
        stop = (out / "STOP").exists()  # touch <out>/STOP to end the run cleanly after this update
        if stop or (update + 1) % a.save_every == 0 or update == start + a.updates - 1:
            torch.save(
                {"model": model.state_dict(), "norm": norm.state_dict(), "update": update + 1, "discrete": discrete},
                out / "ckpt.pt",
            )
            export_policy(model, norm, str(out / "policy.json"))
        if stop:
            break
    env.close()


if __name__ == "__main__":
    main()
