import { socialProfileUrls } from "./socialLinks.js";

export const orgId = (siteUrl) => `${siteUrl}/#org`;

export const websiteId = (siteUrl) => `${siteUrl}/#website`;

export const breadcrumbList = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

export const schemaImage = (url, fallback) => {
  if (!url || /\.svg(?:\?.*)?$/i.test(url)) return fallback;
  return url;
};

// Owner-confirmed office details (2026-12-12, matches the Yandex Maps card).
// TODO(owner): coordinates are not confirmed yet; until both numbers are set,
// geo stays out of the JSON-LD so the markup never carries placeholders.
export const BUSINESS_DETAILS = Object.freeze({
  streetAddress: "ул. Себзар, 5, Шайхантахурский район",
  geo: Object.freeze({
    latitude: null, // TODO: latitude
    longitude: null, // TODO: longitude
  }),
  openingHours: Object.freeze({
    days: Object.freeze(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]),
    opens: "10:00",
    closes: "19:00",
  }),
});

const geoNode = ({ latitude, longitude } = {}) =>
  Number.isFinite(latitude) && Number.isFinite(longitude)
    ? { geo: { "@type": "GeoCoordinates", latitude, longitude } }
    : {};

const openingHoursNode = ({ days, opens, closes } = {}) =>
  days?.length && opens && closes
    ? {
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [...days],
            opens,
            closes,
          },
        ],
      }
    : {};

// Site-wide Organization node. ProfessionalService makes it eligible as a local
// business; streetAddress/geo/openingHours come only from owner-confirmed data.
export const organizationNode = (siteUrl, business = BUSINESS_DETAILS) => ({
  "@type": ["Organization", "ProfessionalService"],
  "@id": orgId(siteUrl),
  name: "Evolution Systems",
  alternateName: ["ESYS"],
  url: siteUrl,
  logo: {
    "@type": "ImageObject",
    url: `${siteUrl}/images/logo.webp`,
    contentUrl: `${siteUrl}/images/logo.webp`,
    width: 294,
    height: 94,
  },
  image: `${siteUrl}/images/logo.webp`,
  description:
    "Веб-студия в Ташкенте: разработка сайтов, мобильных приложений, CRM-систем, веб-приложений и брендинг.",
  email: "hi@esys.pro",
  telephone: "+998712001133",
  address: {
    "@type": "PostalAddress",
    ...(business.streetAddress ? { streetAddress: business.streetAddress } : {}),
    addressLocality: "Tashkent",
    addressCountry: "UZ",
  },
  areaServed: [
    { "@type": "City", name: "Tashkent", alternateName: ["Ташкент", "Toshkent"] },
    { "@type": "Country", name: "Uzbekistan" },
  ],
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+998712001133",
    email: "hi@esys.pro",
    contactType: "sales",
    availableLanguage: ["ru", "uz", "en"],
  },
  sameAs: socialProfileUrls(),
  ...geoNode(business.geo),
  ...openingHoursNode(business.openingHours),
});

// CMS media lives on the admin host. For og:image and JSON-LD, serve
// /storage/** through the public site (server/routes/storage, whitelisted) so
// the panel hostname never shows up in social previews or crawled markup.
export const publicMediaUrl = (image, { apiOrigin, siteUrl }) => {
  if (!image) return undefined;
  const absolute = image.startsWith("http") ? image : `${apiOrigin}${image}`;
  if (apiOrigin && absolute.startsWith(`${apiOrigin}/storage/`)) {
    return `${siteUrl.replace(/\/$/, "")}${absolute.slice(apiOrigin.length)}`;
  }
  return absolute;
};
