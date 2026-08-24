import { useState, useMemo } from "react";
import {
  Plus,
  MessageSquare,
  Search,
  Pin,
  Trash2,
  Edit2,
  Check,
  X,
  Settings,
  Sun,
  Moon,
  Download,
  PanelLeftClose,
  Zap,
} from "lucide-react";
import { SlothasfLogo, SlothasfSleepingIcon } from "./SlothasfLogo";
import { ChatSession } from "../types";
import { groupSessionsByDate, exportChatAsMarkdown, exportAllSessionsAsJson } from "../utils/storage";

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  onTogglePinSession: (id: string) => void;
  onOpenSettings: () => void;
  onClearAll: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  theme: "dark" | "light" | "system";
  onToggleTheme: () => void;
}

export function Sidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
  onTogglePinSession,
  onOpenSettings,
  onClearAll,
  isOpen,
  onToggleOpen,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  // Filter sessions by search query
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions;
    const q = searchQuery.toLowerCase();
    return sessions.filter((s) => {
      if (s.title.toLowerCase().includes(q)) return true;
      return s.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [sessions, searchQuery]);

  const grouped = useMemo(() => {
    return groupSessionsByDate(filteredSessions);
  }, [filteredSessions]);

  const handleStartRename = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditTitle(session.title);
  };

  const handleSaveRename = (id: string, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (editTitle.trim()) {
      onRenameSession(id, editTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggleOpen}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-72 bg-[#060a15] border-r border-sky-950/60 text-slate-200 transition-all duration-300 ease-in-out ${
          isOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0 md:w-0 md:border-r-0 md:overflow-hidden"
        }`}
      >
        {/* Top Header: Brand & New Chat */}
        <div className="p-3 border-b border-sky-950/60 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-gradient-to-b from-[#0e1628] to-[#080d18] border border-sky-500/25 px-2.5 py-1.5 shadow-md shadow-sky-950/50">
                <SlothasfLogo showText={true} />
              </div>
            </div>
            <button
              id="sidebar-close-btn"
              onClick={onToggleOpen}
              title="Close sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#0c1629] transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            id="new-chat-button"
            onClick={onNewChat}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-500 hover:to-cyan-400 text-white text-xs font-semibold shadow-md shadow-sky-600/20 transition-all duration-150 active:scale-98"
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New conversation</span>
            </div>
            <span className="text-[10px] bg-sky-950/60 px-1.5 py-0.5 rounded text-sky-100 font-mono">
              Ctrl+N
            </span>
          </button>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="search-chats-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#091122] border border-sky-950/80 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4 scrollbar-thin scrollbar-thumb-sky-950">
          {Object.keys(grouped).length === 0 ? (
            <div className="text-center py-10 px-4 text-xs text-slate-500">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30 text-sky-400" />
              <p>No conversations found</p>
              <p className="text-[11px] mt-1 text-slate-600">
                Start a new chat above!
              </p>
            </div>
          ) : (
            Object.entries(grouped).map(([category, items]) => (
              <div key={category} className="space-y-1">
                <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  {category}
                </div>
                {items.map((session) => {
                  const isActive = activeSessionId === session.id;
                  const isRenaming = editingId === session.id;

                  return (
                    <div
                      key={session.id}
                      id={`chat-item-${session.id}`}
                      onClick={() => onSelectSession(session.id)}
                      className={`group relative flex items-center justify-between px-2.5 py-2 rounded-xl text-xs cursor-pointer transition-all ${
                        isActive
                          ? "bg-[#0f203e] text-sky-100 font-medium border border-sky-500/30 shadow-sm shadow-sky-950/40"
                          : "text-slate-400 hover:bg-[#0c1629] hover:text-slate-200"
                      }`}
                    >
                      {/* Left: Icon and Title */}
                      <div className="flex items-center gap-2 min-w-0 flex-1 pr-2">
                        {session.isPinned ? (
                          <Pin className="w-3.5 h-3.5 text-sky-400 fill-current flex-shrink-0" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                        )}

                        {isRenaming ? (
                          <form
                            onSubmit={(e) => handleSaveRename(session.id, e)}
                            className="flex items-center gap-1 flex-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              autoFocus
                              className="w-full bg-[#070c18] px-1.5 py-0.5 rounded border border-sky-500/40 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="text-sky-400 hover:text-sky-300 p-0.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(null);
                              }}
                              className="text-slate-400 hover:text-slate-200 p-0.5"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </form>
                        ) : (
                          <span className="truncate">{session.title}</span>
                        )}
                      </div>

                      {/* Right Actions: Pin, Rename, Export, Delete */}
                      {!isRenaming && (
                        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onTogglePinSession(session.id);
                            }}
                            title={session.isPinned ? "Unpin chat" : "Pin chat"}
                            className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-[#152542]"
                          >
                            <Pin
                              className={`w-3 h-3 ${
                                session.isPinned ? "fill-current text-sky-400" : ""
                              }`}
                            />
                          </button>

                          <button
                            onClick={(e) => handleStartRename(session, e)}
                            title="Rename chat"
                            className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-[#152542]"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              exportChatAsMarkdown(session);
                            }}
                            title="Export to Markdown"
                            className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-[#152542]"
                          >
                            <Download className="w-3 h-3" />
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteSession(session.id);
                            }}
                            title="Delete chat"
                            className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-[#152542]"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer Area */}
        <div className="p-3 border-t border-sky-950/60 space-y-2">
          {/* Free AI Badge */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-[#091122] border border-sky-950/80 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="font-medium text-slate-300">Slothasf Engine</span>
            </div>
            <span className="text-[11px] text-cyan-400 font-medium">
              High Availability
            </span>
          </div>

          {/* Quick Toolbar */}
          <div className="flex items-center justify-between px-1 text-slate-400 text-xs">
            <button
              id="sidebar-theme-toggle"
              onClick={onToggleTheme}
              title="Toggle theme"
              className="flex items-center gap-1.5 p-1.5 rounded-lg hover:text-slate-200 hover:bg-[#0c1629] transition-colors"
            >
              {theme === "dark" ? (
                 <Moon className="w-4 h-4 text-sky-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
              <span className="capitalize">{theme}</span>
            </button>

            {sessions.length > 0 && (
              <button
                id="sidebar-export-all-btn"
                onClick={() => exportAllSessionsAsJson(sessions)}
                title="Export all conversations (JSON)"
                className="flex items-center gap-1.5 p-1.5 rounded-lg hover:text-slate-200 hover:bg-[#0c1629] transition-colors"
              >
                <Download className="w-4 h-4 text-slate-400" />
                <span>Export</span>
              </button>
            )}

            <button
              id="sidebar-settings-btn"
              onClick={onOpenSettings}
              title="Settings & Persona"
              className="flex items-center gap-1.5 p-1.5 rounded-lg hover:text-slate-200 hover:bg-[#0c1629] transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-400" />
              <span>Settings</span>
            </button>
          </div>

          {/* Clear All Confirmation */}
          {sessions.length > 0 && (
            <div className="pt-1">
              {confirmClear ? (
                <div className="flex items-center justify-between p-2 rounded-lg bg-rose-950/40 border border-rose-800/50 text-[11px]">
                  <span className="text-rose-300">Delete all chats?</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setConfirmClear(false)}
                      className="px-2 py-0.5 rounded bg-[#0b1426] text-slate-300 hover:bg-[#11203b]"
                    >
                      No
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="w-full text-center text-[11px] text-slate-500 hover:text-rose-400 transition-colors py-1"
                >
                  Clear all chat histories
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
