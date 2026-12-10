// Global <title> rule, mirrored by the backend SeoResolver (admin.esys) so the
// MCP get_page_seo preview matches what SSR renders:
//   - a title of up to TITLE_SUFFIX_MAX code points gets BRAND_SUFFIX;
//   - a longer title is rendered as is (the suffix would only push it past
//     the SERP width);
//   - an empty title renders just the brand name.
// Length is counted in Unicode code points, so Cyrillic and uz "oʻ" count as
// one character each, same as PHP mb_strlen.
export const BRAND_SUFFIX = " | ESYS";
export const BRAND_NAME = "Evolution Systems";
export const TITLE_SUFFIX_MAX = 55;

export function formatPageTitle(title) {
  const text = typeof title === "string" ? title.trim() : "";
  if (!text) return BRAND_NAME;
  return [...text].length > TITLE_SUFFIX_MAX ? text : `${text}${BRAND_SUFFIX}`;
}
