import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { projects, type Project } from "@/content/projects";
import { demos } from "@/components/winter/demos";
import { projectTheme } from "@/components/winter/projectTheme";

export const OG_SIZE = { width: 1200, height: 630 } as const;

interface VistaPalette {
  top: string;
  mid: string;
  hill: string;
  horizon: string;
  tone: string;
  text: string;
  pillBg: string;
  pillBorder: string;
}

const PALETTES: Record<string, VistaPalette> = {
  "vista-resumeforge": {
    top: "#20162b",
    mid: "#522532",
    hill: "#6d3346",
    horizon: "#ff9555",
    tone: "#ffce91",
    text: "#f5dbdc",
    pillBg: "rgba(255, 206, 145, 0.14)",
    pillBorder: "rgba(255, 206, 145, 0.42)",
  },
  "vista-ai-lab": {
    top: "#170f2e",
    mid: "#35245f",
    hill: "#523c86",
    horizon: "#b373ee",
    tone: "#e6bcff",
    text: "#e5def8",
    pillBg: "rgba(230, 188, 255, 0.14)",
    pillBorder: "rgba(230, 188, 255, 0.42)",
  },
  "vista-ripple": {
    top: "#0a2140",
    mid: "#063858",
    hill: "#195879",
    horizon: "#31afcb",
    tone: "#85edff",
    text: "#d0edf8",
    pillBg: "rgba(133, 237, 255, 0.14)",
    pillBorder: "rgba(133, 237, 255, 0.42)",
  },
  "vista-open-math-lab": {
    top: "#062630",
    mid: "#0b4143",
    hill: "#146464",
    horizon: "#4acce0",
    tone: "#98ffdb",
    text: "#cef2eb",
    pillBg: "rgba(152, 255, 219, 0.14)",
    pillBorder: "rgba(152, 255, 219, 0.42)",
  },
  "vista-side": {
    top: "#0c1428",
    mid: "#291837",
    hill: "#563653",
    horizon: "#ed9561",
    tone: "#ffc68a",
    text: "#e9dff3",
    pillBg: "rgba(255, 198, 138, 0.14)",
    pillBorder: "rgba(255, 198, 138, 0.42)",
  },
};

const STARS = [
  [124, 62, 2.2],
  [268, 94, 1.5],
  [412, 48, 2],
  [586, 82, 1.4],
  [734, 54, 2.4],
  [860, 108, 1.7],
  [978, 66, 2.1],
  [1092, 118, 1.5],
  [184, 178, 1.4],
  [652, 148, 1.8],
  [918, 186, 1.5],
  [1048, 210, 2],
] as const;

let cachedShareDataUri: string | null = null;
let cachedStacktrisDataUri: string | null = null;

async function getShareArtDataUri(): Promise<string> {
  if (!cachedShareDataUri) {
    const file = await readFile(join(process.cwd(), "public/winter/share.jpg"));
    cachedShareDataUri = `data:image/jpeg;base64,${file.toString("base64")}`;
  }
  return cachedShareDataUri;
}

async function getStacktrisBoardDataUri(): Promise<string> {
  if (!cachedStacktrisDataUri) {
    const file = await readFile(
      join(process.cwd(), "public/projects/interfaces/stacktris.png"),
    );
    cachedStacktrisDataUri = `data:image/png;base64,${file.toString("base64")}`;
  }
  return cachedStacktrisDataUri;
}

export async function renderArchiveOgImage(): Promise<ImageResponse> {
  const backdrop = await getShareArtDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          width: "100%",
          height: "100%",
          backgroundImage: `url(${backdrop})`,
          backgroundSize: "1200px 630px",
          color: "#f2f7f8",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(90deg, rgba(6, 16, 30, 0.92) 0%, rgba(6, 16, 30, 0.72) 56%, rgba(6, 16, 30, 0.28) 100%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 78px",
            width: "100%",
            height: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 22,
              color: "#9ff3da",
              letterSpacing: "3px",
            }}
          >
            <span>PROJECT ARCHIVE</span>
            <span style={{ opacity: 0.45 }}>/</span>
            <span>{projects.length} PROJECTS</span>
            <span style={{ opacity: 0.45 }}>/</span>
            <span>{demos.length} DEMOS</span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 720,
            }}
          >
            <div
              style={{
                fontSize: 88,
                fontWeight: 700,
                letterSpacing: "-3px",
                lineHeight: 1.04,
                marginBottom: 20,
              }}
            >
              Project archive
            </div>
            <div
              style={{
                fontSize: 30,
                lineHeight: 1.4,
                color: "#d7e7f5",
              }}
            >
              Software, research, interactive studies, and coursework.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              fontSize: 22,
              color: "#c3dce7",
            }}
          >
            <span>Jayden Saha · Software developer</span>
            <span
              style={{
                display: "flex",
                padding: "10px 20px",
                borderRadius: 999,
                border: "1px solid rgba(159, 243, 218, 0.42)",
                background: "rgba(159, 243, 218, 0.14)",
                color: "#9ff3da",
                fontSize: 20,
              }}
            >
              jaydens-dev-portfolio.vercel.app
            </span>
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

export async function renderProjectOgImage(
  project: Project,
): Promise<ImageResponse> {
  const palette = PALETTES[projectTheme(project)] ?? PALETTES["vista-ripple"];
  const isStacktris = project.slug === "stacktris";
  const stacktrisBoard = isStacktris ? await getStacktrisBoardDataUri() : null;
  const titleSize =
    project.title.length > 28 ? 58 : project.title.length > 20 ? 68 : 78;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          width: "100%",
          height: "100%",
          background: `linear-gradient(155deg, ${palette.top} 0%, ${palette.mid} 66%, ${palette.hill} 100%)`,
          color: "#f5f9fc",
          overflow: "hidden",
        }}
      >
        <svg
          width="1200"
          height="630"
          viewBox="0 0 1200 630"
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <linearGradient id="og-glow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={palette.horizon} stopOpacity="0.34" />
              <stop offset="100%" stopColor={palette.top} stopOpacity="0" />
            </linearGradient>
          </defs>
          <ellipse cx="930" cy="480" rx="520" ry="210" fill="url(#og-glow)" />
          {STARS.map(([cx, cy, r], index) => (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r={r}
              fill="#ffffff"
              opacity="0.65"
            />
          ))}
          <path
            d="M0 540 L140 486 L275 524 L420 462 L590 518 L760 448 L930 502 L1085 454 L1200 492 L1200 630 L0 630 Z"
            fill="#0b1729"
            opacity="0.58"
          />
          <path
            d="M0 578 L210 532 L385 566 L565 512 L750 562 L970 520 L1200 554 L1200 630 L0 630 Z"
            fill="#071321"
            opacity="0.92"
          />
        </svg>

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "56px 72px",
            width: "100%",
            height: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontSize: 21,
                color: palette.tone,
                letterSpacing: "3px",
              }}
            >
              <span>{project.domain.toUpperCase()}</span>
              <span style={{ opacity: 0.45 }}>/</span>
              <span>{project.year}</span>
            </div>
            <div
              style={{
                display: "flex",
                padding: "9px 20px",
                borderRadius: 999,
                border: `1px solid ${palette.pillBorder}`,
                background: palette.pillBg,
                color: palette.tone,
                fontSize: 20,
              }}
            >
              {project.metric}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 44,
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                maxWidth: isStacktris ? 530 : 940,
              }}
            >
              <div
                style={{
                  fontSize: titleSize,
                  fontWeight: 700,
                  letterSpacing: "-2.4px",
                  lineHeight: 1.08,
                  marginBottom: 20,
                  color: "#ffffff",
                }}
              >
                {project.title}
              </div>
              <div
                style={{
                  fontSize: isStacktris ? 25 : 29,
                  lineHeight: 1.42,
                  color: palette.text,
                }}
              >
                {project.oneLiner}
              </div>
            </div>

            {stacktrisBoard ? (
              <div
                style={{
                  display: "flex",
                  padding: 12,
                  borderRadius: 18,
                  background: "rgba(13, 17, 23, 0.92)",
                  border: `1px solid ${palette.pillBorder}`,
                  boxShadow: "0 20px 44px rgba(3, 6, 20, 0.55)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stacktrisBoard}
                  alt="Stacktris animated skill board"
                  width={460}
                  height={290}
                  style={{
                    borderRadius: 10,
                    objectFit: "cover",
                  }}
                />
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              fontSize: 21,
              color: "#d4e4f2",
            }}
          >
            <span>Jayden Saha · Software developer</span>
            <span style={{ color: palette.tone, opacity: 0.9 }}>
              {project.stackSummary}
            </span>
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
