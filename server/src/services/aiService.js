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

    if (!res.ok) {
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new ApiError(
          502,
          'Invalid or unauthorized AI API key. Please check AI_API_KEY in server/.env or leave it blank to use Mock AI.'
        );
      }
      throw new ApiError(502, `AI provider error (${res.status}). Please try again later.`);
    }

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
function inferTopic(title = '', category = '') {
  const text = `${title} ${category}`.toLowerCase();
  if (/(api|backend|server|database|mongo|react|bug|test|deploy|code|auth|git)/.test(text)) {
    return 'engineering';
  }
  if (/(design|ui|ux|layout|css|responsive|wireframe|dashboard)/.test(text)) {
    return 'design';
  }
  if (/(study|learn|read|course|docs|research|practice)/.test(text)) {
    return 'learning';
  }
  return 'general';
}

const mockDescribe = (title, category) => {
  const topic = inferTopic(title, category);
  const label = category ? ` (${category})` : '';

  if (topic === 'engineering') {
    return {
      description:
        `[Mock AI] Scope, implement, and verify "${title}"${label}. ` +
        `Confirm edge cases and validation rules, keep changes modular, and test the behavior end to end before marking it done.`,
    };
  }
  if (topic === 'design') {
    return {
      description:
        `[Mock AI] Refine the layout and user experience for "${title}"${label}. ` +
        `Focus on clear visual hierarchy, responsive breakpoints (mobile and desktop), and clean loading/error states.`,
    };
  }
  if (topic === 'learning') {
    return {
      description:
        `[Mock AI] Build practical understanding of "${title}"${label}. ` +
        `Review key documentation, work through a hands-on example, and capture concise notes for future reference.`,
    };
  }
  return {
    description:
      `[Mock AI] Plan and complete "${title}"${label}. ` +
      `Define the expected outcome, gather the required resources, work in focused sessions, and review the result before marking it done.`,
  };
};

const mockBreakdown = (title) => {
  const topic = inferTopic(title);
  if (topic === 'engineering') {
    return {
      steps: [
        `Clarify requirements and edge cases for "${title}"`,
        'Review affected models, routes, or components',
        'Implement core changes with input validation and error handling',
        'Test expected behavior and edge cases locally',
        'Clean up code and update documentation if needed',
      ],
    };
  }
  if (topic === 'design') {
    return {
      steps: [
        `Review user flow and visual goals for "${title}"`,
        'Adjust spacing, typography, and component hierarchy',
        'Verify loading, empty, and error UI states',
        'Test responsiveness at 375px, 768px, and 1280px widths',
      ],
    };
  }
  return {
    steps: [
      `Clarify the goal and success criteria for "${title}"`,
      'Gather the resources, files, or notes needed',
      'Complete the primary work in focused time-boxed blocks',
      'Review the output for gaps and polish',
      'Mark the task done and note key takeaways',
    ],
  };
};

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };

function mockDashboardSuggestions(tasks) {
  const now = new Date();
  const active = tasks.filter((t) => t.status !== 'done');
  const overdue = active.filter((t) => t.deadline && new Date(t.deadline) < now);
  const highPriority = active.filter((t) => t.priority === 'high');
  const inProgress = active.filter((t) => t.status === 'in-progress');
  const withoutSteps = active.filter((t) => !t.subtasks || t.subtasks.length === 0);

  const ranked = [...active].sort((a, b) => {
    const aOverdue = a.deadline && new Date(a.deadline) < now ? 1 : 0;
    const bOverdue = b.deadline && new Date(b.deadline) < now ? 1 : 0;
    if (aOverdue !== bOverdue) return bOverdue - aOverdue;
    if (PRIORITY_WEIGHT[b.priority] !== PRIORITY_WEIGHT[a.priority]) {
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    }
    const aDue = a.deadline ? new Date(a.deadline).getTime() : Infinity;
    const bDue = b.deadline ? new Date(b.deadline).getTime() : Infinity;
    return aDue - bDue;
  });

  const focusTasks = ranked.slice(0, 3).map((t) => {
    let reason = `${t.priority.toUpperCase()} priority`;
    if (t.deadline && new Date(t.deadline) < now) {
      reason = 'Overdue deadline — resolve first to remove bottleneck';
    } else if (t.deadline) {
      reason = `Due ${new Date(t.deadline).toLocaleDateString()} · ${t.priority} priority`;
    } else if (t.status === 'in-progress') {
      reason = 'Already in progress — finish to build momentum';
    }
    return {
      taskId: t._id.toString(),
      title: t.title,
      priority: t.priority,
      category: t.category,
      reason,
    };
  });

  const tips = [];
  if (overdue.length > 0) {
    tips.push(
      `You have ${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}. Clear the quickest overdue item first or adjust unrealistic deadlines.`
    );
  }
  if (inProgress.length > 2) {
    tips.push(
      `You have ${inProgress.length} tasks in progress simultaneously. Finishing 1-2 before starting new work reduces context switching.`
    );
  }
  if (withoutSteps.length > 0) {
    tips.push(
      `${withoutSteps.length} active task${withoutSteps.length > 1 ? 's have' : ' has'} no checklist yet. Use "AI: Break into steps" inside a task to start faster.`
    );
  }
  if (tips.length < 3 && ranked[0]) {
    tips.push(
      `Batch "${ranked[0].category}" tasks into a 45-minute uninterrupted focus block to maximize deep work.`
    );
  }
  if (tips.length < 3) {
    tips.push('Review completed tasks at the end of the day to keep your momentum visible.');
  }

  const summary =
    active.length === 0
      ? 'All caught up! Your active queue is empty — create a new goal or plan tomorrow’s priorities.'
      : `You have ${active.length} active task${active.length > 1 ? 's' : ''} (${highPriority.length} high priority${overdue.length ? `, ${overdue.length} overdue` : ''}). Start with your top focus item below.`;

  return {
    summary,
    focusTasks,
    tips: tips.slice(0, 3),
    source: 'mock',
  };
}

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

export async function generateDashboardSuggestions(tasks) {
  const activeTasks = tasks.filter((t) => t.status !== 'done').slice(0, 20);
  if (!hasKey() || activeTasks.length === 0) {
    return mockDashboardSuggestions(tasks);
  }

  const compact = activeTasks.map((t) => ({
    taskId: t._id.toString(),
    title: t.title,
    priority: t.priority,
    status: t.status,
    category: t.category,
    deadline: t.deadline,
    subtaskCount: t.subtasks?.length || 0,
  }));

  const result = await callGemini(
    `You are a productivity coach. Analyze these active tasks (today is ${new Date().toISOString()}): ${JSON.stringify(
      compact
    )}. Respond ONLY as JSON with keys: ` +
      `{"summary": "1-2 sentence overview", ` +
      `"focusTasks": [{"taskId": "...", "title": "...", "priority": "...", "category": "...", "reason": "short reason"}], ` +
      `"tips": ["tip 1", "tip 2", "tip 3"]}`
  );

  return {
    summary: typeof result.summary === 'string' ? result.summary : 'Prioritize high-impact work first.',
    focusTasks: Array.isArray(result.focusTasks) ? result.focusTasks.slice(0, 3) : [],
    tips: Array.isArray(result.tips) ? result.tips.slice(0, 3) : [],
    source: 'gemini',
  };
}
