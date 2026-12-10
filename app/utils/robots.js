// Robots decisions that must not drift. Tested in tests/service-robots.test.ts.

// The single rule for a service detail page. It only renders for a published
// service with a published translation in the current locale (the API 404s
// otherwise), so it is indexable unless the editor stored robots=noindex in
// that translation's own SEO fields (`seo.robots`). Nothing else - empty
// fields, missing sibling locales, a fallback - may produce noindex here.
export const serviceRobots = (seo) =>
  String(seo?.robots ?? "").trim().toLowerCase().startsWith("noindex")
    ? "noindex, follow"
    : "index, follow";

// error.vue: a server-rendered error already answers 4xx/5xx; noindex is a
// belt on top. A client-only error (e.g. a page chunk 404 because Googlebot
// rendered HTML fetched before a deploy) happens on a page the server sent
// as 200 + index - noindex there drops a live page from Google.
export const errorPageRobots = (renderedOnServer) =>
  renderedOnServer ? "noindex" : undefined;
