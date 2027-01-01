import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Bot } from "lucide-react";
import { UpgradeTile } from "@/components/HudPrimitives";
import { upgradeDefs } from "@/game/data";

const def = upgradeDefs[0];
const draw = (over: Partial<Parameters<typeof UpgradeTile>[0]> = {}) =>
  renderToStaticMarkup(
    <UpgradeTile
      def={def}
      level={3}
      lacking=""
      progress={0}
      reason={undefined}
      autoOn={false}
      onBuy={() => {}}
      onToggleAuto={() => {}}
      icon={Bot}
      {...over}
    />
  );

describe("UpgradeTile feedback", () => {
  it("a live buy is a real button and a wait is a tappable status", () => {
    expect(draw()).toContain('aria-label="Buy');
    const wait = draw({ reason: "insufficient", wait: "2 min", lacking: "gold", progress: 40 });
    expect(wait).toContain('role="status"');
    expect(wait).not.toContain('aria-label="Buy');
  });

  it("plays no landing or refusal animation on first draw", () => {
    const html = draw({ reason: "insufficient", wait: "2 min", lacking: "gold" });
    for (const cls of ["row-shake", "cost-refuse", "tile-flash", "buy-land", "level-flash"]) {
      expect(html).not.toContain(cls);
    }
  });
});
