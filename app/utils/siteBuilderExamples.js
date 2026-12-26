// The four sites shown on /site-builder. The builder generated each of them
// from a made-up brief (admin.esys, EvaluationBriefs); `rows` repeats that
// brief in the owner's own words, so those strings are never translated.
// `lang` is the language of those answers and of the site. The photos were made
// for the examples and added the way an owner adds theirs. `stage` colours the
// block around the site: its field, the text on it and the outline of a section.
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
    address: "nur.esys.site",
    stage: { field: "#0b6b64", ink: "#ffffff", mark: "#0b6b64" },
    height: 3045,
    image: { width: 600, height: 4967 },
    sections: {
      hero: [65, 639],
      services: [704, 653],
      about: [1357, 300],
      form: [1657, 796],
      contacts: [2453, 431],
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
    address: "issiqnon.esys.site",
    stage: { field: "#7d1136", ink: "#ffffff", mark: "#b0184b" },
    height: 3061,
    image: { width: 600, height: 4993 },
    sections: {
      hero: [65, 657],
      about: [722, 300],
      services: [1022, 807],
      form: [1829, 665],
      contacts: [2494, 406],
    },
    rows: [
      { key: "activity", target: "hero", text: ["Nonvoyxona, non va shirinliklar"] },
      { key: "about", target: "about", text: ["Yetkazib berish Buxoro bo'ylab."] },
      { key: "services", target: "services", services: [["Tandir noni", 5000], ["Tort buyurtma", 220000, true]] },
      { key: "place", target: "contacts", text: ["Buxoro", "Du–Shan, 09:00–19:00"] },
      { key: "added", target: "form" },
    ],
  },
  {
    id: "gym",
    name: "Темир",
    lang: "ru",
    address: "temir.esys.site",
    stage: { field: "#ff9f45", ink: "#121212", mark: "#121212" },
    height: 2540,
    image: { width: 600, height: 4125 },
    sections: {
      hero: [65, 685],
      prices: [750, 274],
      about: [1024, 296],
      form: [1319, 658],
      contacts: [1977, 402],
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
    address: "motor.esys.site",
    stage: { field: "#c5cccf", ink: "#131517", mark: "#ff9f45" },
    height: 4232,
    image: { width: 600, height: 6945 },
    sections: {
      hero: [65, 731],
      services: [796, 2013],
      about: [2809, 357],
      form: [3166, 689],
      contacts: [3855, 216],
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

/** part: "page" (everything below the header), "top" (header), "bar" (bottom buttons) or "desktop" (first screen, 1280x860). */
export const exampleImage = (id, part) => `/images/site-builder/sites/${id}-${part}.webp`;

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
