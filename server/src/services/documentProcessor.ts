import crypto from "node:crypto";
// Deep import avoids pdf-parse's index.js debug block, which tries to read a
// bundled test PDF when imported outside CommonJS require.main context.
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { chunkText } from "./chunker.js";
import { embedDocuments } from "./gemini.js";
import { vectorStore, type Chunk, type DocumentMeta } from "./vectorStore.js";

const TEXT_EXTENSIONS = new Set([".txt", ".md", ".markdown", ".csv", ".json"]);

export function isSupported(filename: string): boolean {
  const ext = extension(filename);
  return ext === ".pdf" || TEXT_EXTENSIONS.has(ext);
}

export async function ingestFile(
  filename: string,
  buffer: Buffer
): Promise<DocumentMeta> {
  const text =
    extension(filename) === ".pdf"
      ? (await pdfParse(buffer)).text
      : buffer.toString("utf-8");

  const chunks = chunkText(text);
  if (chunks.length === 0) {
    throw new Error("No readable text found in this file.");
  }

  const embeddings = await embedDocuments(chunks);

  const meta: DocumentMeta = {
    id: crypto.randomUUID(),
    name: filename,
    chunkCount: chunks.length,
    charCount: text.length,
    uploadedAt: new Date().toISOString(),
  };

  const storedChunks: Chunk[] = chunks.map((chunkTextValue, i) => ({
    docId: meta.id,
    docName: meta.name,
    chunkIndex: i,
    text: chunkTextValue,
    embedding: embeddings[i],
  }));

  vectorStore.addDocument(meta, storedChunks);
  return meta;
}

function extension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}
