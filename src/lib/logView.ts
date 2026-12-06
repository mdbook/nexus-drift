import { TICK_MS } from "@/game/constants";
import type { LogEntry } from "@/game/types";

type LogView = { log: LogEntry[]; archiveLog: LogEntry[]; currentTick: number };

function sameEntries(a: LogEntry[], b: LogEntry[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every(
    (entry, i) =>
      entry.tick === b[i].tick && entry.category === b[i].category && entry.message === b[i].message
  );
}

/**
 * True when two activity-log renders would look the same. The sim clones the
 * log every tick and entry ages show whole seconds, so the log only needs a
 * redraw on a new entry or a new second, not on every UI refresh.
 */
export function sameLogView(prev: LogView, next: LogView): boolean {
  const second = (tick: number) => Math.floor((tick * TICK_MS) / 1000);
  return (
    second(prev.currentTick) === second(next.currentTick) &&
    sameEntries(prev.log, next.log) &&
    sameEntries(prev.archiveLog, next.archiveLog)
  );
}
