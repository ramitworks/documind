import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

export const config = {
  // API_PORT, not PORT: hosting/dev harnesses inject PORT for the front-facing
  // process, and inheriting it here would collide with the Vite client and
  // break its hard-coded proxy to 5174.
  port: Number(process.env.API_PORT) || 5174,
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  chatModel: process.env.CHAT_MODEL || "gemini-2.5-flash",
  embeddingModel: process.env.EMBEDDING_MODEL || "gemini-embedding-001",
  embeddingDimensions: 768,
  dataDir: path.resolve(__dirname, "../data"),
  // Retrieval tuning
  chunkSize: 1200,
  chunkOverlap: 200,
  topK: 6,
  minSimilarity: 0.35,
};

export function assertApiKey(): void {
  if (!config.geminiApiKey) {
    console.error(
      "\n  GEMINI_API_KEY is missing.\n" +
        "  Copy server/.env.example to server/.env and add your free key\n" +
        "  from https://aistudio.google.com/apikey\n"
    );
    process.exit(1);
  }
}
