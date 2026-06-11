import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Message } from "../types";
import MessageBubble from "./MessageBubble";

interface Props {
  messages: Message[];
  thinking: boolean;
  hasDocuments: boolean;
  onAsk: (question: string) => void;
}

const SUGGESTIONS = [
  "Summarize this document in 5 bullet points",
  "What are the key dates and deadlines mentioned?",
  "Explain the main argument in simple terms",
];

export default function ChatWindow({ messages, thinking, hasDocuments, onAsk }: Props) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || thinking) return;
    setInput("");
    onAsk(question);
  };

  return (
    <div className="chat-window">
      <div className="messages" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="empty-state">
            <h2>Ask anything about your documents</h2>
            <p>
              {hasDocuments
                ? "Your documents are indexed. Every answer cites the exact passages it came from."
                : "Start by uploading a PDF or text file in the sidebar."}
            </p>
            {hasDocuments && (
              <div className="suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => onAsk(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
      </div>

      <form className="composer" onSubmit={submit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            hasDocuments
              ? "Ask a question about your documents…"
              : "Upload a document first…"
          }
          disabled={!hasDocuments || thinking}
        />
        <button type="submit" disabled={!input.trim() || thinking}>
          {thinking ? <span className="spinner" /> : "Send"}
        </button>
      </form>
    </div>
  );
}
