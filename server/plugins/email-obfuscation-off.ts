import { optOutOfEmailObfuscation } from '../utils/email-obfuscation';

// Keep real mailto: links in the HTML Cloudflare serves (see utils/email-obfuscation.ts).
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('render:html', (html) => {
    const { bodyPrepend, bodyAppend } = optOutOfEmailObfuscation(html);
    // Nitro reads the same object after the hook, so the new arrays are assigned back.
    html.bodyPrepend = bodyPrepend;
    html.bodyAppend = bodyAppend;
  });
});
