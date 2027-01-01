import { describe, expect, it } from "vitest";
import { onTabs } from "@/lib/mobileTabs";

describe("onTabs", () => {
  it("hides a panel on phones unless the open tab is one of its tabs", () => {
    expect(onTabs("upgrades", "upgrades")).toBe("");
    expect(onTabs("log", "colony", "log")).toBe("");
    expect(onTabs("field", "upgrades", "colony", "log")).toBe("phone:hidden");
  });
});
