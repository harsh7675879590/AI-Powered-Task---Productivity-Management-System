import ApiError from '../utils/ApiError.js';

const hasKey = () => Boolean(process.env.AI_API_KEY);

// ---------- Real provider: Google Gemini REST API ----------
async function callGemini(prompt) {
  const model = process.env.AI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.AI_API_KEY, // key stays server-side
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.5 },
      }),
      signal: controller.signal,
    });

    if (!res.ok) throw new ApiError(502, `AI provider error (${res.status})`);

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new ApiError(502, 'AI provider returned an empty response');
    return JSON.parse(text);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') throw new ApiError(504, 'AI request timed out');
    throw new ApiError(502, 'Failed to get a valid AI response');
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Mock provider (used when AI_API_KEY is not set) ----------
const mockDescribe = (title, category) => ({
  description:
    `[Mock AI] Plan and complete "${title}"${category ? ` (${category})` : ''}. ` +
    `Define the expected outcome, gather the required resources, work in focused sessions, and review the result before marking it done.`,
});

const mockBreakdown = (title) => ({
  steps: [
    `Clarify the goal and success criteria for "${title}"`,
    'List the resources, tools, or references needed',
    'Break the core work into small, time-boxed sessions',
    'Complete the primary implementation and note blockers',
    'Review the result against requirements and fix gaps',
    'Mark the task done and record key takeaways',
  ],
});

// ---------- Public API ----------
export async function generateDescription(title, category) {
  if (!hasKey()) return { ...mockDescribe(title, category), source: 'mock' };

  const result = await callGemini(
    `You are a productivity assistant. Write a clear 2-3 sentence description for the task "${title}"` +
      (category ? ` in the category "${category}"` : '') +
      `. Respond only as JSON: {"description": "..."}`
  );
  if (typeof result.description !== 'string') throw new ApiError(502, 'Unexpected AI response');
  return { description: result.description.trim(), source: 'gemini' };
}

export async function generateBreakdown(title, description) {
  if (!hasKey()) return { ...mockBreakdown(title), source: 'mock' };

  const result = await callGemini(
    `Break the task "${title}"` +
      (description ? ` (details: ${description})` : '') +
      ` into 4 to 6 short, actionable steps. Respond only as JSON: {"steps": ["...", "..."]}`
  );
  if (!Array.isArray(result.steps)) throw new ApiError(502, 'Unexpected AI response');
  const steps = result.steps.filter((s) => typeof s === 'string').slice(0, 8);
  return { steps, source: 'gemini' };
}
