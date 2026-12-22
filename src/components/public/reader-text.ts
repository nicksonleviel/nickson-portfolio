/**
 * Splits text into pieces short enough to speak. Some browsers fall silent part way through a
 * long one, so it breaks after sentences, then at commas, then between words.
 */
export function chunkText(text: string, limit = 180): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  // Nothing to say for a lone separator such as "/" or "•".
  if (!/[\p{L}\p{N}]/u.test(clean)) return [];

  const chunks: string[] = [];
  let rest = clean;
  while (rest.length > limit) {
    const part = rest.slice(0, limit + 1);
    const sentence = Math.max(part.lastIndexOf(". "), part.lastIndexOf("! "), part.lastIndexOf("? "));
    const comma = Math.max(part.lastIndexOf(", "), part.lastIndexOf("; "), part.lastIndexOf(": "));
    const space = part.lastIndexOf(" ");
    // A break very near the start would leave a scrap, so the next kind is tried.
    const cut = sentence > limit * 0.3 ? sentence + 1 : comma > limit * 0.3 ? comma + 1 : space > 0 ? space : limit;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}
