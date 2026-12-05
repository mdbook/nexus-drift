import { Handshake } from "lucide-react";
import { Cost } from "@/components/Cost";
import { AbilityControl } from "@/components/AbilityControl";
import { TRADE } from "@/game/balance";
import type { TradeOffer } from "@/game/subsystems/trade";
import { cooldownSeconds, fmt } from "@/game/utils";

/**
 * 4.19 - the Trade Post in the economy card: the sell button, which shows what the next shipment
 * is worth and counts down while the post recharges, and the Auto switch beside it.
 */
export function TradeControl({
  cooldownTicks,
  auto,
  offer,
  onSell,
  onToggleAuto,
  className,
}: {
  cooldownTicks: number;
  auto: boolean;
  /** What a shipment would carry right now. */
  offer: TradeOffer;
  onSell: () => void;
  onToggleAuto: () => void;
  className?: string;
}) {
  const seconds = cooldownSeconds(cooldownTicks);
  const ready = seconds === 0;
  const worthIt = offer.gold >= TRADE.minGold;
  const cargo = `${fmt(offer.sold.ore)} ore, ${fmt(offer.sold.gems)} gems and ${fmt(offer.sold.energy)} energy`;

  return (
    <AbilityControl
      icon={Handshake}
      label="Sell"
      detail={
        worthIt ? (
          <span className="inline-flex items-center gap-0.5">
            +<Cost cost={{ gold: offer.gold }} />
          </span>
        ) : undefined
      }
      cooldownTicks={cooldownTicks}
      usable={ready && worthIt}
      title={
        !ready
          ? `Next shipment in ${seconds} sec`
          : worthIt
            ? `Sell ${cargo} for ${fmt(offer.gold)} gold`
            : "Nothing spare to sell. The post keeps what your next upgrades need"
      }
      ariaLabel={ready ? "Sell surplus" : `Next shipment in ${seconds} seconds`}
      auto={auto}
      autoAriaLabel="Sell the surplus automatically"
      autoTitle={
        auto ? "Auto on: a shipment leaves whenever one is ready" : "Auto off: you send the shipments"
      }
      onUse={onSell}
      onToggleAuto={onToggleAuto}
      className={className}
    />
  );
}
