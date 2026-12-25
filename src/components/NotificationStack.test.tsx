import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NotificationStack } from "@/components/NotificationStack";
import type { SaveNoticeReason } from "@/game/persistence";

const TITLES: Record<SaveNoticeReason, string> = {
  "changed-elsewhere": "This tab stopped saving",
  "newer-save": "This run is not being saved",
  "broken-save": "Save broken, new game started",
  "backup-failed": "This run is not being saved",
};

describe("NotificationStack save notices", () => {
  it("tells the player about every save problem", () => {
    for (const reason of Object.keys(TITLES) as SaveNoticeReason[]) {
      const html = renderToStaticMarkup(
        <NotificationStack
          notifications={[{ kind: "save-notice", id: `save:${reason}`, reason }]}
          onDismiss={() => {}}
          onAction={() => {}}
        />
      );
      expect(html).toContain(TITLES[reason]);
      expect(html).toContain("Dismiss notification");
    }
  });
});
