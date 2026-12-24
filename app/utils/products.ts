// The studio's own products, shown on the homepage and in the footer.
// `urls` holds the public landing per locale. A product without a public
// landing stays "soon": its card opens the contact modal instead of linking,
// and the footer skips it. To launch one, set status "live" and add `urls`.
type Product = {
  id: "mail" | "sites";
  status: "live" | "soon";
  urls: Readonly<Record<string, string>> | null;
};

export const PRODUCTS: readonly Product[] = [
  {
    id: "mail",
    status: "live",
    urls: {
      ru: "https://esys.email",
      uz: "https://esys.email/uz",
      en: "https://esys.email/en",
    },
  },
  { id: "sites", status: "soon", urls: null },
];

export const LIVE_PRODUCTS = PRODUCTS.filter((product) => product.status === "live");

export const productUrl = (id: Product["id"], locale: string): string | null => {
  const urls = PRODUCTS.find((product) => product.id === id)?.urls;
  return urls ? (urls[locale] ?? urls.ru ?? null) : null;
};
