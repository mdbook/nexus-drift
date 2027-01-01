import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Cost } from "@/components/Cost";
import { RESOURCE_VISUALS } from "@/components/resourceVisuals";
import { savedShare } from "@/game/purchases";
import { costWords, lackingKeys } from "@/game/utils";
import type { ResourceMap } from "@/game/types";

const res = (over: Partial<ResourceMap> = {}): ResourceMap => ({
  gold: 0,
  ore: 0,
  gems: 0,
  energy: 0,
  cores: 0,
  flux: 0,
  ...over,
});

describe("Cost", () => {
  it("draws one icon per part, in that resource's colour, and no letters", () => {
    const html = renderToStaticMarkup(<Cost cost={{ ore: 812, gold: 744 }} />);
    expect(html.match(/<svg/g)).toHaveLength(2);
    expect(html).toContain(RESOURCE_VISUALS.gold.tint);
    expect(html).toContain(RESOURCE_VISUALS.ore.tint);
    expect(html.indexOf("744")).toBeLessThan(html.indexOf("812"));
    expect(html).not.toMatch(/>\s*(G|O|GM)\s*</);
  });

  it("marks only the parts that are still short", () => {
    const html = renderToStaticMarkup(<Cost cost={{ gold: 5, ore: 9 }} lacking="ore" />);
    expect(html.match(/data-short/g)).toHaveLength(1);
    expect(html.indexOf("data-short")).toBeGreaterThan(html.indexOf("5"));
  });

  it("flashes only the short parts, and only after a refused tap", () => {
    const calm = renderToStaticMarkup(<Cost cost={{ gold: 5, ore: 9 }} lacking="ore" />);
    expect(calm).not.toContain("cost-refuse");
    const refused = renderToStaticMarkup(<Cost cost={{ gold: 5, ore: 9 }} lacking="ore" refuse />);
    expect(refused.match(/cost-refuse/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<Cost cost={{ gold: 5 }} refuse />)).not.toContain("cost-refuse");
  });

  it("gives screen readers words", () => {
    expect(costWords({ gold: 744, ore: 812 })).toBe("744 gold and 812 ore");
    expect(costWords({ gold: 22 })).toBe("22 gold");
    expect(costWords({ gold: 1, ore: 2, flux: 3 })).toBe("1 gold, 2 ore and 3 flux");
    expect(renderToStaticMarkup(<Cost cost={{ gold: 744, ore: 812 }} />)).toContain(
      '<span class="sr-only">744 gold and 812 ore</span>'
    );
  });

  it("skips zero parts", () => {
    expect(costWords({ gold: 10, ore: 0 })).toBe("10 gold");
  });
});

describe("lackingKeys and savedShare", () => {
  it("lists what the player cannot pay yet", () => {
    expect(lackingKeys({ gold: 10, ore: 10 }, res({ gold: 10, ore: 3 }))).toBe("ore");
    expect(lackingKeys({ gold: 10 }, res({ gold: 10 }))).toBe("");
  });

  it("measures the part that takes longest to arrive", () => {
    // gold: 50 of 100 saved, 50 missing at 10/s = 5 s. ore: 10 of 100 saved, 90 missing at 100/s = 0.9 s.
    const share = savedShare(
      { gold: 100, ore: 100 },
      res({ gold: 50, ore: 10 }),
      res({ gold: 10, ore: 100 })
    );
    expect(share).toBeCloseTo(0.5);
  });

  it("is full when affordable and empty when nothing is coming in", () => {
    expect(savedShare({ gold: 10 }, res({ gold: 10 }), res())).toBe(1);
    expect(savedShare({ gold: 10 }, res({ gold: 2 }), res())).toBeCloseTo(0.2);
  });
});
