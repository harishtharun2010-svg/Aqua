import { AppSettings, ChatSession, Message } from "../types";

const SESSIONS_KEY = "free_ai_chat_sessions_v1";
const ACTIVE_SESSION_ID_KEY = "free_ai_chat_active_session_id_v1";
const SETTINGS_KEY = "free_ai_chat_settings_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  defaultModel: "slothasf-v3.5-ultra",
  useSearchByDefault: false,
  defaultThinkingLevel: "OFF",
  soundEffects: false,
  codeLineNumbers: true,
  streamSpeed: "normal",
  adaptiveReasoningEnabled: true,
};

export function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn("Failed to load chat sessions from localStorage:", e);
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.warn("Failed to save chat sessions to localStorage:", e);
  }
}

export function loadActiveSessionId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_SESSION_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveSessionId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_SESSION_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_SESSION_ID_KEY);
    }
  } catch (e) {
    console.warn("Failed to save active session id:", e);
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn("Failed to save settings:", e);
  }
}

export function createNewSession(personaId = "default", initialModel = "slothasf-v3.5-ultra"): ChatSession {
  const now = Date.now();
  return {
    id: `chat_${now}_${Math.random().toString(36).slice(2, 9)}`,
    title: "New Conversation",
    createdAt: now,
    updatedAt: now,
    messages: [],
    model: initialModel,
    personaId,
  };
}

export function exportChatAsMarkdown(session: ChatSession): void {
  const dateStr = new Date(session.createdAt).toLocaleDateString();
  let md = `# ${session.title}\n\n*Created on: ${dateStr}*\n*Model: ${session.model}*\n\n---\n\n`;

  for (const msg of session.messages) {
    const sender = msg.role === "user" ? "### 👤 User" : "### 🤖 AI Assistant";
    const time = new Date(msg.timestamp).toLocaleTimeString();
    md += `${sender} (${time})\n\n${msg.content}\n\n`;

    if (msg.groundingSources && msg.groundingSources.length > 0) {
      md += `**Sources:**\n`;
      for (const src of msg.groundingSources) {
        md += `- [${src.title || src.uri}](${src.uri})\n`;
      }
      md += `\n`;
    }
    md += `---\n\n`;
  }

  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${session.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportChatAsJson(session: ChatSession): void {
  const data = JSON.stringify(session, null, 2);
  const blob = new Blob([data], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${session.title.toLowerCase().replace(/[^a-z0-9]/g, "_")}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAllSessionsAsJson(sessions: ChatSession[]): void {
  const payload = {
    version: "slothasf-v1",
    exportedAt: new Date().toISOString(),
    sessionCount: sessions.length,
    sessions,
  };
  const data = JSON.stringify(payload, null, 2);
  const blob = new Blob([data], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `slothasf_conversations_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importSessionsFromJson(jsonString: string): {
  success: boolean;
  importedSessions: ChatSession[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonString);
    let candidateSessions: any[] = [];

    if (Array.isArray(parsed)) {
      candidateSessions = parsed;
    } else if (parsed && Array.isArray(parsed.sessions)) {
      candidateSessions = parsed.sessions;
    } else if (parsed && parsed.id && parsed.messages) {
      candidateSessions = [parsed];
    } else {
      return { success: false, importedSessions: [], error: "Unrecognized chat backup JSON structure." };
    }

    const validSessions: ChatSession[] = candidateSessions
      .filter((s) => s && typeof s.id === "string" && Array.isArray(s.messages))
      .map((s) => ({
        id: s.id,
        title: s.title || "Restored Conversation",
        createdAt: s.createdAt || Date.now(),
        updatedAt: s.updatedAt || Date.now(),
        messages: s.messages || [],
        model: s.model || "slothasf-v3.5-ultra",
        isPinned: !!s.isPinned,
        systemInstruction: s.systemInstruction,
        personaId: s.personaId,
      }));

    if (validSessions.length === 0) {
      return { success: false, importedSessions: [], error: "No valid conversations found in file." };
    }

    return { success: true, importedSessions: validSessions };
  } catch (err: any) {
    return { success: false, importedSessions: [], error: err.message || "Invalid JSON file syntax." };
  }
}

export function groupSessionsByDate(sessions: ChatSession[]): { [key: string]: ChatSession[] } {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;
  const sevenDaysStart = todayStart - 7 * 86400000;
  const thirtyDaysStart = todayStart - 30 * 86400000;

  const groups: { [key: string]: ChatSession[] } = {
    Pinned: [],
    Today: [],
    Yesterday: [],
    "Previous 7 Days": [],
    "Previous 30 Days": [],
    Older: [],
  };

  const sorted = [...sessions].sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));

  for (const session of sorted) {
    if (session.isPinned) {
      groups.Pinned.push(session);
      continue;
    }

    const t = session.updatedAt || session.createdAt;
    if (t >= todayStart) {
      groups.Today.push(session);
    } else if (t >= yesterdayStart) {
      groups.Yesterday.push(session);
    } else if (t >= sevenDaysStart) {
      groups["Previous 7 Days"].push(session);
    } else if (t >= thirtyDaysStart) {
      groups["Previous 30 Days"].push(session);
    } else {
      groups.Older.push(session);
    }
  }

  // Remove empty groups
  const filtered: { [key: string]: ChatSession[] } = {};
  for (const [key, list] of Object.entries(groups)) {
    if (list.length > 0) {
      filtered[key] = list;
    }
  }

  return filtered;
}
