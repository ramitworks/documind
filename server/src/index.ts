import express from "express";
import cors from "cors";
import { assertApiKey, config } from "./config.js";
import { documentsRouter } from "./routes/documents.js";
import { chatRouter } from "./routes/chat.js";

assertApiKey();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/documents", documentsRouter);
app.use("/api/chat", chatRouter);

app.listen(config.port, () => {
  console.log(`DocuMind API listening on http://localhost:${config.port}`);
});
