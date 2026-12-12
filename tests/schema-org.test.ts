import { test } from "node:test";
import assert from "node:assert/strict";
import {
  breadcrumbList,
  orgId,
  organizationNode,
  schemaImage,
  websiteId,
} from "../app/utils/schemaOrg.js";

test("schema IDs use stable site-wide fragments", () => {
  assert.equal(orgId("https://esys.pro"), "https://esys.pro/#org");
  assert.equal(websiteId("https://esys.pro"), "https://esys.pro/#website");
});

test("breadcrumbList maps absolute URLs to positioned list items", () => {
  assert.deepEqual(
    breadcrumbList([
      { name: "Evolution Systems", url: "https://esys.pro" },
      { name: "Services", url: "https://esys.pro/services" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Evolution Systems",
          item: "https://esys.pro",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Services",
          item: "https://esys.pro/services",
        },
      ],
    }
  );
});

test("schemaImage keeps supported image URLs", () => {
  assert.equal(
    schemaImage("https://esys.pro/image.webp", "https://esys.pro/fallback.png"),
    "https://esys.pro/image.webp"
  );
});

test("schemaImage replaces empty and SVG image URLs", () => {
  const fallback = "https://esys.pro/fallback.png";
  assert.equal(schemaImage("", fallback), fallback);
  assert.equal(schemaImage(undefined, fallback), fallback);
  assert.equal(schemaImage("https://esys.pro/image.svg", fallback), fallback);
  assert.equal(schemaImage("https://esys.pro/image.SVG?width=1200", fallback), fallback);
});

test("organizationNode is a ProfessionalService with the confirmed office address", () => {
  const node = organizationNode("https://esys.pro");
  assert.deepEqual(node["@type"], ["Organization", "ProfessionalService"]);
  assert.equal(node["@id"], "https://esys.pro/#org");
  assert.equal(node.telephone, "+998712001133");
  assert.deepEqual(node.address, {
    "@type": "PostalAddress",
    streetAddress: "ул. Себзар, 5, Шайхантахурский район",
    addressLocality: "Tashkent",
    addressCountry: "UZ",
  });
  assert.deepEqual(node.areaServed[0], {
    "@type": "City",
    name: "Tashkent",
    alternateName: ["Ташкент", "Toshkent"],
  });
});

test("organization sameAs lists the official Telegram and Instagram profiles", () => {
  assert.deepEqual(organizationNode("https://esys.pro").sameAs, [
    "https://t.me/esys_pro",
    "https://www.instagram.com/esysuz",
  ]);
});

test("organizationNode omits geo and opening hours while they are unconfirmed TODOs", () => {
  const node = organizationNode("https://esys.pro", {
    geo: { latitude: null, longitude: null },
    openingHours: { days: ["Monday"], opens: null, closes: null },
  });
  assert.equal("geo" in node, false);
  assert.equal("openingHoursSpecification" in node, false);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(node)));
});

test("organizationNode adds geo and opening hours once the owner fills them in", () => {
  const node = organizationNode("https://esys.pro", {
    geo: { latitude: 41.3, longitude: 69.2 },
    openingHours: {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "18:00",
    },
  });
  assert.deepEqual(node.geo, {
    "@type": "GeoCoordinates",
    latitude: 41.3,
    longitude: 69.2,
  });
  assert.deepEqual(node.openingHoursSpecification, [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "18:00",
    },
  ]);
});

test("organizationNode ships the confirmed weekday hours 10:00–19:00", () => {
  assert.deepEqual(organizationNode("https://esys.pro").openingHoursSpecification, [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "10:00",
      closes: "19:00",
    },
  ]);
});

test("organizationNode ships the confirmed office coordinates", () => {
  assert.deepEqual(organizationNode("https://esys.pro").geo, {
    "@type": "GeoCoordinates",
    latitude: 41.326624,
    longitude: 69.244834,
  });
});
