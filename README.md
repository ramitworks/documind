# DocuMind — Chat with your documents

A full-stack **Retrieval-Augmented Generation (RAG)** application: upload PDFs or text files, then ask questions in natural language and get streamed AI answers **with inline citations** pointing back to the exact passages they came from.

Built with **React 18 + TypeScript** on the front end and **Node.js + Express + TypeScript** on the back end, powered entirely by the **free tier of the Google Gemini API** — no subscription, no credit card, no paid vector database.

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini%20API-free%20tier-8e75ff)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- 📄 **Multi-format ingestion** — PDF, TXT, Markdown, CSV and JSON, via drag-and-drop or file picker
- 🧠 **Full RAG pipeline built from scratch** — boundary-aware text chunking with overlap, Gemini embeddings (`RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY` task types), and cosine-similarity retrieval
- ⚡ **Token-by-token streaming** — answers stream over Server-Sent Events, parsed client-side from a `fetch` reader (POST-based SSE)
- 🔍 **Verifiable answers** — every response carries numbered citations; click a source chip to read the exact retrieved passage and its relevance score
- 💬 **Conversational memory** — follow-up questions keep the chat history in context
- 🗂 **Zero external infrastructure** — a file-backed in-memory vector store (unit-normalized embeddings, dot-product search); no Pinecone, no Postgres, nothing to provision
- 🛡 **Grounded by design** — the system prompt forbids answering outside the retrieved context, so the model says "I couldn't find it" instead of hallucinating

## Architecture

```mermaid
flowchart LR
    subgraph Client ["React + Vite (TypeScript)"]
        UI[Upload zone / Chat UI] --> SSE[SSE stream parser]
    end

    subgraph Server ["Node + Express (TypeScript)"]
        API[REST API] --> CH[Chunker<br/>1200 chars, 200 overlap]
        CH --> EMB[Gemini Embeddings]
        EMB --> VS[(File-backed<br/>vector store)]
        API --> Q[Query embedding] --> VS
        VS -->|top-k chunks| LLM[Gemini 2.5 Flash<br/>streamed, cited answer]
    end

    UI -->|multipart upload| API
    LLM -->|Server-Sent Events| SSE
```

**Ask flow:** question → embedded with `RETRIEVAL_QUERY` task type → dot-product search over normalized chunk vectors → top-k passages above a similarity threshold → numbered context blocks injected into the prompt → Gemini streams an answer citing `[n]` → the UI maps each citation back to the retrieved passage.

## Getting started

### 1. Get a free Gemini API key

Grab one at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) — Google's free tier requires no credit card and is plenty for this app (both embeddings and chat).

### 2. Install & configure

```bash
git clone https://github.com/<your-username>/documind.git
cd documind
npm install

# configure the API key
cp server/.env.example server/.env
# then edit server/.env and paste your key
```

### 3. Run

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5174

Upload a document, then ask away.

## API

| Method   | Endpoint             | Description                                            |
| -------- | -------------------- | ------------------------------------------------------ |
| `GET`    | `/api/documents`     | List indexed documents                                 |
| `POST`   | `/api/documents`     | Upload & index a file (multipart `file`)               |
| `DELETE` | `/api/documents/:id` | Remove a document and its chunks                       |
| `POST`   | `/api/chat`          | Ask a question — responds with an SSE stream           |
| `GET`    | `/api/health`        | Health check                                           |

**SSE events on `/api/chat`:** `sources` (retrieved chunks, sent first) → `token` (answer text, incremental) → `done` \| `error`.

## Project structure

```
documind/
├── client/                  # React 18 + Vite + TypeScript
│   └── src/
│       ├── api.ts           # REST + POST-based SSE stream parsing
│       ├── App.tsx          # State orchestration
│       └── components/      # UploadZone, DocumentList, ChatWindow, MessageBubble
└── server/                  # Node + Express + TypeScript
    └── src/
        ├── routes/          # documents (upload/list/delete), chat (SSE)
        └── services/
            ├── chunker.ts            # boundary-aware overlapping chunks
            ├── gemini.ts             # embeddings + streamed generation
            ├── vectorStore.ts        # file-backed cosine-similarity store
            └── documentProcessor.ts  # PDF/text extraction → ingest pipeline
```

## Design decisions

- **Hand-rolled vector store instead of a vector DB** — for personal-scale corpora, a normalized in-memory array with dot-product search is faster than a network hop, free, and shows the math isn't magic. Swapping in pgvector/Pinecone is a one-file change (`vectorStore.ts`).
- **No LangChain** — the pipeline is ~300 lines of explicit, debuggable code. Frameworks hide exactly the parts worth understanding.
- **POST-based SSE over WebSockets** — chat is a request/response stream, not bidirectional; SSE keeps the server stateless and the client trivial.
- **Embedding task types** — documents are embedded as `RETRIEVAL_DOCUMENT` and queries as `RETRIEVAL_QUERY`, which measurably improves retrieval quality versus untyped embeddings.

## Roadmap

- [ ] Multi-collection support (separate workspaces per project)
- [ ] DOCX ingestion
- [ ] Hybrid retrieval (BM25 + embeddings) with reciprocal-rank fusion
- [ ] Evaluation harness for retrieval quality
- [ ] Docker compose setup

## License

[MIT](LICENSE)
