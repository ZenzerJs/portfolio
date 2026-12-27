"use client";

import { useEffect, useState } from "react";

export interface LiveStatusRegionProps {
  /** Status text to announce to assistive technologies. */
  message: string;
  /** Optional delay in milliseconds before announcing rapid updates (default: 0). */
  debounceMs?: number;
  /** Optional key that increments or changes to re-announce identical messages. */
  announcementKey?: number | string;
}

export function LiveStatusRegion({
  message,
  debounceMs = 0,
  announcementKey,
}: LiveStatusRegionProps) {
  const [initialSnapshot] = useState(() => ({ message, announcementKey }));
  const [hasChanged, setHasChanged] = useState(false);
  const [debounced, setDebounced] = useState<{ message: string; key: number }>({
    message: "",
    key: 0,
  });

  const isChanged =
    hasChanged ||
    message !== initialSnapshot.message ||
    announcementKey !== initialSnapshot.announcementKey;

  if (!hasChanged && isChanged) {
    setHasChanged(true);
  }

  const isDebounced = debounceMs > 0;

  useEffect(() => {
    if (!isDebounced || !isChanged) return;

    const timer = window.setTimeout(() => {
      setDebounced((prev) => ({
        message,
        key: prev.key + 1,
      }));
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isDebounced, isChanged, message, announcementKey, debounceMs]);

  const displayedMessage = isDebounced
    ? debounced.message
    : isChanged
      ? message
      : "";
  const renderKey = isDebounced
    ? String(debounced.key)
    : String(announcementKey ?? 0);

  return (
    <div
      className="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {displayedMessage ? (
        <span key={renderKey}>{displayedMessage}</span>
      ) : null}
    </div>
  );
}
