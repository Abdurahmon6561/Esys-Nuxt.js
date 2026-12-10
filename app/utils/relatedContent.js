// Blog <-> service internal links from the API (admin.esys `blog_service`):
// `blog.service_links` on a post, `articles` on a service page. Both are
// additive fields, so a missing or malformed value renders nothing.
import { plainText } from "./plainText.js";

const filled = (value) => typeof value === "string" && value.trim() !== "";

/** Related-service cards for a blog post: {title, alias, text, image}. */
export const relatedServiceCards = (links) =>
  (Array.isArray(links) ? links : [])
    .filter((link) => filled(link?.title) && filled(link?.alias))
    .map((link) => ({
      title: link.title.trim(),
      alias: link.alias.trim(),
      // Service short_text historically carried editor markup.
      text: plainText(link.short_text),
      image: link.image || null,
    }));

/** Related posts for a service page; the API already sends at most 3. */
export const relatedArticles = (items, limit = 3) =>
  (Array.isArray(items) ? items : [])
    .filter((item) => filled(item?.alias) && filled(item?.title))
    .slice(0, limit);

export const hasBlockType = (blocks, type) =>
  Array.isArray(blocks) && blocks.some((block) => block?.type === type);
