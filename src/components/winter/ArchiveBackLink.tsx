"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ARCHIVE_RETURN_KEY,
  useDemoMemory,
  type ArchiveReturnState,
} from "./DemoSession";

export function ArchiveBackLink() {
  const memory = useDemoMemory();
  const saved = memory?.get(ARCHIVE_RETURN_KEY) as
    | ArchiveReturnState
    | undefined;
  const href = saved?.search ? `/projects${saved.search}` : "/projects";

  return (
    <Link
      href={href}
      transitionTypes={["nav-back"]}
      className="case-back"
      onClick={() => {
        if (memory && saved) {
          memory.set(ARCHIVE_RETURN_KEY, {
            ...saved,
            focusOnReturn: true,
          } satisfies ArchiveReturnState);
        }
      }}
    >
      <ArrowLeft size={16} aria-hidden="true" /> Project archive
    </Link>
  );
}
