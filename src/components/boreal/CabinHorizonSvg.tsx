"use client";

import { memo, useId, type CSSProperties } from "react";

export interface CabinHorizonSvgProps {
  aurora?: "quiet" | "balanced" | "vivid";
  auroraStrength?: number;
  stoked?: boolean;
  motionPaused?: boolean;
  onStokeCabin?: () => void;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Precomputed ridge paths for dynamic aurora tint/rim overlays        */
/* (static base artwork lives in public/boreal/*.svg)                  */
/* ------------------------------------------------------------------ */

const WOOD_DARK = "#22170f";
const SMOKE_COLOR = "#cdd7e4";

const BACK_RIDGE =
  "M-60 320L40 304L130 314L220 292L310 306L410 280L492 294L580 262L652 276L736 228L796 248L858 198L904 216L962 170L1012 204L1062 186L1122 222L1180 192L1242 150L1302 198L1352 180L1404 212L1500 196";
const BACK_BODY = `${BACK_RIDGE}L1500 440L-60 440Z`;
const FRONT_RIDGE =
  "M-60 338L70 324L176 336L276 316L376 328L466 306L556 320L646 298L716 308L796 272L866 294L928 254L988 278L1038 262L1098 286L1158 264L1210 282L1280 238L1342 272L1400 256L1500 270";
const MID_RIDGE_BODY =
  "M-60 352C-16.7 351 120 346.7 200 346C280 345.3 346.7 350 420 348C493.3 346 576.7 339 640 334C703.3 329 753.3 323.3 800 318C846.7 312.7 886.7 305.7 920 302C953.3 298.3 970 297.7 1000 296C1030 294.3 1066.7 292 1100 292C1133.3 292 1166.7 296.7 1200 296C1233.3 295.3 1270 289.7 1300 288C1330 286.3 1346.7 285.3 1380 286C1413.3 286.7 1480 291 1500 292L1500 440L-60 440Z";

/* ------------------------------------------------------------------ */
/* Scoped CSS (deduped & hoisted by React 19 via href + precedence)    */
/* ------------------------------------------------------------------ */

const SCENE_CSS = `
.boreal-svg-fade{transition:opacity 700ms cubic-bezier(0.23,1,0.32,1)}
.boreal-svg-spill{opacity:var(--boreal-svg-spill,0.6)}
.boreal-svg-cabin-zone:has(.boreal-svg-stoke:hover) .boreal-svg-spill,
.boreal-svg-cabin-zone:has(.boreal-svg-stoke:focus-visible) .boreal-svg-spill{opacity:min(1,calc(var(--boreal-svg-spill,0.6) + 0.16))}
.boreal-svg-smoke-puff{transform-box:fill-box;transform-origin:50% 50%;animation:boreal-svg-smoke-drift 6.4s ease-in-out infinite alternate}
.boreal-svg-ember{transform-box:fill-box;transform-origin:50% 50%;animation:boreal-svg-ember-rise 2.8s cubic-bezier(0.22,1,0.36,1) infinite}
[data-boreal-horizon][data-motion-paused="true"] .boreal-svg-smoke-puff,
[data-boreal-horizon][data-motion-paused="true"] .boreal-svg-ember{animation-play-state:paused}
@keyframes boreal-svg-smoke-drift{0%{transform:translate(0,0) scale(1);opacity:.9}100%{transform:translate(-7px,-9px) scale(1.14);opacity:.5}}
@keyframes boreal-svg-ember-rise{0%{transform:translate(0,0);opacity:1}100%{transform:translate(-6px,-24px);opacity:.12}}
@media (prefers-reduced-motion: reduce){
.boreal-svg-smoke-puff,.boreal-svg-ember{animation:none}
.boreal-svg-fade{transition:none}
}
`;

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const SVG_PROPS = {
  viewBox: "0 0 1440 420",
  preserveAspectRatio: "xMaxYMax slice",
  className: "absolute inset-0 h-full w-full overflow-visible",
  "aria-hidden": true,
  focusable: "false",
} as const;

const LAYER_CLASS = "pointer-events-none absolute inset-0";
const PARALLAX_TARGET_CLASS = "absolute inset-0 h-full w-full";
const STATIC_LAYER_IMG_CLASS =
  "absolute inset-0 h-full w-full object-cover object-right-bottom select-none";

/** Maps a viewBox-unit length to CSS px under xMaxYMax slice scaling. */
const vb = (n: number) => `calc(${n} * max(100cqw / 1440, 100cqh / 420))`;

/* ------------------------------------------------------------------ */
/* Dynamic overlays (only aurora-reactive & cabin-interactive parts)   */
/* ------------------------------------------------------------------ */

const FarMountainsAuroraOverlay = memo(function FarMountainsAuroraOverlay({
  k,
  uid,
}: {
  k: number;
  uid: string;
}) {
  const id = (n: string) => `boreal-svg-${uid}-far-${n}`;
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id={id("wash")} x1="0" y1="150" x2="0" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2dd4bf" stopOpacity={0.22 * k} />
          <stop offset="1" stopColor="#2dd4bf" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("rim")} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#34d399" stopOpacity={0.12 * k} />
          <stop offset="0.55" stopColor="#2dd4bf" stopOpacity={0.6 * k} />
          <stop offset="1" stopColor="#2dd4bf" stopOpacity={0.9 * k} />
        </linearGradient>
      </defs>

      <path d={BACK_BODY} fill={`url(#${id("wash")})`} className="boreal-svg-fade" />
      <path
        d={BACK_RIDGE}
        fill="none"
        stroke={`url(#${id("rim")})`}
        strokeWidth={1.3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d={FRONT_RIDGE}
        fill="none"
        stroke="#34d399"
        strokeOpacity={0.35 * k}
        strokeWidth={0.9}
        strokeLinejoin="round"
      />
    </svg>
  );
});

const MidForestAuroraOverlay = memo(function MidForestAuroraOverlay({
  k,
  uid,
}: {
  k: number;
  uid: string;
}) {
  const tintId = `boreal-svg-${uid}-mid-tint`;
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id={tintId} x1="0" y1="284" x2="0" y2="326" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2dd4bf" stopOpacity={0.16 * k} />
          <stop offset="1" stopColor="#2dd4bf" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={MID_RIDGE_BODY} fill={`url(#${tintId})`} className="boreal-svg-fade" />
    </svg>
  );
});

const CabinInteractiveOverlay = memo(function CabinInteractiveOverlay({
  uid,
  spill,
  glassBoost,
  smokeOpacity,
  stoked,
}: {
  uid: string;
  spill: number;
  glassBoost: number;
  smokeOpacity: number;
  stoked: boolean;
}) {
  const id = (n: string) => `boreal-svg-${uid}-cabin-${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id={id("glass")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset="0.5" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={id("glass-hot")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbeb" />
          <stop offset="1" stopColor="#fde68a" />
        </linearGradient>
        <radialGradient id={id("spill")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fcd34d" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#f59e0b" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("halo")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.42" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("smoke")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={SMOKE_COLOR} stopOpacity="0.5" />
          <stop offset="0.6" stopColor={SMOKE_COLOR} stopOpacity="0.2" />
          <stop offset="1" stopColor={SMOKE_COLOR} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Hearth light spilling onto snow + window halos */}
      <g
        data-cabin-part="hearth-spill"
        className="boreal-svg-spill boreal-svg-fade"
        style={{ "--boreal-svg-spill": spill } as CSSProperties}
      >
        <ellipse cx="1066" cy="327" rx="36" ry="9" fill={url("spill")} />
        <ellipse cx="1122" cy="326" rx="36" ry="9" fill={url("spill")} />
        <ellipse cx="1094" cy="330" rx="30" ry="11" fill={url("spill")} />
        <ellipse cx="1170" cy="312" rx="22" ry="6" fill={url("spill")} />
        <circle cx="1066" cy="292" r="22" fill={url("halo")} />
        <circle cx="1122" cy="292" r="22" fill={url("halo")} />
        <circle cx="1094" cy="239" r="20" fill={url("halo")} />
        <circle cx="1155" cy="282" r="16" fill={url("halo")} />
        <circle cx="1105" cy="286" r="12" fill={url("halo")} />
      </g>

      {/* Warm multi-pane windows */}
      <g data-cabin-part="windows">
        <g fill={url("glass")}>
          <rect x="1086" y="228" width="16" height="22" />
          <rect x="1058" y="284" width="16" height="16" />
          <rect x="1114" y="284" width="16" height="16" />
          <rect x="1089" y="287" width="10" height="7" />
          <path d="M1148 276.4L1162 272.2V288.2L1148 292.4Z" opacity={0.85} />
          <rect x="1103" y="283.8" width="4" height="6" rx="1" />
        </g>
        <g fill={url("glass-hot")} className="boreal-svg-fade" opacity={glassBoost}>
          <rect x="1086" y="228" width="16" height="22" />
          <rect x="1058" y="284" width="16" height="16" />
          <rect x="1114" y="284" width="16" height="16" />
          <rect x="1089" y="287" width="10" height="7" />
          <path d="M1148 276.4L1162 272.2V288.2L1148 292.4Z" />
        </g>
        <path
          d="M1094 228V250M1086 239H1102M1066 284V300M1058 292H1074M1122 284V300M1114 292H1130M1094 287V294M1155 274.3V290.3M1148 284.4L1162 280.2"
          stroke={WOOD_DARK}
          strokeWidth={1.1}
        />
      </g>

      {/* Chimney smoke */}
      <g data-cabin-part="smoke" className="boreal-svg-fade" opacity={smokeOpacity}>
        <g className="boreal-svg-smoke-puff" style={{ animationDelay: "0s" }}>
          <ellipse cx="1134" cy="163" rx="7" ry="6" fill={url("smoke")} />
          <ellipse cx="1131" cy="153" rx="9" ry="7" fill={url("smoke")} />
        </g>
        <g className="boreal-svg-smoke-puff" style={{ animationDelay: "-1.6s", animationDuration: "7.2s" }}>
          <ellipse cx="1135" cy="138" rx="12" ry="9" fill={url("smoke")} />
          <ellipse cx="1127" cy="131" rx="9" ry="7" fill={url("smoke")} />
        </g>
        <g className="boreal-svg-smoke-puff" style={{ animationDelay: "-3.2s", animationDuration: "8s" }}>
          <ellipse cx="1129" cy="116" rx="16" ry="11" fill={url("smoke")} />
          <ellipse cx="1142" cy="112" rx="11" ry="8" fill={url("smoke")} />
        </g>
        <g className="boreal-svg-smoke-puff" style={{ animationDelay: "-4.8s", animationDuration: "9s" }}>
          <ellipse cx="1137" cy="92" rx="21" ry="13" fill={url("smoke")} />
          <ellipse cx="1120" cy="86" rx="13" ry="9" fill={url("smoke")} />
        </g>
      </g>

      {stoked ? (
        <g data-cabin-part="embers" fill="#fcd34d">
          <circle className="boreal-svg-ember" cx="1133" cy="168" r="0.9" />
          <circle className="boreal-svg-ember" cx="1137" cy="166" r="0.7" style={{ animationDelay: "-0.9s" }} />
          <circle className="boreal-svg-ember" cx="1130" cy="165" r="0.8" style={{ animationDelay: "-1.8s" }} />
        </g>
      ) : null}
    </svg>
  );
});

/* ------------------------------------------------------------------ */
/* Static SVG layer image helper                                       */
/* ------------------------------------------------------------------ */

const StaticSvgLayerImage = memo(function StaticSvgLayerImage({
  src,
}: {
  src: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={1440}
      height={420}
      decoding="async"
      draggable={false}
      className={STATIC_LAYER_IMG_CLASS}
    />
  );
});

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function CabinHorizonSvg({
  aurora = "balanced",
  auroraStrength = 60,
  stoked = false,
  motionPaused = false,
  onStokeCabin,
  className = "",
}: CabinHorizonSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const k = 0.42 + (auroraStrength / 100) * 1.08;
  const spill = stoked ? 1 : 0.58;
  const glassBoost = stoked ? 0.9 : 0.12;
  const smokeOpacity = stoked ? 1 : 0.75;

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className}`}
      data-boreal-horizon=""
      data-aurora={aurora}
      data-stoked={stoked ? "true" : "false"}
      data-motion-paused={motionPaused ? "true" : "false"}
    >
      <style href="boreal-svg-cabin-horizon" precedence="default">
        {SCENE_CSS}
      </style>

      <div data-parallax-layer="far-mountains" className={LAYER_CLASS}>
        <div data-parallax-target="" className={PARALLAX_TARGET_CLASS}>
          <StaticSvgLayerImage src="/boreal/far-mountains.svg" />
          <FarMountainsAuroraOverlay k={k} uid={uid} />
        </div>
      </div>

      <div data-parallax-layer="mid-forest" className={LAYER_CLASS}>
        <div data-parallax-target="" className={PARALLAX_TARGET_CLASS}>
          <StaticSvgLayerImage src="/boreal/mid-forest-trees.svg" />
          <MidForestAuroraOverlay k={k} uid={uid} />
        </div>
      </div>

      <div
        data-parallax-layer="cabin-clearing"
        className={`${LAYER_CLASS} boreal-svg-cabin-zone`}
        style={{ containerType: "size" }}
      >
        <StaticSvgLayerImage src="/boreal/cabin-clearing.svg" />
        <CabinInteractiveOverlay
          uid={uid}
          spill={spill}
          glassBoost={glassBoost}
          smokeOpacity={smokeOpacity}
          stoked={stoked}
        />
        {onStokeCabin ? (
          <button
            type="button"
            onClick={onStokeCabin}
            className="boreal-svg-stoke group pointer-events-auto absolute flex min-h-11 min-w-11 cursor-pointer items-start justify-center rounded-xl border-0 bg-transparent p-0 outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#fcd34d]"
            style={{
              right: vb(248),
              bottom: vb(94),
              width: vb(184),
              height: vb(154),
            }}
          >
            <span className="pointer-events-none -translate-y-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[#080b12]/80 px-2.5 py-1 text-[11px] font-medium tracking-wide text-[#eef2ff] opacity-0 shadow-md backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  stoked
                    ? "bg-violet shadow-[0_0_6px_rgba(167,139,250,0.85)]"
                    : "bg-[#fbbf24] shadow-[0_0_6px_rgba(251,191,36,0.85)]"
                }`}
              />
              <span>{stoked ? "Rest hearth" : "Stoke hearth"}</span>
              <span className="sr-only">{" — cabin fireplace"}</span>
            </span>
          </button>
        ) : null}
      </div>

      <div data-parallax-layer="foreground-left" className={LAYER_CLASS}>
        <div data-parallax-target="" className={PARALLAX_TARGET_CLASS}>
          <StaticSvgLayerImage src="/boreal/foreground-left.svg" />
        </div>
      </div>

      <div data-parallax-layer="foreground-right" className={LAYER_CLASS}>
        <div data-parallax-target="" className={PARALLAX_TARGET_CLASS}>
          <StaticSvgLayerImage src="/boreal/foreground-right.svg" />
        </div>
      </div>
    </div>
  );
}
