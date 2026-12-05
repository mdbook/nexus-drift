import { Orbit } from "lucide-react";
import { AbilityControl } from "@/components/AbilityControl";
import { NEXUS_PULSE } from "@/game/balance";
import { cooldownSeconds } from "@/game/utils";

/**
 * 4.22 - the Nexus Pulse on the field: the fire button, which counts down while the pulse recharges,
 * and the Auto switch beside it. Both run off the same cooldown.
 */
export function PulseControl({
  cooldownTicks,
  auto,
  usable,
  onFire,
  onToggleAuto,
  className,
}: {
  cooldownTicks: number;
  auto: boolean;
  /** Ready, paid for, and something on the field to hit. */
  usable: boolean;
  onFire: () => void;
  onToggleAuto: () => void;
  className?: string;
}) {
  const seconds = cooldownSeconds(cooldownTicks);
  const cost = `${NEXUS_PULSE.useCost.cores} cores + ${NEXUS_PULSE.useCost.flux} flux`;

  return (
    <AbilityControl
      icon={Orbit}
      label="Pulse"
      cooldownTicks={cooldownTicks}
      usable={usable}
      title={
        seconds > 0
          ? `Nexus Pulse ready in ${seconds} sec`
          : usable
            ? `Hurt every enemy and push corruption back. Costs ${cost}`
            : `Nexus Pulse needs ${cost} and something to hit`
      }
      ariaLabel={seconds > 0 ? `Nexus Pulse ready in ${seconds} seconds` : "Fire Nexus Pulse"}
      auto={auto}
      autoAriaLabel="Fire the Nexus Pulse automatically"
      autoTitle={
        auto ? "Auto on: fires when the field fills up and the bank can spare it" : "Auto off: you fire it"
      }
      onUse={onFire}
      onToggleAuto={onToggleAuto}
      className={className}
    />
  );
}
