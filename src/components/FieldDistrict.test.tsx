import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { buildDistrict, renderHomeDistrict, type DistrictRenderData } from "@/components/FieldSvg";

const turretXs = [250, 500, 750];

function grownCity(chromatic: boolean, day = 0.5) {
  const activeBuildings = buildDistrict(7, turretXs);
  const district: DistrictRenderData = {
    progress: 1,
    stage: 5,
    buildProgress: 1,
    chromatic,
    districtOpacity: 1,
    activeTurretXs: turretXs,
    activeBuildings,
    sequentialCursor: activeBuildings.length,
    fullyBuiltCount: activeBuildings.length,
    activeBuildIndex: activeBuildings.length - 1,
    districtSpines: 9,
    // Only the length is read: colours come from the city's own solid table.
    activePalette: Array.from({ length: chromatic ? 20 : 12 }, () => ({ stroke: "", fill: "", accent: "" })),
  };
  return renderToStaticMarkup(<svg>{renderHomeDistrict(7, district, day, 0)}</svg>);
}

describe("home district", () => {
  it("draws solid flat buildings: no filters, gradients, glows or translucent colours", () => {
    for (const chromatic of [false, true]) {
      const markup = grownCity(chromatic);
      expect(markup).toContain("<rect");
      expect(markup).not.toContain("filter=");
      expect(markup).not.toContain("url(#");
      expect(markup).not.toContain("rgba(");
      expect(markup).not.toContain("opacity");
    }
  });

  it("leaves more windows dark by day than at night", () => {
    const darkWindows = (day: number) =>
      [...grownCity(false, day).matchAll(/<path d="([^"]*)" fill="#0c1d31"/g)].reduce(
        (sum, match) => sum + match[1].length,
        0
      );
    expect(darkWindows(1)).toBeGreaterThan(darkWindows(0));
  });
});
