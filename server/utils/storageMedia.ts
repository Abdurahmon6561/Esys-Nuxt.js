// Whitelist for /storage/** media served from the public host. Only plain
// raster image paths pass: no traversal, no encoded characters, no SVG (it
// could run script on the main origin), no other file types.
const STORAGE_MEDIA = /^\/storage(?:\/[A-Za-z0-9_-][A-Za-z0-9._-]*)+\.(?:webp|jpe?g|png|gif|avif)$/i;

export const storageMediaPath = (pathname: string): string | null => {
  if (!STORAGE_MEDIA.test(pathname)) return null;
  if (pathname.split("/").some((segment) => segment === "." || segment === "..")) return null;
  return pathname;
};
