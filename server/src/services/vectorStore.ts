import fs from "node:fs";
import path from "node:path";
import { config } from "../config.js";

export interface DocumentMeta {
  id: string;
  name: string;
  chunkCount: number;
  charCount: number;
  uploadedAt: string;
}

export interface Chunk {
  docId: string;
  docName: string;
  chunkIndex: number;
  text: string;
  embedding: number[];
}

export interface SearchResult {
  docId: string;
  docName: string;
  chunkIndex: number;
  text: string;
  score: number;
}

/**
 * A small file-backed vector store. Embeddings are unit-normalized at write
 * time, so similarity search is a plain dot product over an in-memory array —
 * more than fast enough for personal document collections, with zero external
 * services to run.
 */
class VectorStore {
  private documents: DocumentMeta[] = [];
  private chunks: Chunk[] = [];
  private storePath = path.join(config.dataDir, "store.json");

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = fs.readFileSync(this.storePath, "utf-8");
      const parsed = JSON.parse(raw);
      this.documents = parsed.documents ?? [];
      this.chunks = parsed.chunks ?? [];
    } catch {
      // First run — nothing persisted yet.
    }
  }

  private persist(): void {
    fs.mkdirSync(config.dataDir, { recursive: true });
    fs.writeFileSync(
      this.storePath,
      JSON.stringify({ documents: this.documents, chunks: this.chunks })
    );
  }

  listDocuments(): DocumentMeta[] {
    return this.documents;
  }

  addDocument(meta: DocumentMeta, chunks: Chunk[]): void {
    this.documents.push(meta);
    this.chunks.push(...chunks);
    this.persist();
  }

  removeDocument(docId: string): boolean {
    const before = this.documents.length;
    this.documents = this.documents.filter((d) => d.id !== docId);
    this.chunks = this.chunks.filter((c) => c.docId !== docId);
    if (this.documents.length === before) return false;
    this.persist();
    return true;
  }

  isEmpty(): boolean {
    return this.chunks.length === 0;
  }

  search(queryEmbedding: number[], topK: number): SearchResult[] {
    const scored = this.chunks.map((chunk) => ({
      docId: chunk.docId,
      docName: chunk.docName,
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
      score: dot(queryEmbedding, chunk.embedding),
    }));
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .filter((r) => r.score >= config.minSimilarity);
  }
}

function dot(a: number[], b: number[]): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) sum += a[i] * b[i];
  return sum;
}

export const vectorStore = new VectorStore();
