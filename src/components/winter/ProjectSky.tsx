"use client";

import { useBorealAtmosphereState } from "@/components/boreal/BorealAtmosphereContext";

export function ProjectSky({ cabin = false }: { cabin?: boolean }) {
  const { motionPaused, snow, aurora, stoked } = useBorealAtmosphereState();
  return (
    <div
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
  );
}
