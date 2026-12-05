import { Coins, Diamond, Gem, Hexagon, Pickaxe, Zap } from "lucide-react";
import type { ComponentType, CSSProperties } from "react";
import { resourceDefs } from "@/game/data";
import type { ResourceKey } from "@/game/types";

type ResourceIcon = ComponentType<{ className?: string; style?: CSSProperties }>;

/** One icon and colour per resource. The resource bar and every price tag read from here, so they match. */
export const RESOURCE_VISUALS: Record<ResourceKey, { icon: ResourceIcon; tint: string; name: string }> = {
  gold: { icon: Coins, tint: tintOf("gold"), name: "gold" },
  ore: { icon: Pickaxe, tint: tintOf("ore"), name: "ore" },
  gems: { icon: Gem, tint: tintOf("gems"), name: "gems" },
  energy: { icon: Zap, tint: tintOf("energy"), name: "energy" },
  flux: { icon: Hexagon, tint: "rgba(216, 180, 255, 0.95)", name: "flux" },
  cores: { icon: Diamond, tint: "rgba(251, 191, 36, 0.95)", name: "cores" },
};

function tintOf(key: ResourceKey) {
  return resourceDefs.find((def) => def.key === key)?.tint ?? "white";
}
