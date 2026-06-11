import { Router } from "express";
import { config } from "../config.js";
import { embedQuery, streamAnswer, type ChatTurn } from "../services/gemini.js";
import { vectorStore } from "../services/vectorStore.js";

export const chatRouter = Router();

/**
 * POST /api/chat — Server-Sent Events stream.
 *
 * Events:
 *   sources — the retrieved chunks (sent first so the UI can render citations)
 *   token   — incremental answer text
 *   done    — stream finished
 *   error   — something went wrong mid-stream
 */
chatRouter.post("/", async (req, res) => {
  const { question, history = [] } = req.body as {
    question?: string;
    history?: ChatTurn[];
  };

  if (!question?.trim()) {
    return res.status(400).json({ error: "Question is required." });
  }
  if (vectorStore.isEmpty()) {
    return res
      .status(400)
      .json({ error: "Upload at least one document before asking questions." });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const queryEmbedding = await embedQuery(question);
    const results = vectorStore.search(queryEmbedding, config.topK);
    send(
      "sources",
      results.map((r, i) => ({
        ref: i + 1,
        docName: r.docName,
        chunkIndex: r.chunkIndex,
        score: Number(r.score.toFixed(3)),
        text: r.text,
      }))
    );

    if (results.length === 0) {
      send("token", {
        text: "I couldn't find anything relevant to that in your documents. Try rephrasing, or upload a document that covers this topic.",
      });
      send("done", {});
      return res.end();
    }

    const contextBlocks = results.map(
      (r) => `(from "${r.docName}")\n${r.text}`
    );
    for await (const token of streamAnswer(question, contextBlocks, history)) {
      send("token", { text: token });
    }
    send("done", {});
  } catch (err) {
    console.error("Chat failed:", err);
    const message = err instanceof Error ? err.message : "Generation failed.";
    send("error", { error: message });
  } finally {
    res.end();
  }
});
