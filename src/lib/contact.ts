// Shoshi's public phone/WhatsApp and email. Set SHOSHI_PHONE and SHOSHI_EMAIL in .env to the real ones.
export const CONTACT = {
  phone: process.env.SHOSHI_PHONE || "+964 750 000 0000",
  email: process.env.SHOSHI_EMAIL || "hello@shoshi.iq",
};

/** WhatsApp chat link to Shoshi, optionally with a message typed in. */
export const shoshiWhatsApp = (text?: string) => `https://wa.me/${CONTACT.phone.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
