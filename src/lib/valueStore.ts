import { useEffect, useState } from "react";

/**
 * A value kept outside React state. Only the components that subscribe redraw
 * when it changes, which is what a value that changes every display frame needs.
 */
export type ValueStore<T> = {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createValueStore<T>(initial: T): ValueStore<T> {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (value) => {
      if (Object.is(value, current)) return;
      current = value;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Plain state, not useSyncExternalStore: that one renders its update on its own,
 * ahead of any setState from the same frame, so a reader that also takes props
 * from that setState would draw twice.
 */
export function useValueStore<T>(store: ValueStore<T>): T {
  const [value, setValue] = useState(store.get);
  useEffect(() => {
    const sync = () => setValue(store.get);
    sync(); // a change can land between the first render and this subscribe
    return store.subscribe(sync);
  }, [store]);
  return value;
}
