"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
export {
  FOCUSABLE_ELEMENT_SELECTOR,
  getFocusableElements,
} from "./commandPaletteLogic";

export const OPEN_COMMAND_PALETTE_EVENT = "boreal:open-command-palette";

export function openCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

const CommandPaletteDialog = dynamic(
  () =>
    import("./CommandPaletteDialog").then((mod) => mod.CommandPaletteDialog),
  { ssr: false },
);

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const handleClose = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    const handleCustomOpen = () => {
      setOpen(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, handleCustomOpen);
    };
  }, []);

  return open ? <CommandPaletteDialog onClose={handleClose} /> : null;
}
