import Image from "next/image";

// Compact, non-interactive covers for projects without a website screenshot.
export function DemoArt({ slug }: { slug: string }) {
  if (slug === "stacktris") {
    return (
      <Image
        src="/projects/interfaces/stacktris.png"
        alt="Stacktris board showing 24 skills"
        width={1204}
        height={760}
        sizes="(max-width: 768px) 85vw, 540px"
      />
    );
  }
  return (
    <svg
      className={"demo-art cover-" + slug}
      aria-hidden="true"
      viewBox="0 0 480 300"
    >
      {slug === "open-math-lab" ? (
        <>
          {[172, 308].map((x, i) => (
            <g
              key={x}
              transform={`translate(${x} 150) rotate(${i ? -32 : 32})`}
            >
              <ellipse
                rx="108"
                ry="76"
                stroke="currentColor"
                strokeWidth="2"
                fill="currentColor"
                fillOpacity=".07"
              />
              {Array.from({ length: 8 }, (_, n) => (
                <circle
                  key={n}
                  cx={(i ? 14 : -14) + 76 * Math.cos((n * Math.PI) / 4)}
                  cy={55 * Math.sin((n * Math.PI) / 4)}
                  r="7"
                  fill="currentColor"
                />
              ))}
            </g>
          ))}
          <circle
            cx="240"
            cy="150"
            r="15"
            stroke="#ffdb9f"
            fill="#ffc46c"
            fillOpacity=".2"
          />
          <circle cx="240" cy="150" r="7" fill="#ffdb9f" />
        </>
      ) : slug === "note-creator" ? (
        <>
          <rect
            x="100"
            y="64"
            width="265"
            height="174"
            rx="12"
            fill="#8d98e3"
            transform="rotate(-10 235 150)"
          />
          <g transform="rotate(5 240 150)">
            <rect
              x="112"
              y="65"
              width="265"
              height="174"
              rx="12"
              fill="#f2efff"
            />
            <path
              d="M132 89h60 M132 101h38 M132 212h220"
              stroke="#a4a6d9"
              strokeWidth="4"
            />
            <text
              x="245"
              y="166"
              textAnchor="middle"
              fontFamily="Georgia,serif"
              fontSize="38"
              fontStyle="italic"
              fill="#30315c"
            >
              O(n log n)
            </text>
          </g>
        </>
      ) : null}
    </svg>
  );
}
