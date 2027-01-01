import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BACKUP_KEY_PREFIX, loadSavedAt, loadSavedState, SAVE_KEY, saveGameState } from "@/game/persistence";
import { createInitialGameState, migrateGameState, SCHEMA_VERSION } from "@/game/factories";
import { advanceGame } from "@/game/advanceGame";

type RawSave = Parameters<typeof migrateGameState>[0];

/** A JSON round-trip of a fresh state, standing in for a serialized save on disk. */
function serializedSave(seed: number): Record<string, unknown> {
  return JSON.parse(JSON.stringify(createInitialGameState(seed))) as Record<string, unknown>;
}

// Vitest runs in the node environment, so localStorage is not present by
// default. The persistence layer is the only entry point that touches the
// browser-side store, so the test file installs a minimal in-memory shim.
function installLocalStorageShim() {
  const store = new Map<string, string>();
  const shim = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  (globalThis as unknown as { localStorage: typeof shim }).localStorage = shim;
  return shim;
}

describe("persistence load/save round-trip", () => {
  beforeEach(() => {
    installLocalStorageShim();
  });

  afterEach(() => {
    delete (globalThis as unknown as { localStorage?: unknown }).localStorage;
  });

  it("loadSavedState returns a fresh initial state when nothing is stored", () => {
    const loaded = loadSavedState();
    expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.resources.gold).toBe(createInitialGameState().resources.gold);
  });

  it("saved state round-trips through save → load with key fields preserved", () => {
    // Run a few ticks so the saved state isn't structurally identical to a
    // fresh init — exercises log entries, tick advancement, and agent state.
    let state = createInitialGameState(42);
    for (let i = 0; i < 25; i++) state = advanceGame(state);
    state.resources.gold = 1234;
    state.level = 4;

    saveGameState(state);
    const loaded = loadSavedState();

    expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
    expect(loaded.resources.gold).toBe(1234);
    expect(loaded.level).toBe(4);
    expect(loaded.timers.tick).toBe(state.timers.tick);
    expect(loaded.agents).toHaveLength(state.agents.length);
    expect(Array.isArray(loaded.log)).toBe(true);
    expect(Array.isArray(loaded.archiveLog)).toBe(true);
    expect(loaded.rng.getState()).toBe(state.rng.getState());
  });

  it("malformed JSON in localStorage falls back to a fresh initial state", () => {
    localStorage.setItem(SAVE_KEY, "{not valid json");
    const loaded = loadSavedState();
    expect(loaded.schemaVersion).toBe(SCHEMA_VERSION);
    // Fresh state — the corrupt payload was discarded, not coerced.
    expect(loaded.resources).toEqual(createInitialGameState().resources);
  });

  it("payload missing required shape (no resources/upgrades) returns a fresh initial state", () => {
    // The persistence guard rejects partial saves before they hit the migrator,
    // so an obviously-broken save can't be silently merged into a real state.
    localStorage.setItem(SAVE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION }));
    const loaded = loadSavedState();
    expect(loaded.resources).toEqual(createInitialGameState().resources);
  });

  it("saved-at stamp: null with no save, round-trips the time passed to saveGameState", () => {
    expect(loadSavedAt()).toBeNull();
    saveGameState(createInitialGameState(7), 1_700_000_000_000);
    expect(loadSavedAt()).toBe(1_700_000_000_000);
  });

  it("clearSavedState wipes the save and drops later saves (no restore on reload)", async () => {
    // Fresh module instance: the suppression flag is page-lifetime state, keep it out of other tests.
    vi.resetModules();
    const fresh = await import("@/game/persistence");
    fresh.saveGameState(createInitialGameState(7));
    expect(localStorage.getItem(SAVE_KEY)).not.toBeNull();

    fresh.clearSavedState();
    fresh.saveGameState(createInitialGameState(7));
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(fresh.loadSavedAt()).toBeNull();
  });
});

describe("saves are never lost", () => {
  let storage: ReturnType<typeof installLocalStorageShim>;

  beforeEach(() => {
    storage = installLocalStorageShim();
  });

  afterEach(() => {
    delete (globalThis as unknown as { localStorage?: unknown }).localStorage;
  });

  /** A browser tab: its own copy of the module, sharing localStorage, that has just loaded the save. */
  async function openTab() {
    vi.resetModules();
    const tab = await import("@/game/persistence");
    const game = tab.loadSavedState();
    return {
      ...tab,
      game,
      save: (gold: number) => {
        game.resources.gold = gold;
        tab.saveGameState(game);
      },
      notice: () => tab.saveNoticeStore.get()?.reason ?? null,
    };
  }

  function storedGold() {
    const save = JSON.parse(storage.getItem(SAVE_KEY)!) as { resources: { gold: number } };
    return save.resources.gold;
  }

  function backups() {
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)!);
    return keys.filter((key) => key.startsWith(BACKUP_KEY_PREFIX)).map((key) => storage.getItem(key));
  }

  it.each(["old tab first", "new tab first"])("two tabs close, %s: the newer run stays", async (order) => {
    const oldTab = await openTab();
    oldTab.save(100);
    const newTab = await openTab();
    newTab.save(500);

    const closeOld = () => oldTab.save(101);
    const closeNew = () => newTab.save(900);
    if (order === "old tab first") {
      closeOld();
      closeNew();
    } else {
      closeNew();
      closeOld();
    }

    expect(storedGold()).toBe(900);
    expect(oldTab.notice()).toBe("changed-elsewhere");
    expect(newTab.notice()).toBeNull();
  });

  it("New Game is not undone by a second open tab", async () => {
    const first = await openTab();
    first.save(700);
    const second = await openTab();

    first.clearSavedState();
    second.save(701);
    expect(storage.getItem(SAVE_KEY)).toBeNull();
    expect(second.notice()).toBe("changed-elsewhere");

    // The first tab reloads into the new run, which saves as usual.
    const reloaded = await openTab();
    reloaded.save(5);
    second.save(702);
    expect(storedGold()).toBe(5);
    expect(reloaded.notice()).toBeNull();
  });

  it.each([
    ["malformed JSON", "{not valid json"],
    ["missing resources", JSON.stringify({ schemaVersion: SCHEMA_VERSION })],
    ["an entry the migration chokes on", JSON.stringify({ resources: {}, upgrades: {}, nodes: [null] })],
  ])("a broken save (%s) is backed up before the new game saves", async (_name, broken) => {
    storage.setItem(SAVE_KEY, broken);
    storage.setItem(`${SAVE_KEY}:savedAt`, "1700000000000");

    const tab = await openTab();
    expect(backups()).toEqual([broken]);
    expect(tab.notice()).toBe("broken-save");
    expect(tab.loadSavedAt()).toBeNull(); // no away income from the lost run

    tab.save(3);
    expect(storedGold()).toBe(3);
    expect(backups()).toEqual([broken]);
  });

  it("a broken save that cannot be backed up is left in place", async () => {
    storage.setItem(SAVE_KEY, "{not valid json");
    storage.setItem = () => {
      throw new Error("quota");
    };

    const tab = await openTab();
    expect(tab.notice()).toBe("backup-failed");
    tab.save(3);
    expect(storage.getItem(SAVE_KEY)).toBe("{not valid json");
  });

  it("a save from a newer version is never overwritten or wiped", async () => {
    const newer = JSON.stringify({ ...serializedSave(7), schemaVersion: SCHEMA_VERSION + 1 });
    storage.setItem(SAVE_KEY, newer);
    storage.setItem(`${SAVE_KEY}:savedAt`, "1700000000000");

    const tab = await openTab();
    expect(tab.notice()).toBe("newer-save");
    expect(tab.loadSavedAt()).toBeNull();
    tab.save(3);
    tab.clearSavedState();
    expect(storage.getItem(SAVE_KEY)).toBe(newer);
  });
});

describe("v13 autobuy-flag migration", () => {
  it("a pre-13 (3.x) save comes up with master=all, empty flags, and schema 13", () => {
    const raw = serializedSave(7);
    // A real 3.x save predates these fields entirely.
    delete raw.upgradeAutoMaster;
    delete raw.upgradeAutoFlags;
    raw.schemaVersion = 12;

    const migrated = migrateGameState(raw as RawSave);

    expect(migrated.schemaVersion).toBe(13);
    expect(migrated.upgradeAutoMaster).toBe("all"); // returning players keep autobuy-everything
    expect(migrated.upgradeAutoFlags).toEqual({});
  });

  it("a fresh 4.0 state defaults to manual play (master=none, empty flags)", () => {
    const fresh = createInitialGameState();
    expect(fresh.upgradeAutoMaster).toBe("none");
    expect(fresh.upgradeAutoFlags).toEqual({});
  });

  it("a v13 save preserves an explicit master/flags choice through migration", () => {
    const raw = serializedSave(9);
    raw.upgradeAutoMaster = "custom";
    raw.upgradeAutoFlags = { miner: true, reactor: false };

    const migrated = migrateGameState(raw as RawSave);

    expect(migrated.upgradeAutoMaster).toBe("custom");
    expect(migrated.upgradeAutoFlags).toEqual({ miner: true, reactor: false });
  });
});

describe("4.0 onboarding flag (state.meta)", () => {
  beforeEach(() => {
    installLocalStorageShim();
  });

  afterEach(() => {
    delete (globalThis as unknown as { localStorage?: unknown }).localStorage;
  });

  it("a fresh 4.0 state has not seen onboarding", () => {
    expect(createInitialGameState().meta.v4OnboardingSeen).toBe(false);
  });

  it("a pre-4.0 save (no meta) migrates with onboarding already seen", () => {
    const raw = serializedSave(11);
    delete (raw as { meta?: unknown }).meta;
    raw.schemaVersion = 12;

    const migrated = migrateGameState(raw as RawSave);
    // Returning players skip the overlay — identity preservation.
    expect(migrated.meta.v4OnboardingSeen).toBe(true);
  });

  it("a 4.0 save preserves its stored onboarding flag across migration and save/load", () => {
    const raw = serializedSave(13);
    raw.meta = { v4OnboardingSeen: true };
    expect(migrateGameState(raw as RawSave).meta.v4OnboardingSeen).toBe(true);

    // Round-trip a not-yet-seen fresh save through disk — the flag survives.
    loadSavedState(); // as the app does on start: a tab only writes over a save it has seen
    const fresh = createInitialGameState(14);
    fresh.meta.v4OnboardingSeen = false;
    saveGameState(fresh);
    expect(loadSavedState().meta.v4OnboardingSeen).toBe(false);

    fresh.meta.v4OnboardingSeen = true;
    saveGameState(fresh);
    expect(loadSavedState().meta.v4OnboardingSeen).toBe(true);
  });
});
