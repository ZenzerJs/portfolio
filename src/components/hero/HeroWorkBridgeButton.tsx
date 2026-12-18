"use client";

import { ArrowDown } from "lucide-react";
import { scrollToTarget } from "@/components/boreal/SmoothScrollProvider";

export function HeroWorkBridgeButton() {
  const handleJumpToWork = () => {
    scrollToTarget("#work", { offset: -16 });
    window.history.replaceState(null, "", "#work");
  };

  return (
    <button
      type="button"
      onClick={handleJumpToWork}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-mono text-[13px] text-soft transition-colors hover:text-accent"
    >
      <ArrowDown size={14} aria-hidden="true" className="text-accent" />
      <span>Cabin clearing → Shipped work</span>
    </button>
  );
}
