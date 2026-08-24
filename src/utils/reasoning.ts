import { ReasoningFeedback, ReasoningProfile } from "../types";

const LOCAL_REASONING_PROFILE_KEY = "slothasf_reasoning_profile_v1";
const CLIENT_SESSION_ID_KEY = "slothasf_client_session_id_v1";

export function getClientSessionId(): string {
  try {
    let id = localStorage.getItem(CLIENT_SESSION_ID_KEY);
    if (!id) {
      id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CLIENT_SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return "default-session";
  }
}

export const POSITIVE_FEEDBACK_TAGS = [
  "Accurate step-by-step logic",
  "Clean code structure",
  "Optimal explanation depth",
  "Great real-world examples",
  "Direct to the point",
  "Helpful edge-case awareness",
];

export const NEGATIVE_FEEDBACK_TAGS = [
  "Too verbose / unnecessary fluff",
  "Lacked depth / too shallow",
  "Incomplete code / missing pieces",
  "Flawed logic or math",
  "Ignored prompt constraint",
  "Too complex / hard to follow",
];

export const DEFAULT_CLIENT_REASONING_PROFILE: ReasoningProfile = {
  totalSignals: 4,
  positiveCount: 4,
  negativeCount: 0,
  alignmentScore: 100,
  reasoningPace: "balanced",
  codeStrictness: "standard",
  stepByStepDeduction: true,
  continuousLearningActive: true,
  learnedRules: [
    "Prioritize complete, working, production-grade implementations without leaving placeholder comments.",
    "State solutions and core findings directly before providing step-by-step rationales.",
    "When providing code, include clear TypeScript interfaces and type safety.",
    "For complex algorithmic or mathematical queries, lay out explicit deductive derivations.",
  ],
  topFeedbackTags: [
    { tag: "Clean code structure", count: 3 },
    { tag: "Accurate step-by-step logic", count: 2 },
    { tag: "Optimal explanation depth", count: 2 },
  ],
  lastUpdated: Date.now(),
};

export function loadCachedReasoningProfile(): ReasoningProfile {
  try {
    const raw = localStorage.getItem(LOCAL_REASONING_PROFILE_KEY);
    if (!raw) return DEFAULT_CLIENT_REASONING_PROFILE;
    return { ...DEFAULT_CLIENT_REASONING_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CLIENT_REASONING_PROFILE;
  }
}

export function saveCachedReasoningProfile(profile: ReasoningProfile): void {
  try {
    localStorage.setItem(LOCAL_REASONING_PROFILE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.warn("Failed to cache reasoning profile in localStorage:", e);
  }
}

export async function fetchServerReasoningProfile(): Promise<ReasoningProfile> {
  try {
    const res = await fetch("/api/reasoning/profile", {
      headers: { "x-session-id": getClientSessionId() },
    });
    if (!res.ok) throw new Error("Failed to fetch profile from server");
    const data = await res.json();
    if (data.profile) {
      saveCachedReasoningProfile(data.profile);
      return data.profile;
    }
  } catch (err) {
    console.warn("Using cached reasoning profile:", err);
  }
  return loadCachedReasoningProfile();
}

export async function submitReasoningFeedback(
  feedback: ReasoningFeedback
): Promise<ReasoningProfile> {
  try {
    const res = await fetch("/api/reasoning/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-session-id": getClientSessionId(),
      },
      body: JSON.stringify(feedback),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.profile) {
        saveCachedReasoningProfile(data.profile);
        return data.profile;
      }
    }
  } catch (err) {
    console.warn("Failed to send feedback to server, updating locally:", err);
  }

  // Local fallback update
  const current = loadCachedReasoningProfile();
  const updated: ReasoningProfile = {
    ...current,
    totalSignals: current.totalSignals + 1,
    positiveCount:
      feedback.rating === "positive"
        ? current.positiveCount + 1
        : current.positiveCount,
    negativeCount:
      feedback.rating === "negative"
        ? current.negativeCount + 1
        : current.negativeCount,
    lastUpdated: Date.now(),
  };
  const ratio = (updated.positiveCount / updated.totalSignals) * 100;
  updated.alignmentScore = Math.min(100, Math.max(0, Math.round(ratio)));

  for (const tag of feedback.tags) {
    const item = updated.topFeedbackTags.find((t) => t.tag === tag);
    if (item) item.count += 1;
    else updated.topFeedbackTags.push({ tag, count: 1 });
  }

  if (feedback.note && feedback.note.trim().length > 5) {
    const customRule = `User feedback: ${feedback.note.trim()}`;
    if (!updated.learnedRules.includes(customRule)) {
      updated.learnedRules.push(customRule);
    }
  }

  saveCachedReasoningProfile(updated);
  return updated;
}

export async function updateReasoningSettings(
  updates: Partial<ReasoningProfile>
): Promise<ReasoningProfile> {
  try {
    const res = await fetch("/api/reasoning/profile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-session-id": getClientSessionId(),
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.profile) {
        saveCachedReasoningProfile(data.profile);
        return data.profile;
      }
    }
  } catch (err) {
    console.warn("Failed to update profile on server:", err);
  }

  const current = loadCachedReasoningProfile();
  const merged = { ...current, ...updates, lastUpdated: Date.now() };
  saveCachedReasoningProfile(merged);
  return merged;
}

export async function addReasoningRule(rule: string): Promise<ReasoningProfile> {
  try {
    const res = await fetch("/api/reasoning/rules", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-session-id": getClientSessionId(),
      },
      body: JSON.stringify({ rule }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.profile) {
        saveCachedReasoningProfile(data.profile);
        return data.profile;
      }
    }
  } catch (err) {
    console.warn("Failed to add rule on server:", err);
  }

  const current = loadCachedReasoningProfile();
  if (!current.learnedRules.includes(rule.trim())) {
    current.learnedRules.push(rule.trim());
    current.lastUpdated = Date.now();
    saveCachedReasoningProfile(current);
  }
  return current;
}

export async function deleteReasoningRule(index: number): Promise<ReasoningProfile> {
  try {
    const res = await fetch(`/api/reasoning/rules/${index}`, {
      method: "DELETE",
      headers: { "x-session-id": getClientSessionId() },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.profile) {
        saveCachedReasoningProfile(data.profile);
        return data.profile;
      }
    }
  } catch (err) {
    console.warn("Failed to delete rule on server:", err);
  }

  const current = loadCachedReasoningProfile();
  current.learnedRules.splice(index, 1);
  current.lastUpdated = Date.now();
  saveCachedReasoningProfile(current);
  return current;
}
