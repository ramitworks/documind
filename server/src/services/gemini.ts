import { GoogleGenAI } from "@google/genai";
import { config } from "../config.js";

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

const EMBED_BATCH_SIZE = 20;

/**
 * Embed document chunks. Batched because the free tier caps the number of
 * texts per embedContent call, and RETRIEVAL_DOCUMENT task type improves
 * retrieval quality versus the default.
 */
export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBED_BATCH_SIZE);
    const res = await ai.models.embedContent({
      model: config.embeddingModel,
      contents: batch,
      config: {
        taskType: "RETRIEVAL_DOCUMENT",
        outputDimensionality: config.embeddingDimensions,
      },
    });
    for (const e of res.embeddings ?? []) {
      vectors.push(normalize(e.values ?? []));
    }
  }
  return vectors;
}

export async function embedQuery(text: string): Promise<number[]> {
  const res = await ai.models.embedContent({
    model: config.embeddingModel,
    contents: text,
    config: {
      taskType: "RETRIEVAL_QUERY",
      outputDimensionality: config.embeddingDimensions,
    },
  });
  return normalize(res.embeddings?.[0]?.values ?? []);
}

export interface ChatTurn {
  role: "user" | "model";
  text: string;
}

const SYSTEM_PROMPT = `You are DocuMind, an assistant that answers questions strictly from the user's uploaded documents.

Rules:
- Answer ONLY from the provided context excerpts. If the answer is not in them, say you couldn't find it in the documents — never invent facts.
- Cite your sources inline using the bracketed numbers of the excerpts you used, e.g. [1] or [2][3].
- Be concise and well-structured. Use markdown formatting where it helps.`;

/**
 * Stream a grounded answer. Context excerpts are numbered so the model's
 * inline [n] citations map back to the retrieved chunks shown in the UI.
 */
export async function* streamAnswer(
  question: string,
  contextBlocks: string[],
  history: ChatTurn[]
): AsyncGenerator<string> {
  const context = contextBlocks
    .map((block, i) => `[${i + 1}] ${block}`)
    .join("\n\n");

  const contents = [
    ...history.slice(-10).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: "user" as const,
      parts: [
        {
          text: `Context excerpts from the documents:\n\n${context}\n\n---\n\nQuestion: ${question}`,
        },
      ],
    },
  ];

  const stream = await ai.models.generateContentStream({
    model: config.chatModel,
    contents,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0.2,
    },
  });

  for await (const chunk of stream) {
    if (chunk.text) yield chunk.text;
  }
}

/** Unit-normalize so cosine similarity reduces to a dot product. */
function normalize(v: number[]): number[] {
  let norm = 0;
  for (const x of v) norm += x * x;
  norm = Math.sqrt(norm) || 1;
  return v.map((x) => x / norm);
}
