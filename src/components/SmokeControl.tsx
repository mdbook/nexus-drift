import { Cloud } from "lucide-react";
import { AbilityControl } from "@/components/AbilityControl";
import { cooldownSeconds } from "@/game/utils";

/**
 * 4.16 - the Smoke Bomb on the field: the throw button, which counts down while the bomb recharges,
 * and the Auto switch beside it. Both run off the same cooldown.
 */
export function SmokeControl({
  cooldownTicks,
  auto,
  inDanger,
  onThrow,
  onToggleAuto,
  className,
}: {
  cooldownTicks: number;
  auto: boolean;
  /** A worker has an enemy close enough for the button to have a target. */
  inDanger: boolean;
  onThrow: () => void;
  onToggleAuto: () => void;
  className?: string;
}) {
  const seconds = cooldownSeconds(cooldownTicks);
  const ready = seconds === 0;

  return (
    <AbilityControl
      icon={Cloud}
      label="Smoke"
      cooldownTicks={cooldownTicks}
      usable={ready && inDanger}
      title={
        !ready
          ? `Smoke Bomb ready in ${seconds} sec`
          : inDanger
            ? "Drop smoke on the worker in the most trouble"
            : "Smoke Bomb ready. No worker is in danger"
      }
      ariaLabel={ready ? "Throw Smoke Bomb" : `Smoke Bomb ready in ${seconds} seconds`}
      auto={auto}
      autoAriaLabel="Throw the Smoke Bomb automatically"
      autoTitle={auto ? "Auto on: thrown when a worker is about to be hit" : "Auto off: you throw it"}
      onUse={onThrow}
      onToggleAuto={onToggleAuto}
      className={className}
    />
  );
}
