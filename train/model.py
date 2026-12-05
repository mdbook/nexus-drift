"""Actor/critic nets, observation normalizer and the JSON export the game-side policy.ts reads."""

from __future__ import annotations

import json
import math

import numpy as np
import torch
from torch import nn

ACT_DIM = 3  # dx, dy, throttle
CLIP = 5.0  # normalized observations are clipped to ±CLIP here and in policy.ts
# Discrete steering (--discrete): stand still, or full throttle toward one of 8 compass headings.
ACTIONS = [[0.0, 0.0, 0.0]] + [[math.cos(k * math.pi / 4), math.sin(k * math.pi / 4), 1.0] for k in range(8)]


class RunningNorm:
    """Running mean/var of observations (Welford over batches)."""

    def __init__(self, dim: int):
        self.mean = np.zeros(dim, dtype=np.float64)
        self.var = np.ones(dim, dtype=np.float64)
        self.count = 1e-4

    def update(self, x: np.ndarray) -> None:
        bm, bv, bc = x.mean(0), x.var(0), x.shape[0]
        delta = bm - self.mean
        total = self.count + bc
        self.mean = self.mean + delta * bc / total
        self.var = (self.var * self.count + bv * bc + delta**2 * self.count * bc / total) / total
        self.count = total

    @property
    def std(self) -> np.ndarray:
        return np.sqrt(self.var + 1e-8)

    def __call__(self, x: np.ndarray) -> np.ndarray:
        return np.clip((x - self.mean) / self.std, -CLIP, CLIP).astype(np.float32)

    def state_dict(self) -> dict:
        return {"mean": self.mean, "var": self.var, "count": self.count}

    def load_state_dict(self, d: dict) -> None:
        self.mean, self.var, self.count = d["mean"], d["var"], d["count"]


def mlp(inp: int, hidden: int, out: int) -> nn.Sequential:
    return nn.Sequential(nn.Linear(inp, hidden), nn.ReLU(), nn.Linear(hidden, hidden), nn.ReLU(), nn.Linear(hidden, out))


class ActorCritic(nn.Module):
    """Continuous: a Gaussian over [dx, dy, throttle]. Discrete: a categorical over ACTIONS."""

    def __init__(self, obs_dim: int, hidden: int = 128, discrete: bool = False):
        super().__init__()
        self.discrete = discrete
        self.actor = mlp(obs_dim, hidden, len(ACTIONS) if discrete else ACT_DIM)
        self.critic = mlp(obs_dim, 256, 1)
        self.log_std = nn.Parameter(torch.full((ACT_DIM,), -1.0))

    def dist(self, obs: torch.Tensor) -> torch.distributions.Distribution:
        if self.discrete:
            return torch.distributions.Categorical(logits=self.actor(obs))
        return torch.distributions.Normal(self.actor(obs), self.log_std.exp().expand(obs.shape[0], ACT_DIM))

    def log_prob(self, d: torch.distributions.Distribution, act: torch.Tensor) -> torch.Tensor:
        return d.log_prob(act.long()) if self.discrete else d.log_prob(act).sum(-1)

    def entropy(self, d: torch.distributions.Distribution) -> torch.Tensor:
        return d.entropy() if self.discrete else d.entropy().sum(-1)

    def to_env(self, act: np.ndarray) -> np.ndarray:
        """Sampled actions as the env's [dx, dy, throttle] rows."""
        return np.asarray(ACTIONS, np.float32)[act.astype(int)] if self.discrete else act

    def value(self, obs: torch.Tensor) -> torch.Tensor:
        return self.critic(obs).squeeze(-1)


def export_policy(model: ActorCritic, norm: RunningNorm, path: str) -> None:
    """Write the actor as PolicyWeights JSON (see src/sim/neural/policy.ts)."""
    layers = [m for m in model.actor if isinstance(m, nn.Linear)]
    data = {
        "obsMean": norm.mean.tolist(),
        "obsStd": norm.std.tolist(),
        "layers": [{"w": layer.weight.detach().tolist(), "b": layer.bias.detach().tolist()} for layer in layers],
    }
    if model.discrete:
        data["actions"] = ACTIONS
    with open(path, "w") as f:
        json.dump(data, f)
