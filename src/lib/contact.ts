/**
 * The WhatsApp chat link for a phone number, or "" when the number cannot be used.
 * WhatsApp wants the full international number as digits only, without "+", "00" or spaces:
 * "+62 812 9848 1118" becomes https://wa.me/6281298481118. A number written without its country
 * code cannot be guessed, so it is used as it is.
 */
export function whatsappUrl(phone: string): string {
  const digits = phone.trim().replace(/^\+/, "").replace(/^00/, "").replace(/\D/g, "");
  return digits.length >= 7 ? `https://wa.me/${digits}` : "";
}
