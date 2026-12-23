// Rules of the contact form, shared with the backend proxy
// (server/lib/feedback.ts) so the two cannot disagree and drop a lead.
// Limits mirror FeedbackRequest in admin.esys; message stays below
// Telegram's 4096-character cap, where lead notifications are sent.
export const FEEDBACK_LIMITS = {
  name: 100,
  contact: 100,
  email: 255,
  subject: 100,
  message: 3000,
};

interface ContactForm {
  name: string;
  contact: string;
  email: string;
  consent: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEGRAM_RE = /[a-z]\w{3,}/i;

export const isEmail = (value: string) => EMAIL_RE.test(value.trim());

/** Loose on purpose: a phone with 7+ digits or anything with a Telegram-like name. */
export const isReachableContact = (value: string) =>
  value.replace(/\D/g, "").length >= 7 || TELEGRAM_RE.test(value);

/** One way to reply is enough, but whatever is filled in must be usable. */
export const contactFormErrors = ({ name, contact, email, consent }: ContactForm) => ({
  name: !name.trim(),
  contact: contact.trim() ? !isReachableContact(contact) : !email.trim(),
  email: Boolean(email.trim()) && !isEmail(email),
  consent: !consent,
});
