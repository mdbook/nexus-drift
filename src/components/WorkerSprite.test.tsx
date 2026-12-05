import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { WorkerBody } from "@/components/WorkerSprite";
import { AGENT_STYLE } from "@/game/data";
import type { WorkerKind } from "@/game/types";
import { REST_POSE, grabAt, stepAt } from "@/lib/workerMotion";

const KINDS = Object.keys(AGENT_STYLE) as WorkerKind[];

const draw = (kind: WorkerKind, over: Partial<Parameters<typeof WorkerBody>[0]> = {}) =>
  renderToStaticMarkup(
    <svg>
      <WorkerBody
        kind={kind}
        hull="#1b446e"
        outline="#9fe3ff"
        accent={AGENT_STYLE[kind]}
        pose={REST_POSE}
        t={0}
        swing={0}
        load={0}
        still={false}
        {...over}
      />
    </svg>
  );

describe("WorkerBody", () => {
  it("draws every kind in every state without a broken number in the markup", () => {
    const poses = [
      REST_POSE,
      { deg: 135, travel: 83.5, work: 1, rush: 0, spin: 4.2 },
      { deg: -90, travel: 1234.25, work: 0.5, rush: 1, spin: 99.9 },
    ];
    for (const kind of KINDS) {
      for (const pose of poses) {
        for (const t of [-0.25, 0, 7.5, 123456.75]) {
          for (const swing of [0, 11.5, 23.9]) {
            const html = draw(kind, { pose, t, swing, load: swing / 24, loadColor: "#ffd250" });
            expect(html, `${kind} t=${t}`).not.toMatch(/NaN|undefined|Infinity/);
            expect(html.length, kind).toBeGreaterThan(60);
          }
        }
      }
    }
  });

  it("holds one rest pose when motion is off, whatever the clock says", () => {
    for (const kind of KINDS) {
      const still = (t: number) => draw(kind, { still: true, t, swing: 0 });
      expect(still(3), kind).toBe(still(250.5));
    }
  });
});

describe("stepAt", () => {
  it("runs from reaching forward to trailing behind and back, planted in between", () => {
    expect(stepAt(0)).toBeCloseTo(-1, 6);
    expect(stepAt(0.6)).toBeCloseTo(1, 6);
    expect(stepAt(1)).toBeCloseTo(-1, 6);
    expect(stepAt(0.3)).toBeCloseTo(0, 6);
    expect(stepAt(2.25)).toBeCloseTo(stepAt(0.25), 6);
  });
});

describe("grabAt", () => {
  it("starts and ends folded in, and is out and shut at the top", () => {
    expect(grabAt(0)).toEqual({ out: 0, shut: 0 });
    expect(grabAt(0.5)).toEqual({ out: 1, shut: 1 });
    const end = grabAt(0.9999);
    expect(end.out).toBeCloseTo(0, 3);
    expect(end.shut).toBeCloseTo(0, 3);
  });
});
