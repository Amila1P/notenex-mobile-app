import apiClient from "./apiClient";

export interface GeneratedNote {
  title: string;
  content: string;
}

export const generateNoteWithAI = async (
  prompt: string,
): Promise<GeneratedNote> => {
  const response = await apiClient.post("/ai/generate-note", { prompt });
  return response.data;
};
