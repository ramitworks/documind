import { Router } from "express";
import multer from "multer";
import { ingestFile, isSupported } from "../services/documentProcessor.js";
import { vectorStore } from "../services/vectorStore.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

export const documentsRouter = Router();

documentsRouter.get("/", (_req, res) => {
  res.json(vectorStore.listDocuments());
});

documentsRouter.post("/", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file provided." });
    }
    if (!isSupported(file.originalname)) {
      return res.status(415).json({
        error: "Unsupported file type. Upload a PDF, TXT, MD, CSV or JSON file.",
      });
    }
    const meta = await ingestFile(file.originalname, file.buffer);
    res.status(201).json(meta);
  } catch (err) {
    console.error("Upload failed:", err);
    const message = err instanceof Error ? err.message : "Ingestion failed.";
    res.status(500).json({ error: message });
  }
});

documentsRouter.delete("/:id", (req, res) => {
  const removed = vectorStore.removeDocument(req.params.id);
  if (!removed) return res.status(404).json({ error: "Document not found." });
  res.status(204).end();
});
