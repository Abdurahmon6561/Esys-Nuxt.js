import { storageMediaPath } from "../../utils/storageMedia";

// Serves public CMS images from the site host (og:image / JSON-LD use
// esys.pro/storage/... instead of the admin panel hostname). The files are
// already public on the admin host; this only mirrors whitelisted raster
// images and forwards no client headers or cookies upstream.
export default defineEventHandler(async (event) => {
  const url = getRequestURL(event);
  const path = storageMediaPath(url.pathname);
  const apiUrl = useRuntimeConfig().public.apiUrl;
  // A query string would only bust the Cloudflare cache and hit the admin
  // host on every request; the image URLs we emit never carry one.
  if (!path || url.search || !apiUrl) {
    throw createError({ statusCode: 404, statusMessage: "Not Found" });
  }

  const upstream = await fetch(new URL(path, apiUrl), {
    headers: { accept: "image/*" },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);

  const type = upstream?.headers.get("content-type") ?? "";
  if (!upstream?.ok || !upstream.body || !type.startsWith("image/") || type.includes("svg")) {
    await upstream?.body?.cancel().catch(() => {});
    throw createError({ statusCode: upstream?.status === 404 ? 404 : 502, statusMessage: "Media unavailable" });
  }

  // No content-length: fetch already decoded any content-encoding, so the
  // upstream length may not match the streamed bytes.
  setResponseHeaders(event, {
    "content-type": type,
    "cache-control": "public, max-age=86400, s-maxage=604800",
  });
  return upstream.body;
});
