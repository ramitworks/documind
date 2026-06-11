import { useRef, useState, type DragEvent } from "react";

interface Props {
  onUpload: (files: FileList | File[]) => void;
  uploading: boolean;
}

export default function UploadZone({ onUpload, uploading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) onUpload(e.dataTransfer.files);
  };

  return (
    <div
      className={`upload-zone ${dragOver ? "drag-over" : ""} ${uploading ? "busy" : ""}`}
      onClick={() => !uploading && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.md,.markdown,.csv,.json"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onUpload(e.target.files);
          e.target.value = "";
        }}
      />
      {uploading ? (
        <>
          <span className="spinner" />
          <span>Indexing…</span>
        </>
      ) : (
        <>
          <span className="upload-icon">⬆</span>
          <span>
            Drop files here or <u>browse</u>
          </span>
          <small>PDF · TXT · MD · CSV · JSON</small>
        </>
      )}
    </div>
  );
}
