/** Pure helpers for the starter's demo list. Replace with the idea's own data logic (and tests). */
export type Note = { id: string; text: string; at: number };

export function addNote(list: Note[], text: string, id: string, at = Date.now()): Note[] {
  const clean = text.trim().slice(0, 280);
  if (!clean) return list;
  return [{ id, text: clean, at }, ...list];
}

export function removeNote(list: Note[], id: string): Note[] {
  return list.filter((n) => n.id !== id);
}
