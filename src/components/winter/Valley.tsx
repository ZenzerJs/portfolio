// The same mountain range changes light from one project to the next.
export function Valley({ index }: { index: number }) {
  const id = "valley-" + index;
  const trees = Array.from({ length: 112 }, (_, i) => {
    const x = i * 13;
    const y =
      134 +
      Math.sin(Math.min(1, x / 526) * Math.PI * 0.5) ** 2 * 84 -
      Math.max(0, x - 500) * 0.066 -
      42 * Math.max(0, (x - 1330) / 110);
    const h =
      (0.18 + ((i * 73 + index * 29) % 47) / 62) *
      (1 + Math.max(0, 1 - x / 230) * 1.65);
    return { x, y: Math.round(y), h };
  });
  return (
    <div className="valley" aria-hidden="true">
      <svg viewBox="0 0 1440 325" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id + "-snow"} x2="0" y2="1">
            <stop stopColor="var(--horizon)" />
            <stop offset="1" stopColor="var(--base)" />
          </linearGradient>
          <linearGradient id={id + "-land"} x2="0" y2="1">
            <stop stopColor="var(--hill)" />
            <stop offset="1" stopColor="var(--base)" />
          </linearGradient>
          <g id={id + "-fir"}>
            <path d="M0 0 L-4 17 -2 16 -8 29 -4 27 -11 42 -6 40 -15 56 -2 53 -1 64 2 64 2 53 14 56 6 39 10 42 4 27 8 30 2 16 4 17Z" />
          </g>
        </defs>
        <path
          fill={"url(#" + id + "-snow)"}
          opacity=".68"
          d="M0 22 76 73 93 65 151 112 168 108 229 139 301 125 343 149 411 141 476 159 592 105 612 108 675 71 709 85 743 73 827 108 932 38 1000 98 1032 89 1120 127 1228 61 1280 93 1348 39 1390 47 1440 17V326H0Z"
        />
        <path
          fill="var(--glint)"
          opacity=".5"
          d="M0 22 76 73 93 65 151 112 76 81 58 93 65 78 33 60 48 82 0 48ZM592 105 612 108 675 71 709 85 743 73 827 108 747 87 733 98 724 88 699 95 674 81 635 113 644 97 615 116ZM827 108 932 38 1000 98 955 77 969 99 940 71 935 84 929 57 893 102 901 79Z"
        />
        <path
          fill={"url(#" + id + "-land)"}
          d="M0 100Q97 131 180 127T425 180Q683 137 770 147T1060 124Q1270 74 1440 95V326H0Z"
        />
        <g fill="var(--base)">
          <path
            d={"M" + trees.map((t) => t.x + "," + t.y).join("L") + "V326H0Z"}
          />
          {trees.map(({ x, y, h }) => (
            <use
              key={x}
              href={"#" + id + "-fir"}
              transform={
                "translate(" +
                x +
                " " +
                (y - h * 49).toFixed(1) +
                ") scale(" +
                h.toFixed(2) +
                ")"
              }
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
