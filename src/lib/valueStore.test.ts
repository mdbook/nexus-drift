import { describe, expect, it, vi } from "vitest";
import { createValueStore } from "@/lib/valueStore";

describe("createValueStore", () => {
  it("notifies subscribers on a new value and reads it back", () => {
    const store = createValueStore(1);
    const listener = vi.fn();
    store.subscribe(listener);
    store.set(2);
    expect(store.get()).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("stays quiet when the value is the same", () => {
    const value = { tick: 1 };
    const store = createValueStore(value);
    const listener = vi.fn();
    store.subscribe(listener);
    store.set(value);
    expect(listener).not.toHaveBeenCalled();
  });

  it("stops notifying after unsubscribe", () => {
    const store = createValueStore(1);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.set(2);
    expect(listener).not.toHaveBeenCalled();
  });
});
