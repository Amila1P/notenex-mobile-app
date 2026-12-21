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
