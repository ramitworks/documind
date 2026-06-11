import { useCallback, useEffect, useState } from "react";
import { deleteDocument, fetchDocuments, streamChat, uploadDocument } from "./api";
import type { DocumentMeta, Message } from "./types";
import UploadZone from "./components/UploadZone";
import DocumentList from "./components/DocumentList";
import ChatWindow from "./components/ChatWindow";

export default function App() {
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [uploading, setUploading] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    fetchDocuments()
      .then(setDocuments)
      .catch(() => setBanner("Could not reach the API. Is the server running?"));
  }, []);

  const showBanner = (text: string) => {
    setBanner(text);
    window.setTimeout(() => setBanner(null), 5000);
  };

  const handleUpload = useCallback(async (files: FileList | File[]) => {
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const meta = await uploadDocument(file);
        setDocuments((docs) => [...docs, meta]);
      }
    } catch (err) {
      showBanner(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    await deleteDocument(id).catch(() => showBanner("Delete failed"));
    setDocuments((docs) => docs.filter((d) => d.id !== id));
  }, []);

  const handleAsk = useCallback(
    async (question: string) => {
      const history = messages
        .filter((m) => !m.error)
        .map((m) => ({ role: m.role, text: m.text }));

      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        text: question,
      };
      const modelMsg: Message = {
        id: crypto.randomUUID(),
        role: "model",
        text: "",
        sources: [],
        streaming: true,
      };
      setMessages((prev) => [...prev, userMsg, modelMsg]);
      setThinking(true);

      const patchModelMsg = (patch: (m: Message) => Message) =>
        setMessages((prev) =>
          prev.map((m) => (m.id === modelMsg.id ? patch(m) : m))
        );

      try {
        await streamChat(question, history, {
          onSources: (sources) => patchModelMsg((m) => ({ ...m, sources })),
          onToken: (text) =>
            patchModelMsg((m) => ({ ...m, text: m.text + text })),
          onError: (error) =>
            patchModelMsg((m) => ({
              ...m,
              text: m.text || error,
              error: true,
            })),
        });
      } finally {
        patchModelMsg((m) => ({ ...m, streaming: false }));
        setThinking(false);
      }
    },
    [messages]
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">◈</span>
          <div>
            <h1>DocuMind</h1>
            <p>Chat with your documents</p>
          </div>
        </div>
        <UploadZone onUpload={handleUpload} uploading={uploading} />
        <DocumentList documents={documents} onDelete={handleDelete} />
        <footer className="sidebar-footer">
          Powered by Gemini · free tier
        </footer>
      </aside>

      <main className="chat-area">
        {banner && <div className="banner">{banner}</div>}
        <ChatWindow
          messages={messages}
          thinking={thinking}
          hasDocuments={documents.length > 0}
          onAsk={handleAsk}
        />
      </main>
    </div>
  );
}
