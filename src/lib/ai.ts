/** Browser side of the AI route. Returns null when AI is off, so the UI can fall back. */
export async function askAi(prompt: string): Promise<string | null> {
  try {
    const res = await fetch("/api/ai/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return data.text ?? null;
  } catch {
    return null;
  }
}
