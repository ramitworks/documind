import { useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Message } from "../types";

export default function MessageBubble({ message }: { message: Message }) {
  const [openSource, setOpenSource] = useState<number | null>(null);

  if (message.role === "user") {
    return <div className="bubble user">{message.text}</div>;
  }

  const sources = message.sources ?? [];

  return (
    <div className={`bubble model ${message.error ? "error" : ""}`}>
      {message.text ? (
        <div className="markdown">
          <ReactMarkdown>{message.text}</ReactMarkdown>
        </div>
      ) : (
        message.streaming && <span className="typing">Searching documents…</span>
      )}

      {sources.length > 0 && !message.streaming && (
        <div className="sources">
          <span className="sources-label">Sources</span>
          <div className="source-chips">
            {sources.map((s) => (
              <button
                key={s.ref}
                className={`source-chip ${openSource === s.ref ? "open" : ""}`}
                onClick={() =>
                  setOpenSource(openSource === s.ref ? null : s.ref)
                }
                title={`Relevance ${(s.score * 100).toFixed(0)}%`}
              >
                [{s.ref}] {s.docName}
              </button>
            ))}
          </div>
          {openSource !== null && (
            <blockquote className="source-text">
              {sources.find((s) => s.ref === openSource)?.text}
            </blockquote>
          )}
        </div>
      )}
    </div>
  );
}
