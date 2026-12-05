import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ENERGY_BEAT,
  NODE_PIECES,
  NodeBody,
  NodeFx,
  chipSwing,
  coreTurn,
  nodePieces,
} from "@/components/NodeSprite";
import type { VisibleResourceKey } from "@/game/types";

const KINDS: VisibleResourceKey[] = ["ore", "gold", "gems", "energy"];
const svg = (node: React.ReactNode) => renderToStaticMarkup(<svg>{node}</svg>);
const body = (kind: VisibleResourceKey, pieces: number, seed = 7, blighted = false) =>
  svg(<NodeBody kind={kind} size={30} seed={seed} pieces={pieces} blighted={blighted} />);
const fx = (kind: VisibleResourceKey, t: number, still = false, pieces = NODE_PIECES[kind]) =>
  svg(<NodeFx kind={kind} size={30} seed={7} pieces={pieces} blighted={false} t={t} still={still} />);

describe("nodePieces", () => {
  it("is full for a fresh node, never empty, and only goes down as the node is mined", () => {
    for (const kind of KINDS) {
      expect(nodePieces(kind, 1)).toBe(NODE_PIECES[kind]);
      expect(nodePieces(kind, 0)).toBeGreaterThanOrEqual(1);
      let last = NODE_PIECES[kind];
      for (let left = 1; left >= 0; left -= 0.01) {
        const now = nodePieces(kind, left);
        expect(now).toBeLessThanOrEqual(last);
        last = now;
      }
    }
  });
});

describe("NodeBody", () => {
  it("draws every kind and size with flat shapes and no broken number", () => {
    for (const kind of KINDS)
      for (const size of [18, 30, 48])
        for (let pieces = 1; pieces <= NODE_PIECES[kind]; pieces++) {
          const html = svg(<NodeBody kind={kind} size={size} seed={size} pieces={pieces} blighted={false} />);
          expect(html).not.toMatch(/NaN|undefined|Infinity|filter=|url\(#|Gradient/);
          expect(html.length).toBeGreaterThan(200);
        }
  });

  it("keeps a node's shape, gives another node another one, and loses shapes as it is mined", () => {
    for (const kind of KINDS) {
      expect(body(kind, 3)).toBe(body(kind, 3));
      expect(body(kind, 3, 8)).not.toBe(body(kind, 3));
      expect(body(kind, 1).length).toBeLessThan(body(kind, NODE_PIECES[kind]).length);
      expect(body(kind, 3, 7, true)).not.toBe(body(kind, 3));
    }
  });
});

describe("NodeFx", () => {
  it("draws through whole beats without a broken number", () => {
    for (const kind of KINDS)
      for (let t = -3; t < ENERGY_BEAT * 4; t += 0.75)
        expect(fx(kind, t), `${kind}/${t}`).not.toMatch(/NaN|undefined|Infinity|filter=|url\(#/);
  });

  it("holds still when asked: no glint, and an energy core that ignores the clock", () => {
    expect(fx("ore", 5)).toBe("<svg></svg>");
    for (let t = 0; t < 400; t += 3) expect(fx("gold", t, true)).toBe("<svg></svg>");
    expect(fx("energy", 3, true)).toBe(fx("energy", 250.5, true));
    expect(fx("energy", 3, true)).toContain("<polygon");
  });

  it("only runs charge down the cracks that are still live", () => {
    const runs = (pieces: number) =>
      (fx("energy", 45, false, pieces).match(/stroke-dasharray/g) ?? []).length;
    expect(runs(5)).toBeGreaterThan(runs(1));
    expect(runs(1)).toBe(1);
  });
});

describe("energy beat curves", () => {
  it("turn one face per beat and start and end at rest, with no jump at the release", () => {
    expect(coreTurn(0)).toBeCloseTo(0, 6);
    expect(coreTurn(ENERGY_BEAT)).toBeCloseTo(1, 3);
    expect(chipSwing(0)).toBeCloseTo(0, 6);
    expect(Math.abs(chipSwing(ENERGY_BEAT))).toBeLessThan(0.01);
    for (const curve of [coreTurn, chipSwing])
      for (let at = 0.25; at < ENERGY_BEAT; at += 0.25)
        expect(Math.abs(curve(at) - curve(at - 0.25))).toBeLessThan(0.12);
  });

  it("winds back before it snaps forward and overshoots", () => {
    expect(coreTurn(9)).toBeLessThan(0);
    let peak = 0;
    for (let at = 10; at < 30; at += 0.25) peak = Math.max(peak, coreTurn(at));
    expect(peak).toBeGreaterThan(1);
  });
});
