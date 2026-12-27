import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const alt = "Jayden Saha · Software developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function OpenGraphImage() {
  const image = await readFile(join(process.cwd(), "public/winter/share.jpg"));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundImage:
          "url(data:image/jpeg;base64," + image.toString("base64") + ")",
        flexDirection: "column",
        justifyContent: "center",
        paddingLeft: 78,
        color: "#f2f7f8",
      }}
    >
      <div style={{ fontSize: 22, color: "#9ff3da", letterSpacing: "2px" }}>
        SOFTWARE DEVELOPER
      </div>
      <div style={{ fontSize: 96, letterSpacing: "-5px", margin: "14px 0" }}>
        Jayden Saha
      </div>
      <div style={{ fontSize: 29, width: 490 }}>
        I build tools, then try to break my own conclusions.
      </div>
    </div>,
    size,
  );
}
