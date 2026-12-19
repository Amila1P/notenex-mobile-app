import apiClient from "./apiClient";

export interface GeneratedNote {
  title: string;
  content: string;
}

export interface NoteSummary {
  summary: string;
  keyPoints: string[];
}

export const generateNoteWithAI = async (
  prompt: string,
): Promise<GeneratedNote> => {
  const response = await apiClient.post("/ai/generate-note", { prompt });
  return response.data;
};

export const summarizeNoteWithAI = async (
  title: string,
  content: string,
): Promise<NoteSummary> => {
  const response = await apiClient.post("/ai/summarize", { title, content });
  return response.data;
};
