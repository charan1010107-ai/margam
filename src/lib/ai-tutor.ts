interface AiTutorOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}

export interface AiTutorResult {
  text: string;
  provider: "groq" | "gemini";
}

/**
 * Calls Groq (primary, ultra-fast) and falls back to Gemini if Groq is
 * unavailable or rate-limited. Returns null if no AI key is configured.
 */
export async function askAiTutor({
  systemPrompt,
  userPrompt,
  maxTokens = 900,
}: AiTutorOptions): Promise<AiTutorResult | null> {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12_000);
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          reasoning_effort: "low",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          max_tokens: maxTokens,
          temperature: 0.3,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) return { text, provider: "groq" };
      }
    } catch {
      // Fall through to Gemini
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15_000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ parts: [{ text: userPrompt }] }],
            generationConfig: {
              maxOutputTokens: maxTokens,
              temperature: 0.3,
            },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const text = data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim();
        if (text) return { text, provider: "gemini" };
      }
    } catch {
      // Return null on fallback failure
    }
  }

  return null;
}
