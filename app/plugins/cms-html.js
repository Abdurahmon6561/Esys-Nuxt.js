import { cmsHtmlDirective } from "../utils/cmsHtml.js";

// Registered on server and client: SSR uses getSSRProps, the client hooks.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive("cms-html", cmsHtmlDirective);
});
