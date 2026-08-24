import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  loadSessions,
  saveSessions,
  loadActiveSessionId,
  saveActiveSessionId,
  loadSettings,
  saveSettings,
  createNewSession,
} from "./utils/storage";
import {
  ChatSession,
  Message,
  MessageVersion,
  Attachment,
  AppSettings,
  ReasoningFeedback,
} from "./types";
import { PRESET_PERSONAS } from "./data/personas";
import {
  submitReasoningFeedback,
  loadCachedReasoningProfile,
  getClientSessionId,
} from "./utils/reasoning";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { ChatMessage } from "./components/ChatMessage";
import { ChatInput } from "./components/ChatInput";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { SettingsModal } from "./components/SettingsModal";
import { ImageGenModal } from "./components/ImageGenModal";
import { LoadingScreen } from "./components/LoadingScreen";
import { ArrowDown } from "lucide-react";

export default function App() {
  const [appReady, setAppReady] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const loaded = loadSessions();
    if (loaded.length > 0) return loaded;
    const initial = createNewSession();
    return [initial];
  });

  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const savedId = loadActiveSessionId();
    if (savedId && sessions.some((s) => s.id === savedId)) return savedId;
    return sessions[0]?.id || null;
  });

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [useSearch, setUseSearch] = useState(settings.useSearchByDefault);
  const [isImageGenMode, setIsImageGenMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [imageGenModalOpen, setImageGenModalOpen] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(true);

  const abortControllerRef = useRef<AbortController | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isAutoScrollingRef = useRef(true);

  // Sync sessions to localStorage
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  // Sync activeSessionId to localStorage
  useEffect(() => {
    saveActiveSessionId(activeSessionId);
  }, [activeSessionId]);

  // Sync settings to localStorage & apply theme class
  useEffect(() => {
    saveSettings(settings);
    if (settings.theme === "dark" || (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [settings]);

  // Active Session
  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0] || null;

  // Active Persona
  const activePersonaId = activeSession?.personaId || "default";
  const activePersona =
    PRESET_PERSONAS.find((p) => p.id === activePersonaId) || PRESET_PERSONAS[0];

  const currentSystemInstruction =
    activeSession?.systemInstruction || activePersona.systemInstruction;

  // Auto-scroll to bottom on new messages / streaming tokens
  const scrollToBottom = useCallback((smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  }, []);

  useEffect(() => {
    if (isAutoScrollingRef.current) {
      scrollToBottom(false);
    }
  }, [activeSession?.messages, isStreaming, scrollToBottom]);

  // Monitor scroll position to show "scroll to bottom" button
  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;
    const isAtBottom = distanceToBottom < 80;
    isAutoScrollingRef.current = isAtBottom;
    setShowScrollBottom(!isAtBottom && (activeSession?.messages.length || 0) > 0);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewChat();
      }
      if (e.key === "Escape") {
        if (isStreaming) {
          handleStopStreaming();
        }
        setSettingsOpen(false);
        setImageGenModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isStreaming]);

  // Create New Chat
  const handleNewChat = (personaId = "default") => {
    if (isStreaming) {
      handleStopStreaming();
    }
    const newSession = createNewSession(personaId, settings.defaultModel);
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setIsImageGenMode(false);
  };

  // Select Chat Session
  const handleSelectSession = (id: string) => {
    if (isStreaming) {
      handleStopStreaming();
    }
    setActiveSessionId(id);
  };

  // Delete Chat Session
  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        const fresh = createNewSession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  // Rename Chat Session
  const handleRenameSession = (id: string, newTitle: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: newTitle, updatedAt: Date.now() } : s))
    );
  };

  // Pin/Unpin Chat Session
  const handleTogglePinSession = (id: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isPinned: !s.isPinned } : s))
    );
  };

  // Select Model for Active Session
  const handleSelectModel = (model: string) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, model } : s))
    );
    setSettings((prev) => ({ ...prev, defaultModel: model }));
  };

  // Select Persona for Active Session
  const handleSelectPersona = (personaId: string) => {
    const persona = PRESET_PERSONAS.find((p) => p.id === personaId);
    if (!persona || !activeSession) return;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              personaId,
              systemInstruction: persona.systemInstruction,
              updatedAt: Date.now(),
            }
          : s
      )
    );
  };

  // Update System Instruction
  const handleUpdateSystemInstruction = (systemInstruction: string) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id ? { ...s, systemInstruction, updatedAt: Date.now() } : s
      )
    );
  };

  // Clear All Conversations
  const handleClearAllData = () => {
    const fresh = createNewSession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
  };

  // Stop current streaming generation
  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    // Mark last message as not streaming
    if (activeSession) {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSession.id) return s;
          const updatedMessages = s.messages.map((m, idx) =>
            idx === s.messages.length - 1 ? { ...m, isStreaming: false } : m
          );
          return { ...s, messages: updatedMessages };
        })
      );
    }
  };

  // Quick Title Generation if first user message
  const triggerAutoTitle = async (sessionId: string, userMessageText: string) => {
    try {
      const res = await fetch("/api/chat/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessageText }),
      });
      const data = await res.json();
      if (data.title) {
        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, title: data.title } : s))
        );
      }
    } catch (e) {
      console.warn("Auto title generation failed:", e);
    }
  };

  // Send Message Handler
  const handleSendMessage = async (
    content: string,
    attachments: Attachment[] = [],
    imageMode = false
  ) => {
    if (!activeSession) return;

    // Check if user specifically requested Image Generation mode or /image prefix
    const isImageCommand =
      imageMode ||
      content.toLowerCase().startsWith("/image ") ||
      content.toLowerCase().startsWith("generate an image:") ||
      content.toLowerCase().startsWith("create an image of");

    const userMessageId = `msg_user_${Date.now()}`;
    const userMessage: Message = {
      id: userMessageId,
      role: "user",
      content,
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    const isFirstMessage = activeSession.messages.length === 0;

    // Update conversation state with user message
    const updatedMessages = [...activeSession.messages, userMessage];
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              messages: updatedMessages,
              updatedAt: Date.now(),
            }
          : s
      )
    );

    // Auto title on first prompt
    if (isFirstMessage && content) {
      triggerAutoTitle(activeSession.id, content);
    }

    // Reset Image Gen mode toggle if active
    if (isImageGenMode) {
      setIsImageGenMode(false);
    }

    // Handle Image Generation Route
    if (isImageCommand) {
      const cleanPrompt = content
        .replace(/^\/image\s+/i, "")
        .replace(/^generate an image:\s*/i, "")
        .replace(/^create an image of\s*/i, "")
        .trim();

      const assistantMessageId = `msg_ai_${Date.now()}`;
      const placeholderMessage: Message = {
        id: assistantMessageId,
        role: "assistant",
        content: `Generating image for: "${cleanPrompt}"...`,
        timestamp: Date.now(),
        isStreaming: true,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, messages: [...updatedMessages, placeholderMessage] }
            : s
        )
      );

      setIsStreaming(true);

      try {
        const res = await fetch("/api/image/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-session-id": getClientSessionId(),
          },
          body: JSON.stringify({ prompt: cleanPrompt, aspectRatio: "1:1" }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to generate image.");
        }

        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== activeSession.id) return s;
            const msgs = s.messages.map((m) =>
              m.id === assistantMessageId
                ? {
                    ...m,
                    content: `Here is the generated image for: **${cleanPrompt}**`,
                    isStreaming: false,
                    generatedImage: {
                      url: data.imageUrl,
                      prompt: cleanPrompt,
                      aspectRatio: "1:1",
                    },
                  }
                : m
            );
            return { ...s, messages: msgs };
          })
        );
      } catch (err: any) {
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== activeSession.id) return s;
            const msgs = s.messages.map((m) =>
              m.id === assistantMessageId
                ? {
                    ...m,
                    content: `Sorry, image generation failed: ${err.message}`,
                    isStreaming: false,
                    isError: true,
                  }
                : m
            );
            return { ...s, messages: msgs };
          })
        );
      } finally {
        setIsStreaming(false);
      }
      return;
    }

    // Standard Streaming Text Generation Route
    const assistantMessageId = `msg_ai_${Date.now()}`;
    const placeholderAssistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      isStreaming: true,
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              messages: [...updatedMessages, placeholderAssistantMessage],
            }
          : s
      )
    );

    setIsStreaming(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-session-id": getClientSessionId(),
        },
        signal: abortController.signal,
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
            attachments: m.attachments?.map((a) => ({
              mimeType: a.mimeType,
              data: a.data,
            })),
          })),
          model: activeSession.model || settings.defaultModel,
          systemInstruction: currentSystemInstruction,
          useSearch: useSearch || settings.useSearchByDefault,
          thinkingLevel:
            settings.defaultThinkingLevel === "OFF"
              ? undefined
              : settings.defaultThinkingLevel,
          reasoningProfile: loadCachedReasoningProfile(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response stream body available.");

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedText = "";
      let groundingSources: any[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const block of lines) {
          const eventMatch = block.match(/^event:\s*(.+)$/m);
          const dataMatch = block.match(/^data:\s*(.+)$/m);

          const event = eventMatch ? eventMatch[1].trim() : "message";
          let data: any = {};
          try {
            data = dataMatch ? JSON.parse(dataMatch[1]) : {};
          } catch {
            data = {};
          }

          if (event === "chunk" && data.text) {
            accumulatedText += data.text;
            setSessions((prev) =>
              prev.map((s) => {
                if (s.id !== activeSession.id) return s;
                const msgs = s.messages.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, content: accumulatedText, isStreaming: true }
                    : m
                );
                return { ...s, messages: msgs };
              })
            );
          } else if (event === "done") {
            if (data.groundingSources && Array.isArray(data.groundingSources)) {
              groundingSources = data.groundingSources;
            }
            if (data.fullText) {
              accumulatedText = data.fullText;
            }
          } else if (event === "error") {
            throw new Error(data.message || "Streaming encountered an error.");
          }
        }
      }

      // Finalize Message
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSession.id) return s;
          const msgs = s.messages.map((m) =>
            m.id === assistantMessageId
              ? {
                  ...m,
                  content: accumulatedText || "No response generated.",
                  isStreaming: false,
                  groundingSources:
                    groundingSources.length > 0 ? groundingSources : undefined,
                }
              : m
          );
          return { ...s, messages: msgs, updatedAt: Date.now() };
        })
      );
    } catch (err: any) {
      if (err.name === "AbortError") {
        // Handled cleanly by stop
        return;
      }
      console.error("Chat error:", err);
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSession.id) return s;
          const msgs = s.messages.map((m) =>
            m.id === assistantMessageId
              ? {
                  ...m,
                  content: err.message || "Failed to receive response.",
                  isStreaming: false,
                  isError: true,
                }
              : m
          );
          return { ...s, messages: msgs };
        })
      );
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  // Regenerate Response for latest assistant message
  const handleRegenerate = () => {
    if (!activeSession || activeSession.messages.length === 0) return;

    // Pop the last assistant message and rerun
    const lastMsg = activeSession.messages[activeSession.messages.length - 1];
    if (lastMsg.role !== "assistant") return;

    const previousUserMsg = activeSession.messages[activeSession.messages.length - 2];
    if (!previousUserMsg || previousUserMsg.role !== "user") return;

    // Remove last assistant message
    const trimmedMessages = activeSession.messages.slice(0, -1);
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, messages: trimmedMessages } : s))
    );

    // Resend user message
    handleSendMessage(previousUserMsg.content, previousUserMsg.attachments || []);
  };

  // Edit User Message with full Branching & History Preservation
  const handleEditUserMessage = (messageId: string, newContent: string) => {
    if (!activeSession) return;

    const msgIndex = activeSession.messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1) return;

    const targetMsg = activeSession.messages[msgIndex];
    const subsequentMsg = activeSession.messages[msgIndex + 1];
    const subsequentAssistant =
      subsequentMsg && subsequentMsg.role === "assistant" ? subsequentMsg : undefined;

    // Existing versions or archive original version
    const existingVersions: MessageVersion[] =
      targetMsg.versions && targetMsg.versions.length > 0
        ? [...targetMsg.versions]
        : [
            {
              content: targetMsg.content,
              attachments: targetMsg.attachments,
              timestamp: targetMsg.timestamp,
              assistantResponse: subsequentAssistant,
            },
          ];

    // Create the new branched version
    const newVersion: MessageVersion = {
      content: newContent,
      attachments: targetMsg.attachments,
      timestamp: Date.now(),
    };

    const updatedVersions = [...existingVersions, newVersion];
    const newVersionIndex = updatedVersions.length - 1;

    // Build the updated target user message with branches
    const updatedUserMsg: Message = {
      ...targetMsg,
      content: newContent,
      versions: updatedVersions,
      currentVersionIndex: newVersionIndex,
    };

    // Trim history up to target message and append updated user message
    const sliced = [...activeSession.messages.slice(0, msgIndex), updatedUserMsg];

    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, messages: sliced } : s))
    );

    // Resend & stream response for the new branch
    handleSendMessage(newContent, targetMsg.attachments || []);
  };

  // Switch between branched versions of a message
  const handleSwitchVersion = (messageId: string, targetVersionIndex: number) => {
    if (!activeSession) return;

    const msgIndex = activeSession.messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1) return;

    const targetMsg = activeSession.messages[msgIndex];
    if (
      !targetMsg.versions ||
      targetVersionIndex < 0 ||
      targetVersionIndex >= targetMsg.versions.length
    ) {
      return;
    }

    const selectedVersion = targetMsg.versions[targetVersionIndex];
    const currentSubsequent = activeSession.messages[msgIndex + 1];

    // Save the current version's assistant response before switching
    const currentIdx =
      targetMsg.currentVersionIndex ?? targetMsg.versions.length - 1;
    const updatedVersions = targetMsg.versions.map((v, idx) => {
      if (
        idx === currentIdx &&
        currentSubsequent &&
        currentSubsequent.role === "assistant"
      ) {
        return { ...v, assistantResponse: currentSubsequent };
      }
      return v;
    });

    const updatedUserMsg: Message = {
      ...targetMsg,
      content: selectedVersion.content,
      attachments: selectedVersion.attachments,
      versions: updatedVersions,
      currentVersionIndex: targetVersionIndex,
    };

    // Construct new message sequence
    const newMessages = [
      ...activeSession.messages.slice(0, msgIndex),
      updatedUserMsg,
    ];
    if (selectedVersion.assistantResponse) {
      newMessages.push(selectedVersion.assistantResponse);
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id ? { ...s, messages: newMessages } : s
      )
    );
  };

  // Import restored sessions from JSON backup
  const handleImportSessions = (importedSessions: ChatSession[]) => {
    setSessions((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const newSessions = importedSessions.filter((s) => !existingIds.has(s.id));
      const updated = [...newSessions, ...prev];
      return updated;
    });
    if (importedSessions.length > 0) {
      setActiveSessionId(importedSessions[0].id);
    }
  };

  // Handle reasoning feedback submission from user
  const handleFeedbackSubmit = async (feedback: ReasoningFeedback) => {
    if (!activeSession) return;
    await submitReasoningFeedback(feedback);
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeSession.id) return s;
        return {
          ...s,
          messages: s.messages.map((m) =>
            m.id === feedback.messageId ? { ...m, feedback } : m
          ),
        };
      })
    );
  };

  // Insert generated image directly into chat
  const handleInsertImageToChat = (
    imageUrl: string,
    prompt: string,
    aspectRatio: string
  ) => {
    if (!activeSession) return;

    const userMsg: Message = {
      id: `msg_user_${Date.now()}`,
      role: "user",
      content: `Generate image: "${prompt}" (${aspectRatio})`,
      timestamp: Date.now(),
    };

    const aiMsg: Message = {
      id: `msg_ai_${Date.now()}`,
      role: "assistant",
      content: `Here is the requested image for **"${prompt}"**:`,
      timestamp: Date.now(),
      generatedImage: {
        url: imageUrl,
        prompt,
        aspectRatio,
      },
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              messages: [...s.messages, userMsg, aiMsg],
              updatedAt: Date.now(),
            }
          : s
      )
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070c18] text-slate-100 font-sans antialiased selection:bg-sky-500/30 selection:text-sky-200">
      {/* App Sidebar */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={() => handleNewChat(activePersonaId)}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        onTogglePinSession={handleTogglePinSession}
        onOpenSettings={() => setSettingsOpen(true)}
        onClearAll={handleClearAllData}
        isOpen={sidebarOpen}
        onToggleOpen={() => setSidebarOpen(!sidebarOpen)}
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((prev) => ({
            ...prev,
            theme: prev.theme === "dark" ? "light" : "dark",
          }))
        }
      />

      {/* Main Conversation Area */}
      <main className="flex-1 flex flex-col h-full min-w-0 relative bg-[#070c18]">
        {/* Top Header */}
        <Header
          currentSession={activeSession}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onNewChat={() => handleNewChat(activePersonaId)}
          onSelectModel={handleSelectModel}
          selectedModel={activeSession?.model || settings.defaultModel}
          useSearch={useSearch}
          onToggleSearch={() => setUseSearch(!useSearch)}
          onOpenImageGen={() => setImageGenModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Scrollable Chat Viewport */}
        <div
          ref={chatContainerRef}
          onScroll={handleScroll}
          id="chat-scroll-container"
          className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-sky-950 scrollbar-track-transparent relative"
        >
          {!activeSession || activeSession.messages.length === 0 ? (
            /* Empty State / Welcome Screen */
            <WelcomeScreen
              onSelectPrompt={(prompt, isImage) =>
                handleSendMessage(prompt, [], isImage)
              }
              activePersonaId={activePersonaId}
              onSelectPersona={handleSelectPersona}
            />
          ) : (
            /* Conversation Messages List */
            <div className="w-full pb-6 pt-2">
              {activeSession.messages.map((message, index) => {
                const isLatest = index === activeSession.messages.length - 1;
                const priorUserMsg = activeSession.messages
                  .slice(0, index)
                  .reverse()
                  .find((m) => m.role === "user");
                return (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isLatest={isLatest}
                    onRegenerate={handleRegenerate}
                    onEditUserMessage={handleEditUserMessage}
                    onSwitchVersion={handleSwitchVersion}
                    onFeedbackSubmit={handleFeedbackSubmit}
                    userPromptContext={priorUserMsg?.content}
                  />
                );
              })}
            </div>
          )}

          {/* Floating Scroll to Bottom Button */}
          <AnimatePresence>
            {showScrollBottom && (
              <motion.button
                key="scroll-to-bottom-button"
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.92 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onClick={() => scrollToBottom(true)}
                id="scroll-to-bottom-button"
                className="fixed bottom-28 right-6 z-20 p-2.5 rounded-full bg-[#0d1c38] hover:bg-[#152a52] text-sky-200 border border-sky-500/30 shadow-xl shadow-sky-950/60 transition-colors hover:scale-105"
                title="Scroll to latest message"
              >
                <ArrowDown className="w-4 h-4" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Sticky Chat Input Bar */}
        <div className="relative z-20 bg-gradient-to-t from-[#070c18] via-[#070c18]/95 to-transparent pt-2">
          <ChatInput
            onSendMessage={handleSendMessage}
            isStreaming={isStreaming}
            onStopStreaming={handleStopStreaming}
            useSearch={useSearch}
            onToggleSearch={() => setUseSearch(!useSearch)}
            isImageGenMode={isImageGenMode}
            onToggleImageGen={() => setIsImageGenMode(!isImageGenMode)}
          />
        </div>
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(newVals) =>
          setSettings((prev) => ({ ...prev, ...newVals }))
        }
        sessions={sessions}
        onClearAllData={handleClearAllData}
        onImportSessions={handleImportSessions}
        currentSystemInstruction={currentSystemInstruction}
        onUpdateSystemInstruction={handleUpdateSystemInstruction}
        activePersonaId={activePersonaId}
        onSelectPersona={handleSelectPersona}
      />

      {/* AI Image Generation Studio Modal */}
      <ImageGenModal
        isOpen={imageGenModalOpen}
        onClose={() => setImageGenModalOpen(false)}
        onInsertToChat={handleInsertImageToChat}
      />

      {/* App Initialization Loading Screen */}
      {!appReady && (
        <LoadingScreen onComplete={() => setAppReady(true)} minDurationMs={1200} />
      )}
    </div>
  );
}
