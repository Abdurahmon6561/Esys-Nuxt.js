// v-cms-html: v-html for server-rendered CMS content without the hydration
// re-parse. Vue 3.5 hydration patches every dynamic prop, so `v-html` sets
// el.innerHTML again on load: the browser re-parses and repaints the whole
// article (service page LCP moved from ~0.7s to ~1.3s). This directive lets
// SSR render the HTML and only writes it on the client when the element is
// empty (client-side navigation) or the value really changes.
const html = (value) => (value == null ? "" : String(value));

export const cmsHtmlDirective = {
  getSSRProps({ value }) {
    return { innerHTML: html(value) };
  },
  beforeMount(el, { value }) {
    if (!el.hasChildNodes()) el.innerHTML = html(value);
  },
  updated(el, { value, oldValue }) {
    if (value !== oldValue) el.innerHTML = html(value);
  },
};
