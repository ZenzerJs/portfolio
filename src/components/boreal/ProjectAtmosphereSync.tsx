"use client";

import { useEffect } from "react";
import { useBorealAtmosphereActions } from "@/components/boreal/BorealAtmosphereContext";
import { getProjectAuroraTint } from "@/components/boreal/types";

export function ProjectAtmosphereSync({ slug }: { slug: string }) {
  const { setAuroraTint } = useBorealAtmosphereActions();

  useEffect(() => {
    setAuroraTint(getProjectAuroraTint(slug), "page");
    return () => {
      setAuroraTint(null, "page");
    };
  }, [slug, setAuroraTint]);

  return null;
}
