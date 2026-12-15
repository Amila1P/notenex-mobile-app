import apiClient from "./apiClient";

export interface Note {
  _id: string;
  title: string;
  content: string;
  isPinned?: boolean;
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// GET /api/notes
export const getNotes = async (): Promise<Note[]> => {
  const response = await apiClient.get("/notes");
  return response.data;
};

// POST /api/notes
export const createNote = async (title: string, content: string) => {
  const response = await apiClient.post("/notes", { title, content });
  return response.data;
};

// PUT /api/notes/:id
export const updateNote = async (
  id: string,
  title: string,
  content: string,
) => {
  const response = await apiClient.put(`/notes/${id}`, { title, content });
  return response.data;
};

// DELETE /api/notes/:id
export const deleteNote = async (id: string) => {
  const response = await apiClient.delete(`/notes/${id}`);
  return response.data;
};

// Archive Note
export const archiveNote = async (id: string) => {
  const response = await apiClient.put(`/notes/archive/${id}`);
  return response.data;
};

// Unarchive Notes
export const unarchiveNote = async (id: string) => {
  const response = await apiClient.put(`/notes/unarchive/${id}`);
  return response.data;
};
