import { type ChildProcess, spawn } from "node:child_process";
import { connect } from "node:net";
import { createInterface } from "node:readline";
import { afterAll, describe, expect, it } from "vitest";
import { OBS_DIM } from "@/sim/neural/observe";

let server: ChildProcess | undefined;
afterAll(() => server?.kill());

/** Starts `server.ts --listen` on a free port and resolves with the port it printed. */
function listen(): Promise<number> {
  server = spawn(
    process.execPath,
    ["node_modules/tsx/dist/cli.mjs", "src/sim/neural/server.ts", "--listen", "127.0.0.1:0"],
    {
      stdio: ["ignore", "ignore", "pipe"],
    }
  );
  return new Promise((resolve, reject) => {
    server!.stderr!.on("data", (chunk: Buffer) => {
      const m = /listening on [\d.]+:(\d+)/.exec(chunk.toString());
      if (m) resolve(Number(m[1]));
    });
    server!.on("exit", (code) => reject(new Error(`server exited ${code}`)));
  });
}

describe("neural env server, network mode", () => {
  it("serves envs over TCP from inline pool lines and refuses pool file paths", async () => {
    const port = await listen();
    const socket = connect(port, "127.0.0.1");
    const lines = createInterface({ input: socket })[Symbol.asyncIterator]();
    const ask = async (req: object) => {
      socket.write(JSON.stringify(req) + "\n");
      return JSON.parse((await lines.next()).value as string);
    };
    expect((await ask({ op: "config", n: 1, pool: "package.json" })).error).toMatch(/poolLines/);
    expect(await ask({ op: "config", n: 2, poolLines: [], opts: { enemies: false } })).toEqual({
      obsDim: OBS_DIM,
      pool: 0,
    });
    const reset = await ask({ op: "reset" });
    expect(reset.obs).toHaveLength(2);
    expect(reset.obs[0]).toHaveLength(OBS_DIM);
    socket.end();
  }, 60_000);
});
