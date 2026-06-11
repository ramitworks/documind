export interface DocumentMeta {
  id: string;
  name: string;
  chunkCount: number;
  charCount: number;
  uploadedAt: string;
}

export interface Source {
  ref: number;
  docName: string;
  chunkIndex: number;
  score: number;
  text: string;
}

export interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  sources?: Source[];
  streaming?: boolean;
  error?: boolean;
}
