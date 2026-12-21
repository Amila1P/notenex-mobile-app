import apiClient from "./apiClient";

export interface GeneratedNote {
  title: string;
  content: string;
}

export interface NoteSummary {
  summary: string;
  keyPoints: string[];
}

// Generate Note
export const generateNoteWithAI = async (
  prompt: string,
): Promise<GeneratedNote> => {
  const response = await apiClient.post("/ai/generate-note", { prompt });
  return response.data;
};

// Summarize
export const summarizeNoteWithAI = async (
  title: string,
  content: string,
): Promise<NoteSummary> => {
  const response = await apiClient.post("/ai/summarize", { title, content });
  return response.data;
};

// Polish
export type PolishTone = "professional" | "casual" | "concise";

export interface PolishedNote {
  polishedContent: string;
  changes: string[];
}

export const polishNoteWithAI = async (
  content: string,
  tone: PolishTone,
): Promise<PolishedNote> => {
  const response = await apiClient.post("/ai/polish", { content, tone });
  return response.data;
};

// Resource Upload and Ask
export interface UploadedResource {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface ResourceUploadResponse {
  resources: UploadedResource[];
  message: string;
}

export interface ResourceAskResponse {
  noteTitle: string;
  answer: string;
  referencedFiles: string[];
}

export interface ResourceChatTurn {
  role: "user" | "assistant";
  text: string;
}

export const uploadResourcesWithAI = async (
  files: { uri: string; name: string; mimeType?: string }[],
): Promise<ResourceUploadResponse> => {
  const formData = new FormData();

  files.forEach((file, idx) => {
    formData.append("files", {
      uri: file.uri,
      name: file.name || `resource-${idx + 1}`,
      type: file.mimeType || "application/octet-stream",
    } as any);
  });

  const response = await apiClient.post("/ai/resources/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
    transformRequest: (data) => data,
  });

  return response.data;
};

export const askResourcesWithAI = async (
  resourceIds: string[],
  question: string,
  history: ResourceChatTurn[],
): Promise<ResourceAskResponse> => {
  const response = await apiClient.post(
    "/ai/resources/ask",
    { resourceIds, question, history },
    { timeout: 60000 },
  );
  return response.data;
};
