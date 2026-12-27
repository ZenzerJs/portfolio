"use client";

import { ViewTransition } from "react";
import { useDemoVisibility } from "./useDemoVisibility";
import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

export function ProjectSky({ cabin = false }: { cabin?: boolean }) {
  const { motionPaused, snow, aurora, stoked } = useBorealAtmosphereState();
  const sky = useDemoVisibility();
  return (
    <ViewTransition name="winter-sky" default="none" share="winter-sky">
      <div
        ref={sky}
        className="project-sky"
        aria-hidden="true"
        data-paused={motionPaused}
        data-snow={snow}
        data-aurora={aurora}
      >
        <div className="still-sky" />
        {cabin && <div className="still-land" data-stoked={stoked} />}
        <div className="still-snow" />
      </div>
    </ViewTransition>
  );
}
