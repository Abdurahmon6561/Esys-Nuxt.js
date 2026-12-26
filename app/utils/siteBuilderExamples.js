// The four sites shown on /site-builder. The builder generated each of them
// from a made-up brief (admin.esys, EvaluationBriefs); `rows` repeats that
// brief in the owner's own words, so those strings are never translated.
// `lang` is the language of those answers and of the site.
//
// Geometry is measured on the 360px-wide page inside a 760px-tall screen:
// `height` is the whole document and `sections` holds [top, height] of every
// section. The header (65px) stays pinned, so the page image starts below it.
// To add an example, shoot the page the same way and measure it again.

export const SCREEN = Object.freeze({ width: 360, height: 760, header: 65 });

// Space left between the pinned header and the section scrolled to.
const BREATHING_ROOM = 10;

export const SITE_BUILDER_EXAMPLES = Object.freeze([
  {
    id: "dentist",
    name: "Нур",
    lang: "ru",
    height: 3120,
    image: { width: 600, height: 5092 },
    sections: {
      hero: [65, 715],
      services: [780, 653],
      about: [1433, 300],
      form: [1732, 796],
      contacts: [2528, 431],
    },
    rows: [
      { key: "activity", target: "hero", text: ["Стоматология, лечим взрослых и детей"] },
      {
        key: "services",
        target: "services",
        services: [["Чистка", 250000, true], ["Лечение кариеса", 350000, true], ["Удаление зуба"]],
      },
      { key: "about", target: "about", text: ["Перед лечением показываем план и называем цену."] },
      { key: "place", target: "contacts", text: ["Ташкент, Чиланзар, 7-й квартал, дом 24", "Пн–Сб, 09:00–19:00"] },
      { key: "added", target: "form" },
    ],
  },
  {
    id: "bakery",
    name: "Issiq non",
    lang: "uz",
    height: 2645,
    image: { width: 600, height: 4300 },
    sections: {
      hero: [65, 775],
      about: [840, 300],
      prices: [1140, 274],
      form: [1413, 665],
      contacts: [2078, 406],
    },
    rows: [
      { key: "activity", target: "hero", text: ["Nonvoyxona, non va shirinliklar"] },
      { key: "about", target: "about", text: ["Yetkazib berish Buxoro bo'ylab."] },
      { key: "services", target: "prices", services: [["Tandir noni", 5000], ["Tort buyurtma", 220000, true]] },
      { key: "place", target: "contacts", text: ["Buxoro", "Du–Shan, 09:00–19:00"] },
      { key: "added", target: "form" },
    ],
  },
  {
    id: "gym",
    name: "Темир",
    lang: "ru",
    height: 2595,
    image: { width: 600, height: 4217 },
    sections: {
      hero: [65, 739],
      prices: [804, 274],
      about: [1078, 296],
      form: [1374, 658],
      contacts: [2032, 402],
    },
    rows: [
      { key: "activity", target: "hero", text: ["Тренажёрный зал"] },
      { key: "services", target: "prices", services: [["Месяц", 400000], ["Разовое посещение", 50000]] },
      { key: "place", target: "contacts", text: ["Самарканд", "Каждый день, 07:00–23:00"] },
      { key: "added", target: "form" },
    ],
  },
  {
    id: "garage",
    name: "Мотор",
    lang: "ru",
    height: 4094,
    image: { width: 600, height: 6715 },
    sections: {
      hero: [65, 593],
      services: [658, 2013],
      about: [2671, 357],
      form: [3028, 689],
      contacts: [3717, 216],
    },
    rows: [
      { key: "activity", target: "hero", text: ["Автосервис"] },
      {
        key: "services",
        target: "services",
        services: [
          ["Замена масла"], ["Тормозные колодки"], ["Развал-схождение"], ["Диагностика"],
          ["Шиномонтаж"], ["Ремонт подвески"], ["Электрика"], ["Кондиционер"],
          ["Замена стёкол"], ["Полировка"], ["Химчистка"], ["Кузовной ремонт"],
        ],
      },
      { key: "added", target: "form" },
    ],
  },
]);

/** Index of the example a visitor sees first: one in their language when there is one. */
export const defaultExample = (locale) => Math.max(0, SITE_BUILDER_EXAMPLES.findIndex((example) => example.lang === locale));

/** part: "page" (everything below the header), "top" (header) or "bar" (bottom buttons). */
export const exampleImage = (id, part) => `/images/site-builder/${id}-${part}.webp`;

/**
 * Where a section sits on the page image, as shares of the image height:
 * `pan` moves the image up until the section is under the header (never past
 * the end of the page), `top` and `size` outline the section itself.
 */
export const sectionView = (example, target) => {
  const [top, size] = example.sections[target];
  const page = example.height - SCREEN.header;
  const lastScroll = example.height - SCREEN.height;
  const scroll = Math.max(0, Math.min(top - SCREEN.header - BREATHING_ROOM, lastScroll));
  return { pan: scroll / page, top: (top - SCREEN.header) / page, size: size / page };
};

/** 250000 -> "250 000" with non-breaking spaces, the same on the server and in the browser. */
export const formatPrice = (amount) => String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
