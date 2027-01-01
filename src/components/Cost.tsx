import { Fragment } from "react";
import { RESOURCE_VISUALS } from "@/components/resourceVisuals";
import type { ResourceKey } from "@/game/types";
import { costParts, costWords, fmt } from "@/game/utils";
import { cn } from "@/lib/cn";

/**
 * A price as icons: each part is the resource's own icon and colour (the same ones the resource bar uses)
 * followed by the amount. Parts the player cannot pay yet are dimmed; screen readers get the words.
 */
export function Cost({
  cost,
  lacking = "",
  refuse = false,
  className,
}: {
  cost: Partial<Record<ResourceKey, number>>;
  /** Comma list of the resources still short ("gold,ore"); leave empty to show every part bright. */
  lacking?: string;
  /** A tap was just refused: the short parts flash red once. */
  refuse?: boolean;
  className?: string;
}) {
  const short = lacking.split(",");
  return (
    <span className={cn("inline-flex flex-wrap items-center justify-end gap-x-1.5 tabular-nums", className)}>
      <span className="sr-only">{costWords(cost)}</span>
      {costParts(cost).map(([key, value], index) => {
        const { icon: Icon, tint } = RESOURCE_VISUALS[key];
        const dim = short.includes(key);
        return (
          <Fragment key={key}>
            {index > 0 && (
              <span aria-hidden className="text-white/25">
                +
              </span>
            )}
            <span
              aria-hidden
              data-short={dim ? "" : undefined}
              className={cn(
                "inline-flex items-center gap-1",
                dim ? "text-white/50" : "text-white",
                dim && refuse && "cost-refuse"
              )}
            >
              <Icon className={cn("h-3.5 w-3.5 shrink-0", dim && "opacity-60")} style={{ color: tint }} />
              {fmt(value)}
            </span>
          </Fragment>
        );
      })}
    </span>
  );
}
