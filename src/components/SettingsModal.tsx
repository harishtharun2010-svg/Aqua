import { useState, useEffect, useRef } from "react";
import {
  X,
  Bot,
  Sliders,
  Database,
  Moon,
  Sun,
  Check,
  Trash2,
  BrainCircuit,
  Plus,
  Sparkles,
  RotateCcw,
  Zap,
  Download,
  Upload,
  FileText,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { AppSettings, ChatSession, ReasoningProfile } from "../types";
import { PRESET_PERSONAS } from "../data/personas";
import {
  loadCachedReasoningProfile,
  fetchServerReasoningProfile,
  updateReasoningSettings,
  addReasoningRule,
  deleteReasoningRule,
} from "../utils/reasoning";
import { exportAllSessionsAsJson, importSessionsFromJson } from "../utils/storage";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  sessions: ChatSession[];
  onClearAllData: () => void;
  onImportSessions?: (imported: ChatSession[]) => void;
  currentSystemInstruction: string;
  onUpdateSystemInstruction: (inst: string) => void;
  activePersonaId: string;
  onSelectPersona: (personaId: string) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  sessions,
  onClearAllData,
  onImportSessions,
  currentSystemInstruction,
  onUpdateSystemInstruction,
  activePersonaId,
  onSelectPersona,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<
    "persona" | "reasoning" | "model" | "storage"
  >("reasoning");
  const [customPrompt, setCustomPrompt] = useState(currentSystemInstruction);
  const [confirmClear, setConfirmClear] = useState(false);
  const [reasoningProfile, setReasoningProfile] = useState<ReasoningProfile>(
    loadCachedReasoningProfile()
  );
  const [newRuleInput, setNewRuleInput] = useState("");
  const [ruleSavedNotice, setRuleSavedNotice] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchServerReasoningProfile().then((p) => {
        if (p) setReasoningProfile(p);
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const totalMessages = sessions.reduce((acc, s) => acc + s.messages.length, 0);

  const handleSaveCustomPersona = () => {
    onUpdateSystemInstruction(customPrompt);
  };

  const handleAddRule = async () => {
    if (!newRuleInput.trim()) return;
    const updated = await addReasoningRule(newRuleInput.trim());
    setReasoningProfile(updated);
    setNewRuleInput("");
    setRuleSavedNotice(true);
    setTimeout(() => setRuleSavedNotice(false), 2000);
  };

  const handleDeleteRule = async (index: number) => {
    const updated = await deleteReasoningRule(index);
    setReasoningProfile(updated);
  };

  const handleToggleContinuousLearning = async () => {
    const nextState = !reasoningProfile.continuousLearningActive;
    const updated = await updateReasoningSettings({
      continuousLearningActive: nextState,
    });
    setReasoningProfile(updated);
  };

  const handleUpdatePace = async (pace: "concise" | "balanced" | "deep") => {
    const updated = await updateReasoningSettings({ reasoningPace: pace });
    setReasoningProfile(updated);
  };

  const handleUpdateCodeStrictness = async (
    codeStrictness: "minimal" | "standard" | "exhaustive"
  ) => {
    const updated = await updateReasoningSettings({ codeStrictness });
    setReasoningProfile(updated);
  };

  const handleToggleStepByStep = async () => {
    const updated = await updateReasoningSettings({
      stepByStepDeduction: !reasoningProfile.stepByStepDeduction,
    });
    setReasoningProfile(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        id="settings-dialog-card"
        className="w-full max-w-2xl rounded-3xl bg-[#091325] border border-sky-500/30 shadow-2xl overflow-hidden flex flex-col max-h-[88vh] text-slate-100 backdrop-blur-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-sky-950/80">
          <div className="flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-sky-400" />
            <h2 className="font-bold text-base text-slate-100">
              Cognitive Engine & Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#0c1830] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-sky-950/80 px-6 pt-2 gap-4 text-xs font-semibold overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab("reasoning")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === "reasoning"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            Adaptive Reasoning Memory
          </button>
          <button
            onClick={() => setActiveTab("persona")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === "persona"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Bot className="w-4 h-4" />
            AI Persona
          </button>
          <button
            onClick={() => setActiveTab("model")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === "model"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Sliders className="w-4 h-4" />
            Model & Parameters
          </button>
          <button
            onClick={() => setActiveTab("storage")}
            className={`pb-3 border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === "storage"
                ? "border-sky-400 text-sky-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Database className="w-4 h-4" />
            Data & Storage
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-300">
          {/* TAB 0: Adaptive Reasoning */}
          {activeTab === "reasoning" && (
            <div className="space-y-5">
              {/* Telemetry Overview Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0c1c38] to-[#081224] border border-sky-500/30 space-y-3 shadow-lg shadow-sky-950/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                    <span className="font-semibold text-slate-100 text-sm">
                      Slothasf Continuous Cognitive Calibration
                    </span>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/40 font-mono font-medium">
                    {reasoningProfile.totalSignals} Signals Collected
                  </span>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Slothasf AI continuously analyzes your ratings, critiques, and
                  conversational preferences to calibrate reasoning depth,
                  proof rigor, and code style in real time.
                </p>

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="p-2.5 rounded-xl bg-[#060d1b] border border-sky-950/80 text-center">
                    <div className="text-lg font-bold text-cyan-400 font-mono">
                      {reasoningProfile.alignmentScore}%
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">
                      Alignment Score
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#060d1b] border border-sky-950/80 text-center">
                    <div className="text-lg font-bold text-sky-400 font-mono">
                      {reasoningProfile.positiveCount}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">
                      Validated Strengths
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#060d1b] border border-sky-950/80 text-center">
                    <div className="text-lg font-bold text-rose-400 font-mono">
                      {reasoningProfile.negativeCount}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">
                      Calibrated Critiques
                    </div>
                  </div>
                </div>
              </div>

              {/* Continuous Learning Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0c1830] border border-sky-950/80">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-100 flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Real-Time Feedback Adaptation Loop</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Automatically synthesize new reasoning constraints from 👍 /
                    👎 feedback
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleContinuousLearning}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    reasoningProfile.continuousLearningActive
                      ? "bg-sky-500"
                      : "bg-slate-800"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      reasoningProfile.continuousLearningActive
                        ? "translate-x-6"
                        : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Cognitive Pace / Reasoning Depth Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Target Reasoning Depth & Pace
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: "concise",
                      label: "Concise",
                      desc: "Direct bullet points, compact density",
                    },
                    {
                      id: "balanced",
                      label: "Balanced",
                      desc: "Structured context & clean explanations",
                    },
                    {
                      id: "deep",
                      label: "Deep Derivation",
                      desc: "Full proofs, first principles & edge cases",
                    },
                  ].map((item) => {
                    const isSelected = reasoningProfile.reasoningPace === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          handleUpdatePace(item.id as "concise" | "balanced" | "deep")
                        }
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "bg-sky-500/20 border-sky-400 text-sky-200 shadow-sm shadow-sky-500/10"
                            : "bg-[#0c1830] border-sky-950/80 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <div className="font-semibold text-xs text-slate-100 flex items-center justify-between">
                          <span>{item.label}</span>
                          {isSelected && (
                            <Check className="w-3 h-3 text-sky-400" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Code Generation Strictness */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Code Generation Strictness
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: "minimal",
                      label: "Minimal",
                      desc: "Key snippets without boilerplate",
                    },
                    {
                      id: "standard",
                      label: "Standard",
                      desc: "Idiomatic, clean architecture",
                    },
                    {
                      id: "exhaustive",
                      label: "Exhaustive",
                      desc: "Full types, error bounds & unit tests",
                    },
                  ].map((item) => {
                    const isSelected =
                      reasoningProfile.codeStrictness === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          handleUpdateCodeStrictness(
                            item.id as "minimal" | "standard" | "exhaustive"
                          )
                        }
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "bg-sky-500/20 border-sky-400 text-sky-200 shadow-sm shadow-sky-500/10"
                            : "bg-[#0c1830] border-sky-950/80 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <div className="font-semibold text-xs text-slate-100 flex items-center justify-between">
                          <span>{item.label}</span>
                          {isSelected && (
                            <Check className="w-3 h-3 text-sky-400" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                          {item.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step-by-Step Logic Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0c1830] border border-sky-950/80">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-100">
                    Step-by-Step Proofs & Mathematical Derivations
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Always output intermediate mathematical and deductive steps
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={reasoningProfile.stepByStepDeduction}
                  onChange={handleToggleStepByStep}
                  className="w-4 h-4 accent-sky-500 rounded"
                />
              </div>

              {/* Active Learned Rules Bank */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider">
                    Active Learned Reasoning Rules ({reasoningProfile.learnedRules.length})
                  </label>
                  {ruleSavedNotice && (
                    <span className="text-[11px] text-sky-300 font-medium animate-fade-in">
                      Rule Added!
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-sky-950 pr-1">
                  {reasoningProfile.learnedRules.map((rule, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#060d1b] border border-sky-950/80 text-xs text-slate-200 group"
                    >
                      <span className="flex-1 pr-2 leading-relaxed font-mono text-[11px]">
                        {idx + 1}. {rule}
                      </span>
                      <button
                        onClick={() => handleDeleteRule(idx)}
                        title="Delete rule"
                        className="opacity-60 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Custom Rule Input */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newRuleInput}
                    onChange={(e) => setNewRuleInput(e.target.value)}
                    placeholder="Add specific reasoning directive (e.g., 'Use TypeScript strict mode')..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#060d1b] border border-sky-950/80 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/50"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddRule();
                    }}
                  />
                  <button
                    onClick={handleAddRule}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Rule</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: Persona */}
          {activeTab === "persona" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                  Select Preset Persona
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_PERSONAS.map((p) => {
                    const isSelected = activePersonaId === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          onSelectPersona(p.id);
                          setCustomPrompt(p.systemInstruction);
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? "bg-sky-500/20 border-sky-400 text-sky-200 shadow-sm shadow-sky-500/10"
                            : "bg-[#0c1830] border-sky-950/80 hover:bg-[#102040] text-slate-300"
                        }`}
                      >
                        <div className="font-semibold text-xs text-slate-100 flex items-center justify-between">
                          <span>{p.name}</span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-sky-400" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                          {p.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                  Custom System Instructions
                </label>
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Set custom behavior, formatting guidelines, or instructions for the AI..."
                  rows={4}
                  className="w-full p-3 rounded-xl bg-[#060d1b] border border-sky-950/80 text-slate-100 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500 leading-relaxed font-mono"
                />
                <div className="flex justify-end mt-2">
                  <button
                    onClick={handleSaveCustomPersona}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-medium shadow transition-colors"
                  >
                    Apply Instructions
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Model Config */}
          {activeTab === "model" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200 flex items-center justify-between">
                  <span>Default AI Model</span>
                  <span className="text-[10px] text-slate-400 font-mono">Highest → Lowest Power</span>
                </label>
                <select
                  value={settings.defaultModel}
                  onChange={(e) =>
                    onUpdateSettings({ defaultModel: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl bg-[#0c1830] border border-sky-950/80 text-slate-200 text-xs focus:outline-none focus:border-sky-500/50"
                >
                  <option value="slothasf-deepthink-r1">
                    ⚡ Tier 1: Slothasf DeepThink R1 (Max Power • Chain-of-Thought Proofs)
                  </option>
                  <option value="slothasf-v3.5-ultra">
                    ⚡ Tier 2: Slothasf v3.5 Ultra (Flagship Deep Neural Core)
                  </option>
                  <option value="slothasf-coder-pro">
                    ⚡ Tier 3: Slothasf Coder Pro (High Power • Systems Architecture)
                  </option>
                  <option value="slothasf-general-thinking">
                    ⚡ Tier 4: Slothasf General Thinking (Balanced Analytical Core)
                  </option>
                  <option value="slothasf-autonomous-core">
                    ⚡ Tier 5: Slothasf Autonomous Core (Deterministic Offline Pipeline)
                  </option>
                  <option value="slothasf-v3.0-turbo">
                    ⚡ Tier 6: Slothasf v3.0 Turbo (Ultra-Low Latency Streaming)
                  </option>
                </select>
              </div>

              <div className="space-y-2 pt-2">
                <label className="block text-xs font-semibold text-slate-200">
                  Thinking Level (Reasoning Depth)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["OFF", "LOW", "HIGH"] as const).map((level) => (
                    <button
                      key={level}
                      onClick={() =>
                        onUpdateSettings({ defaultThinkingLevel: level })
                      }
                      className={`py-2 rounded-xl border text-center font-medium transition-all ${
                        settings.defaultThinkingLevel === level
                          ? "bg-sky-500/20 border-sky-400 text-sky-200"
                          : "bg-[#0c1830] border-sky-950/80 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {level === "OFF"
                        ? "Auto"
                        : level === "LOW"
                        ? "Fast Reasoning"
                        : "Deep Reasoning"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0c1830] border border-sky-950/80">
                <div>
                  <div className="font-semibold text-slate-200">
                    Always Enable Web Search
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Ground every query with live Google Search results
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.useSearchByDefault}
                  onChange={(e) =>
                    onUpdateSettings({ useSearchByDefault: e.target.checked })
                  }
                  className="w-4 h-4 accent-sky-500 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#0c1830] border border-sky-950/80">
                <div>
                  <div className="font-semibold text-slate-200">
                    Show Code Line Numbers
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Display line numbers in generated code snippets
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.codeLineNumbers}
                  onChange={(e) =>
                    onUpdateSettings({ codeLineNumbers: e.target.checked })
                  }
                  className="w-4 h-4 accent-sky-500 rounded"
                />
              </div>
            </div>
          )}

          {/* TAB 3: Data & Storage */}
          {activeTab === "storage" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#0c1830] border border-sky-950/80 space-y-2">
                <div className="font-semibold text-slate-200">
                  Local Storage Stats
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-[#060d1b] border border-sky-950 text-center">
                    <div className="text-xl font-bold text-sky-400 font-mono">
                      {sessions.length}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Saved Conversations
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#060d1b] border border-sky-950 text-center">
                    <div className="text-xl font-bold text-cyan-400 font-mono">
                      {totalMessages}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Total Messages
                    </div>
                  </div>
                </div>
              </div>

              {/* Export & Import Backup */}
              <div className="p-4 rounded-2xl bg-[#0c1830] border border-sky-950/80 space-y-3">
                <div>
                  <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-cyan-400" />
                    Backup & Data Portability
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Export all your chat sessions into a single JSON backup file, or restore previously exported conversations.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    id="export-all-conversations-btn"
                    type="button"
                    onClick={() => exportAllSessionsAsJson(sessions)}
                    disabled={sessions.length === 0}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-950/70 hover:bg-sky-900 border border-sky-500/40 text-sky-200 text-xs font-semibold disabled:opacity-40 transition-colors shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5 text-sky-400" />
                    <span>Export All Conversations (JSON)</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const content = event.target?.result as string;
                        const res = importSessionsFromJson(content);
                        if (res.success && res.importedSessions.length > 0) {
                          if (onImportSessions) {
                            onImportSessions(res.importedSessions);
                          }
                          setImportStatus(`Successfully restored ${res.importedSessions.length} conversations.`);
                          setImportError(null);
                          setTimeout(() => setImportStatus(null), 4000);
                        } else {
                          setImportError(res.error || "Failed to parse conversations backup.");
                          setImportStatus(null);
                        }
                      };
                      reader.readAsText(file);
                      e.target.value = "";
                    }}
                  />

                  <button
                    id="import-conversations-btn"
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#091224] hover:bg-[#11203d] border border-sky-800/60 text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-slate-400" />
                    <span>Import Backup File</span>
                  </button>
                </div>

                {importStatus && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-800/60 text-emerald-300 text-xs">
                    <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{importStatus}</span>
                  </div>
                )}

                {importError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-900/40 space-y-3">
                <div>
                  <div className="font-semibold text-rose-300 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    Clear All Chat Histories
                  </div>
                  <p className="text-[11px] text-rose-200/70 mt-1 leading-relaxed">
                    Permanently delete all conversations stored locally in your
                    browser. This action cannot be undone.
                  </p>
                </div>
                {confirmClear ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-xs">
                    <span className="text-rose-200 font-medium">Permanently delete all chats?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllData();
                          setConfirmClear(false);
                          onClose();
                        }}
                        className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-sm"
                      >
                        Yes, Delete All
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-3 py-1 rounded-lg bg-[#0c1830] text-slate-300 hover:text-white hover:bg-[#112244]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white font-semibold transition-colors"
                  >
                    Clear All Data
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-sky-950/80 flex justify-end bg-[#060a15]/90">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#0c1830] hover:bg-[#112244] border border-sky-500/30 text-slate-200 text-xs font-semibold transition-colors shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

