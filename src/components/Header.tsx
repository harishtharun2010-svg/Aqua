import { useState } from "react";
import {
  PanelLeft,
  Share2,
  Download,
  ChevronDown,
  Globe,
  Plus,
  Check,
  BrainCircuit,
} from "lucide-react";
import { SlothasfSleepingIcon } from "./SlothasfLogo";
import { ChatSession } from "../types";
import { exportChatAsMarkdown, exportChatAsJson } from "../utils/storage";

interface HeaderProps {
  currentSession: ChatSession | null;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onSelectModel: (model: string) => void;
  selectedModel: string;
  useSearch: boolean;
  onToggleSearch: () => void;
  onOpenImageGen: () => void;
  onOpenSettings?: () => void;
}

const AVAILABLE_MODELS = [
  {
    id: "slothasf-deepthink-r1",
    name: "Slothasf DeepThink R1",
    tag: "Max Power",
    powerTier: "Tier 1 • Deep Reasoning",
    powerLevel: 6, // 6/6 bars
    desc: "Maximum compute chain-of-thought derivations, formal proofs & visible logic chains",
  },
  {
    id: "slothasf-v3.5-ultra",
    name: "Slothasf v3.5 Ultra",
    tag: "Flagship Core",
    powerTier: "Tier 2 • Multimodal Neural",
    powerLevel: 5, // 5/6 bars
    desc: "Deep multimodal neural reasoning, world knowledge synthesis & complex deduction",
  },
  {
    id: "slothasf-coder-pro",
    name: "Slothasf Coder Pro",
    tag: "Systems Code",
    powerTier: "Tier 3 • Architecture",
    powerLevel: 4, // 4/6 bars
    desc: "Production-grade polyglot code synthesis, systems architecture & refactoring",
  },
  {
    id: "slothasf-general-thinking",
    name: "Slothasf General Thinking",
    tag: "Balanced Think",
    powerTier: "Tier 4 • Analytical",
    powerLevel: 3, // 3/6 bars
    desc: "Balanced analytical thinking for everyday problem-solving & multi-step deduction",
  },
  {
    id: "slothasf-autonomous-core",
    name: "Slothasf Autonomous Core",
    tag: "Deterministic",
    powerTier: "Tier 5 • Offline Heuristic",
    powerLevel: 2, // 2/6 bars
    desc: "Deterministic internal heuristic reasoning pipeline on the backend",
  },
  {
    id: "slothasf-v3.0-turbo",
    name: "Slothasf v3.0 Turbo",
    tag: "Ultra Fast",
    powerTier: "Tier 6 • High Speed",
    powerLevel: 1, // 1/6 bars
    desc: "Sub-second token streaming optimized for immediate responses & quick turnaround",
  },
];

export function Header({
  currentSession,
  onToggleSidebar,
  onNewChat,
  onSelectModel,
  selectedModel,
  useSearch,
  onToggleSearch,
  onOpenImageGen,
  onOpenSettings,
}: HeaderProps) {
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const activeModelObj =
    AVAILABLE_MODELS.find((m) => m.id === selectedModel) || AVAILABLE_MODELS[0];

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <header className="h-14 border-b border-sky-950/60 bg-[#070c18]/90 backdrop-blur-md px-4 flex items-center justify-between z-30 sticky top-0">
      {/* Left section: Sidebar toggle & Title / Model */}
      <div className="flex items-center gap-3">
        <button
          id="header-sidebar-toggle"
          onClick={onToggleSidebar}
          title="Toggle sidebar"
          className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-[#0c1629] transition-colors"
        >
          <PanelLeft className="w-5 h-5" />
        </button>

        <button
          id="header-new-chat-mobile"
          onClick={onNewChat}
          title="New Chat"
          className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-[#0c1629] md:hidden"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Model Picker Pill */}
        <div className="relative">
          <button
            id="model-selector-pill"
            onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0b1426] hover:bg-[#101d36] border border-sky-500/25 text-xs font-semibold text-sky-100 transition-colors shadow-sm"
          >
            <SlothasfSleepingIcon className="w-5 h-3.5 text-sky-400" />
            <span>{activeModelObj.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {/* Model Dropdown Menu */}
          {modelDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setModelDropdownOpen(false)}
              />
              <div className="absolute left-0 top-full mt-1.5 w-80 rounded-2xl bg-[#091325] border border-sky-500/30 p-2 shadow-2xl z-50 space-y-1 backdrop-blur-xl">
                <div className="px-3 py-1.5 flex items-center justify-between border-b border-sky-950/80 mb-1">
                  <span className="text-[11px] font-semibold text-sky-300/80 uppercase tracking-wider">
                    AI Selector Tray
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Highest → Lowest Power
                  </span>
                </div>
                {AVAILABLE_MODELS.map((m) => {
                  const isSelected = selectedModel === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        onSelectModel(m.id);
                        setModelDropdownOpen(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? "bg-sky-500/20 border border-sky-400/50 text-white shadow-sm shadow-sky-500/10"
                          : "hover:bg-[#11203b] text-slate-300 border border-transparent"
                      }`}
                    >
                      <div className="flex flex-col items-center mt-0.5 flex-shrink-0">
                        <SlothasfSleepingIcon
                          className={`w-5 h-3.5 ${
                            isSelected ? "text-sky-300" : "text-slate-500"
                          }`}
                        />
                        {/* Power meter mini indicator */}
                        <div className="flex gap-0.5 mt-1.5" title={`Power Level: ${m.powerLevel}/6`}>
                          {[1, 2, 3, 4, 5, 6].map((bar) => (
                            <div
                              key={bar}
                              className={`w-1 h-2 rounded-xs ${
                                bar <= m.powerLevel
                                  ? m.powerLevel >= 5
                                    ? "bg-cyan-400"
                                    : m.powerLevel >= 3
                                    ? "bg-sky-400"
                                    : "bg-slate-400"
                                  : "bg-slate-800"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-semibold text-xs text-slate-100 truncate">
                            {m.name}
                          </span>
                          <span
                            className={`text-[9.5px] px-1.5 py-0.5 rounded font-medium whitespace-nowrap ${
                              isSelected
                                ? "bg-sky-500/30 text-sky-200 border border-sky-400/30"
                                : m.powerLevel >= 5
                                ? "bg-cyan-950/60 text-cyan-300 border border-cyan-800/40"
                                : "bg-slate-800/80 text-slate-400"
                            }`}
                          >
                            {m.tag}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                          {m.desc}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-sky-400 mt-1 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center: Conversation Title on Desktop */}
      {currentSession && (
        <div className="hidden md:flex items-center max-w-sm truncate text-xs font-medium text-slate-400">
          <span className="truncate">{currentSession.title}</span>
        </div>
      )}

      {/* Right section: Tools & Export */}
      <div className="flex items-center gap-1.5">
        {/* Adaptive Reasoning Cognitive Engine Button */}
        {onOpenSettings && (
          <button
            id="header-reasoning-settings"
            onClick={onOpenSettings}
            title="Open Adaptive Reasoning Calibration"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-cyan-300 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 transition-colors shadow-sm shadow-cyan-500/10"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Reasoning AI</span>
          </button>
        )}

        {/* Web Search Toggle Badge */}
        <button
          id="header-toggle-search"
          onClick={onToggleSearch}
          title={useSearch ? "Google Search Grounding: ON" : "Turn On Google Search"}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
            useSearch
              ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm shadow-sky-500/10"
              : "text-slate-400 hover:text-slate-200 hover:bg-[#0c1629]"
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search</span>
        </button>

        {/* Image Generator Modal Trigger */}
        <button
          id="header-open-image-gen"
          onClick={onOpenImageGen}
          title="Open AI Image Studio"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 transition-colors shadow-sm shadow-sky-500/10"
        >
          <SlothasfSleepingIcon className="w-4 h-3 text-sky-300" />
          <span className="hidden sm:inline">Image AI</span>
        </button>

        {/* Export / Share Dropdown */}
        {currentSession && currentSession.messages.length > 0 && (
          <div className="relative">
            <button
              id="header-export-btn"
              onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
              title="Share or export conversation"
              className="flex items-center gap-1.5 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-[#0c1629] transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>

            {exportDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setExportDropdownOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1.5 w-56 rounded-2xl bg-[#091325] border border-sky-500/30 p-1.5 shadow-2xl z-50 space-y-1 text-xs backdrop-blur-xl">
                  <button
                    onClick={() => {
                      exportChatAsMarkdown(currentSession);
                      setExportDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#11203b] text-slate-200"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    <span>Export to Markdown (.md)</span>
                  </button>

                  <button
                    onClick={() => {
                      exportChatAsJson(currentSession);
                      setExportDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#11203b] text-slate-200"
                  >
                    <Download className="w-4 h-4 text-cyan-400" />
                    <span>Export to JSON (.json)</span>
                  </button>

                  <button
                    onClick={() => {
                      handleShare();
                      setExportDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#11203b] text-slate-200"
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4 text-sky-400" />
                    ) : (
                      <Share2 className="w-4 h-4 text-sky-400" />
                    )}
                    <span>{copiedLink ? "Link Copied!" : "Copy App Link"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
