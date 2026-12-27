import { renderArchiveOgImage } from "@/lib/winterOgImage";

export const alt = "Project archive · Jayden Saha";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  return renderArchiveOgImage();
}
