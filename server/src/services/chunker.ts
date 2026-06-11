import { config } from "../config.js";

/**
 * Split text into overlapping chunks, preferring paragraph and sentence
 * boundaries so chunks stay semantically coherent. Overlap preserves context
 * that straddles a boundary.
 */
export function chunkText(text: string): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= config.chunkSize) return [clean];

  const chunks: string[] = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + config.chunkSize, clean.length);

    if (end < clean.length) {
      const window = clean.slice(start, end);
      // Prefer to break at a paragraph, then a sentence, then a word.
      const breakAt = Math.max(
        window.lastIndexOf("\n\n"),
        window.lastIndexOf(". "),
        window.lastIndexOf("? "),
        window.lastIndexOf("! ")
      );
      if (breakAt > config.chunkSize * 0.4) {
        end = start + breakAt + 1;
      } else {
        const space = window.lastIndexOf(" ");
        if (space > config.chunkSize * 0.4) end = start + space;
      }
    }

    const chunk = clean.slice(start, end).trim();
    if (chunk) chunks.push(chunk);

    if (end >= clean.length) break;
    start = end - config.chunkOverlap;
  }

  return chunks;
}
