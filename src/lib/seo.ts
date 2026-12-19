export const SITE_NAME = "Dalbo QR";
export const SITE_URL = "https://www.dalboqr.com";
export const OG_IMAGE_URL = `${SITE_URL}/icon-512.png`;
export const OG_IMAGE_META = [
  { property: "og:image", content: OG_IMAGE_URL },
  { property: "og:image:width", content: "512" },
  { property: "og:image:height", content: "512" },
  { property: "og:image:type", content: "image/png" },
] as const;

export function urlCanonique(chemin: string): string {
  const normalise = chemin.startsWith("/") ? chemin : `/${chemin}`;
  return `${SITE_URL}${normalise}`;
}
