import type { DocumentMeta } from "../types";

interface Props {
  documents: DocumentMeta[];
  onDelete: (id: string) => void;
}

export default function DocumentList({ documents, onDelete }: Props) {
  if (documents.length === 0) {
    return <p className="doc-empty">No documents yet — upload one to begin.</p>;
  }

  return (
    <ul className="doc-list">
      {documents.map((doc) => (
        <li key={doc.id} className="doc-item">
          <span className="doc-icon">📄</span>
          <div className="doc-info">
            <span className="doc-name" title={doc.name}>
              {doc.name}
            </span>
            <small>
              {doc.chunkCount} chunks · {formatSize(doc.charCount)}
            </small>
          </div>
          <button
            className="doc-delete"
            title={`Remove ${doc.name}`}
            onClick={() => onDelete(doc.id)}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

function formatSize(chars: number): string {
  if (chars < 1000) return `${chars} chars`;
  return `${(chars / 1000).toFixed(1)}k chars`;
}
