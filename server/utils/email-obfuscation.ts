// Cloudflare Scrape Shield "Email Address Obfuscation" rewrites every mailto:
// link into /cdn-cgi/l/email-protection#<hex> and replaces visible addresses
// with "[email protected]", decoding them only with JavaScript. Crawlers drop
// the fragment and report /cdn-cgi/l/email-protection as a 404 on every page.
// Cloudflare leaves anything between these markers untouched.
export const EMAIL_OFF = '<!--email_off-->';
export const EMAIL_ON = '<!--email_on-->';

interface BodyChunks {
  bodyPrepend: string[];
  body: string[];
  bodyAppend: string[];
}

// The markers go in bodyPrepend/bodyAppend, outside <div id="__nuxt">,
// so the server-rendered app markup that Vue hydrates is not changed.
export function optOutOfEmailObfuscation<T extends BodyChunks>(html: T): T {
  const wrapped = html.bodyPrepend[0] === EMAIL_OFF && html.bodyAppend.at(-1) === EMAIL_ON;
  if (wrapped) return html;

  return {
    ...html,
    bodyPrepend: [EMAIL_OFF, ...html.bodyPrepend],
    bodyAppend: [...html.bodyAppend, EMAIL_ON],
  };
}
