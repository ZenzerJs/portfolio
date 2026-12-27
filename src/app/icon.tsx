import { ImageResponse } from "next/og";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        background: "#071321",
        padding: 6,
        borderRadius: 11,
      }}
    >
      <svg
        width="52"
        height="52"
        viewBox="0 0 46 40"
        fill="none"
        stroke="#eef9f6"
        strokeWidth="2.5"
        strokeLinejoin="round"
      >
        <path d="M2 32 16 9l7 12L31 7l13 25H2Zm14 0 7-11m2 11 6-11 6 11" />
        <path d="M6 12V4M2 8h8" stroke="#9ff3da" />
      </svg>
    </div>,
    size,
  );
}
