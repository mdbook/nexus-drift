import { describe, expect, it } from "vitest";
import { sameLogView } from "@/lib/logView";
import type { LogEntry } from "@/game/types";

const entry = (tick: number, message: string): LogEntry => ({ tick, category: "system", message });
const view = (log: LogEntry[], currentTick: number, archiveLog: LogEntry[] = []) => ({
  log,
  archiveLog,
  currentTick,
});

describe("sameLogView", () => {
  it("treats a cloned log inside the same second as unchanged", () => {
    const log = [entry(40, "b"), entry(10, "a")];
    const clone = log.map((e) => ({ ...e }));
    expect(sameLogView(view(log, 61), view(clone, 75))).toBe(true);
  });

  it("changes when the second rolls over", () => {
    const log = [entry(10, "a")];
    expect(sameLogView(view(log, 61), view(log, 121))).toBe(false);
  });

  it("changes on a new entry, also at the length cap", () => {
    const before = [entry(40, "b"), entry(10, "a")];
    expect(sameLogView(view(before, 61), view([entry(62, "c"), ...before], 62))).toBe(false);
    expect(sameLogView(view(before, 61), view([entry(62, "c"), entry(40, "b")], 62))).toBe(false);
  });

  it("changes when only the archive grows", () => {
    const log = [entry(10, "a")];
    expect(sameLogView(view(log, 61), view(log, 62, [entry(62, "saved")]))).toBe(false);
  });
});
