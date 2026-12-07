// Official social profiles. Single source for the footer, /contact and the
// Organization JSON-LD `sameAs`, so the links can never drift apart.
export const SOCIAL_LINKS = Object.freeze({
  telegram: Object.freeze({
    name: "Telegram",
    handle: "@esys_pro",
    href: "https://t.me/esys_pro",
  }),
  instagram: Object.freeze({
    name: "Instagram",
    handle: "@esysuz",
    href: "https://www.instagram.com/esysuz",
  }),
});

export const socialProfileUrls = () =>
  Object.values(SOCIAL_LINKS).map((link) => link.href);
