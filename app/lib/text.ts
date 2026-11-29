const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  laquo: "«", raquo: "»", copy: "©", reg: "®", trade: "™", middot: "·", bull: "•",
};

/** Decodes HTML character references (`&amp;`, `&#39;`, `&#x27;`, ...) into plain characters. */
export function decodeEntities(value: string) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1] === "x" || entity[1] === "X" ? Number.parseInt(entity.slice(2), 16) : Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

/** Converts an HTML fragment into decoded, whitespace-collapsed plain text for meta tags and share cards. */
export function plainText(html: string) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/(?:p|h[1-6]|li|blockquote|pre|div)>/gi, " ")
      .replace(/<[^>]*>/g, ""),
  ).replace(/\s+/g, " ").trim();
}

/**
 * Shortens text to at most `max` characters without cutting a word in half, appending "…".
 * Falls back to a hard cut only when a single word is longer than most of the budget.
 */
export function truncate(text: string, max: number) {
  const value = text.replace(/\s+/g, " ").trim();
  if (value.length <= max) return value;
  const budget = max - 1; // room for the ellipsis
  const slice = value.slice(0, budget + 1);
  const lastSpace = slice.lastIndexOf(" ");
  // Hard-cut by code point so an emoji or other astral character is never split in half.
  let cut = lastSpace >= budget * 0.6 ? slice.slice(0, lastSpace) : "";
  if (!cut) for (const character of value) { if (cut.length + character.length > budget) break; cut += character; }
  return `${cut.replace(/[\s.,;:!?\-–—(]+$/, "")}…`;
}
