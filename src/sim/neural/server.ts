/**
 * JSON-lines bridge so a Python trainer can drive a batch of `NeuralWorkerEnv`s.
 * One request per stdin line, one reply per stdout line. Envs auto-reset when an
 * episode ends; the reply then carries the final observation in `final[i]`.
 *
 *   {"op":"config","n":4,"seed":1,"pool":"snapshots.jsonl","opts":{...EnvOpts}}  -> {"obsDim":187,"pool":120}
 *     ("poolLines":[...] instead of "pool" sends the snapshots inline; remote trainers use it)
 *   {"op":"opts","opts":{...}}                       -> {"ok":true}     (applies from each env's next reset)
 *   {"op":"reset"}                                    -> {"obs":[[..],..]}
 *   {"op":"step","actions":[[dx,dy,throttle],..]}     -> {"obs","reward","truncated","final","info"}
 *   {"op":"scripted"}                                 -> same, plus "action" and "actedOn" (imitation data)
 *
 * Run: npx tsx src/sim/neural/server.ts
 *
 * Network mode, for sims on other machines: `--listen <port>` (or `<host:port>`) accepts TCP
 * connections and runs one stdin/stdout server process per connection, so a trainer opens one
 * connection per process it wants on that box. Inline `poolLines` only: a network client can
 * not name files to read.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { type Action, type EnvOpts, NeuralWorkerEnv, type StepResult } from "@/sim/neural/env";
import { OBS_DIM } from "@/sim/neural/observe";

type Request =
  | { op: "config"; n: number; seed?: number; pool?: string | null; poolLines?: string[]; opts?: EnvOpts }
  | { op: "opts"; opts: EnvOpts }
  | { op: "reset" }
  | { op: "step"; actions: Action[] }
  | { op: "scripted" };

let envs: NeuralWorkerEnv[] = [];
let opts: EnvOpts = {};
let pool: string[] = [];
let rngState = 1;

/** Mulberry32, local to the bridge so start-state picks never touch the game's rng. */
function nextRandom(): number {
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function resetEnv(env: NeuralWorkerEnv): number[] {
  if (pool.length) {
    const start = JSON.parse(pool[Math.floor(nextRandom() * pool.length)]);
    return env.reset({ ...opts, start });
  }
  return env.reset({ ...opts, seed: Math.floor(nextRandom() * 2 ** 31) });
}

function batch(results: StepResult[]) {
  const final: (number[] | null)[] = [];
  const obs = results.map((r, i) => {
    if (!r.truncated && !r.terminated) {
      final.push(null);
      return r.obs;
    }
    final.push(r.obs);
    return resetEnv(envs[i]);
  });
  return {
    obs,
    reward: results.map((r) => r.reward),
    terminated: results.map((r) => r.terminated),
    truncated: results.map((r) => r.truncated),
    final,
    info: results.map((r) => r.info),
  };
}

function handle(req: Request): unknown {
  switch (req.op) {
    case "config":
      opts = req.opts ?? {};
      rngState = req.seed ?? 1;
      if (req.pool && process.env.NEURAL_NO_POOL_FILES)
        throw new Error("pool files are off here; send poolLines");
      pool = req.poolLines
        ? req.poolLines
        : req.pool
          ? readFileSync(req.pool, "utf8")
              .split("\n")
              .filter((line) => line.trim())
          : [];
      envs = Array.from({ length: req.n }, () => new NeuralWorkerEnv());
      return { obsDim: OBS_DIM, pool: pool.length };
    case "opts":
      opts = { ...opts, ...req.opts };
      return { ok: true };
    case "reset":
      return { obs: envs.map(resetEnv) };
    case "step":
      return batch(envs.map((env, i) => env.step(req.actions[i])));
    case "scripted": {
      const results = envs.map((env) => env.stepScripted());
      return {
        ...batch(results),
        action: results.map((r) => r.action),
        actedOn: results.map((r) => r.actedOn),
      };
    }
  }
}

function serveStdio() {
  const rl = createInterface({ input: process.stdin });
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let reply: unknown;
    try {
      reply = handle(JSON.parse(line) as Request);
    } catch (err) {
      reply = { error: err instanceof Error ? err.message : String(err) };
    }
    process.stdout.write(JSON.stringify(reply) + "\n");
  });
}

function serveTcp(listen: string) {
  const [host, port] = listen.includes(":") ? listen.split(":") : ["0.0.0.0", listen];
  const server = createServer((socket) => {
    // Re-run this script in stdio mode, with the same loader flags (tsx) this process got.
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1]], {
      stdio: ["pipe", "pipe", "inherit"],
      env: { ...process.env, NEURAL_NO_POOL_FILES: "1" },
    });
    socket.pipe(child.stdin);
    child.stdout.pipe(socket);
    child.stdin.on("error", () => socket.destroy());
    socket.on("error", () => child.kill());
    socket.on("close", () => child.kill());
    child.on("exit", () => socket.destroy());
  });
  server.listen(Number(port), host, () => {
    const addr = server.address();
    console.error(
      `neural env server listening on ${host}:${typeof addr === "object" && addr ? addr.port : port}`
    );
  });
}

const listenAt = process.argv.indexOf("--listen");
if (listenAt >= 0) serveTcp(process.argv[listenAt + 1]);
else serveStdio();
