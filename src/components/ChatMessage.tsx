import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Bot,
  User,
  Copy,
  Check,
  RotateCw,
  Volume2,
  VolumeX,
  Square,
  Globe,
  ExternalLink,
  Edit3,
  Sparkles,
  Download,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SlothClawIcon } from "./SlothClawIcon";
import { SlothasfSleepingIcon } from "./SlothasfLogo";
import { Message, ReasoningFeedback } from "../types";
import { CodeBlock } from "./CodeBlock";
import { FeedbackPopover } from "./FeedbackPopover";

interface ChatMessageProps {
  message: Message;
  isLatest: boolean;
  onRegenerate?: () => void;
  onEditUserMessage?: (messageId: string, newContent: string) => void;
  onSwitchVersion?: (messageId: string, versionIndex: number) => void;
  onFeedbackSubmit?: (feedback: ReasoningFeedback) => void;
  userPromptContext?: string;
}

// Utility to clean markdown for spoken output
function cleanMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "Code block omitted.")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/#{1,6}\s+/g, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/>\s+/g, "")
    .replace(/[-*+]\s+/g, "")
    .replace(/\n{2,}/g, ". ")
    .trim();
}

export function ChatMessage({
  message,
  isLatest,
  onRegenerate,
  onEditUserMessage,
  onSwitchVersion,
  onFeedbackSubmit,
  userPromptContext,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [feedbackRating, setFeedbackRating] = useState<"positive" | "negative" | null>(
    message.feedback?.rating || null
  );
  const [showFeedbackPopover, setShowFeedbackPopover] = useState(false);

  const isUser = message.role === "user";
  const versionsCount = message.versions?.length || 0;
  const currentVersionIdx = message.currentVersionIndex ?? (versionsCount > 0 ? versionsCount - 1 : 0);

  // Clean up speech synthesis when component unmounts
  useEffect(() => {
    return () => {
      if (isSpeaking && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSpeaking]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleSpeech = () => {
    if (!("speechSynthesis" in window)) {
      console.warn("SpeechSynthesis API is not supported in this browser.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = cleanMarkdownForSpeech(message.content);
    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Pick a natural sounding English voice if available
    const voices = window.speechSynthesis.getVoices();
    const naturalVoice = voices.find(
      (v) => (v.lang.startsWith("en") && v.name.includes("Natural")) || v.name.includes("Google")
    ) || voices.find((v) => v.lang.startsWith("en"));
    if (naturalVoice) {
      utterance.voice = naturalVoice;
    }

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveEdit = () => {
    if (editContent.trim() && onEditUserMessage) {
      onEditUserMessage(message.id, editContent.trim());
      setIsEditing(false);
    }
  };

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      id={`message-${message.id}`}
      className="group w-full py-3 sm:py-3.5 px-4 md:px-6 transition-colors border-0 border-none outline-none shadow-none"
    >
      <div
        className={`max-w-3xl mx-auto flex gap-3 sm:gap-3.5 items-start ${
          isUser ? "flex-row-reverse justify-start" : "flex-row justify-start"
        }`}
      >
        {/* Profile Picture (PFP) Only */}
        <div className="flex-shrink-0 pt-0.5">
          {isUser ? (
            <div
              title="You"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 border-0 flex items-center justify-center text-white shadow-sm"
            >
              <User className="w-4 h-4" />
            </div>
          ) : (
            <div
              title="Slothasf AI"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-[#182848] to-[#0d1627] border-0 flex items-center justify-center text-cyan-300 shadow-sm p-1.5"
            >
              <SlothasfSleepingIcon className="w-full h-full text-cyan-300" />
            </div>
          )}
        </div>

        {/* Content Body */}
        <div
          className={`flex-1 min-w-0 space-y-2 ${
            isUser ? "flex flex-col items-end" : ""
          }`}
        >
          {/* User Attachments (if any) */}
          {message.attachments && message.attachments.length > 0 && (
            <div
              className={`flex flex-wrap gap-2 pt-0.5 ${
                isUser ? "justify-end" : ""
              }`}
            >
              {message.attachments.map((att) => (
                <div
                  key={att.id}
                  className="relative rounded-2xl overflow-hidden bg-neutral-800/80 p-1 group/att max-w-xs border-0 border-none"
                >
                  {att.type === "image" ? (
                    <img
                      src={att.data}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="max-h-48 rounded-xl object-cover border-0"
                    />
                  ) : (
                    <div className="flex items-center gap-2 p-2 text-xs text-neutral-200">
                      <span className="font-medium truncate">{att.name}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Generated Image Result Card */}
          {message.generatedImage && (
            <div className="my-2 p-3 rounded-2xl bg-neutral-900/90 max-w-lg space-y-2">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span className="flex items-center gap-1.5 font-medium text-emerald-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Image Generated
                </span>
                <a
                  href={message.generatedImage.url}
                  download="generated-image.png"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
              </div>
              <div className="rounded-xl overflow-hidden bg-black/40">
                <img
                  src={message.generatedImage.url}
                  alt={message.generatedImage.prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover max-h-[460px]"
                />
              </div>
              <p className="text-xs text-neutral-400 italic">
                "{message.generatedImage.prompt}"
              </p>
            </div>
          )}

          {/* User Inline Editing View */}
          {isEditing ? (
            <div className="w-full max-w-xl space-y-2 pt-1">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full p-3 rounded-2xl bg-neutral-800/90 text-neutral-100 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                rows={3}
              />
              <div className="flex items-center gap-2 justify-end">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-2.5 py-1 rounded-lg text-xs text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow"
                >
                  Save & Resend
                </button>
              </div>
            </div>
          ) : (
            /* Main Message Content / Markdown */
            <div
              className={`border-0 border-none outline-none ring-0 shadow-none ${
                isUser
                  ? "text-neutral-100 text-right text-[15px] sm:text-[15.5px] leading-7 max-w-[90%] sm:max-w-[85%]"
                  : "prose prose-invert max-w-none text-[15px] sm:text-[15.5px] leading-7 text-neutral-100 break-words space-y-2.5 font-normal"
              }`}
            >
              {message.isError ? (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/40 text-rose-300 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-xs">Generation Error</p>
                    <p className="text-xs text-rose-200/90 mt-0.5">
                      {message.content}
                    </p>
                  </div>
                </div>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    pre({ children }) {
                      return <>{children}</>;
                    },
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || "");
                      const isInline = !match && !String(children).includes("\n");

                      if (isInline) {
                        return (
                          <code
                            className="px-1.5 py-0.5 rounded bg-neutral-800/80 text-emerald-300 text-[13px] font-mono"
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      }

                      return (
                        <div className="my-3">
                          <CodeBlock
                            language={match ? match[1] : "text"}
                            code={String(children).replace(/\n$/, "")}
                          />
                        </div>
                      );
                    },
                    p({ children }) {
                      return <p className="mb-3 leading-7 text-neutral-200">{children}</p>;
                    },
                    ul({ children }) {
                      return (
                        <ul className="list-disc pl-5 mb-3 space-y-1.5 text-neutral-200">
                          {children}
                        </ul>
                      );
                    },
                    ol({ children }) {
                      return (
                        <ol className="list-decimal pl-5 mb-3 space-y-1.5 text-neutral-200">
                          {children}
                        </ol>
                      );
                    },
                    li({ children }) {
                      return <li className="leading-relaxed">{children}</li>;
                    },
                    table({ children }) {
                      return (
                        <div className="my-4 overflow-x-auto rounded-xl bg-neutral-900/60 p-1">
                          <table className="w-full text-left text-sm text-neutral-200">
                            {children}
                          </table>
                        </div>
                      );
                    },
                    th({ children }) {
                      return (
                        <th className="bg-neutral-800/70 px-4 py-2.5 font-semibold text-neutral-100 text-xs">
                          {children}
                        </th>
                      );
                    },
                    td({ children }) {
                      return (
                        <td className="px-4 py-2 text-neutral-300 text-xs">
                          {children}
                        </td>
                      );
                    },
                    blockquote({ children }) {
                      return (
                        <blockquote className="border-l-2 border-emerald-500/70 pl-3.5 py-0.5 italic text-neutral-300 my-2.5">
                          {children}
                        </blockquote>
                      );
                    },
                    a({ href, children }) {
                      return (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 font-medium inline-flex items-center gap-1"
                        >
                          {children}
                          <ExternalLink className="w-3 h-3 inline" />
                        </a>
                      );
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>
              )}

              {/* Streaming Cursor */}
              {message.isStreaming && (
                <span className="inline-block w-2 h-4 ml-1 bg-cyan-400 animate-pulse rounded-xs align-middle" />
              )}
            </div>
          )}

          {/* Web Search Grounding Sources */}
          {message.groundingSources && message.groundingSources.length > 0 && (
            <div className="pt-2">
              <div className="flex items-center gap-1.5 text-xs text-neutral-400 mb-2">
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-medium text-neutral-300">
                  Web Sources ({message.groundingSources.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {message.groundingSources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-800/80 hover:bg-neutral-700/80 text-xs text-neutral-300 hover:text-white transition-colors max-w-xs truncate"
                  >
                    <span className="w-4 h-4 rounded-full bg-neutral-700 flex items-center justify-center text-[10px] text-neutral-300 font-mono">
                      {idx + 1}
                    </span>
                    <span className="truncate">{src.title || src.uri}</span>
                    <ExternalLink className="w-2.5 h-2.5 text-neutral-500 flex-shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Action Bar (ChatGPT Style bottom toolbar) */}
          <div
            className={`flex items-center gap-1.5 pt-1.5 transition-opacity ${
              isSpeaking ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            }`}
          >
            {!isUser && !message.isStreaming && (
              <>
                {/* Dedicated Listen Button */}
                <button
                  id={`listen-msg-${message.id}`}
                  onClick={handleSpeech}
                  title={isSpeaking ? "Stop listening" : "Listen (Read aloud)"}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    isSpeaking
                      ? "text-cyan-300 bg-cyan-950/70 border border-cyan-500/40 shadow-sm shadow-cyan-950/50"
                      : "text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800"
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                      <span>Stop</span>
                      <span className="flex gap-0.5 items-end h-2.5 ml-0.5">
                        <span className="w-0.5 h-1.5 bg-cyan-400 animate-bounce" style={{ animationDuration: "0.6s", animationDelay: "0ms" }} />
                        <span className="w-0.5 h-2.5 bg-cyan-400 animate-bounce" style={{ animationDuration: "0.6s", animationDelay: "150ms" }} />
                        <span className="w-0.5 h-2 bg-cyan-400 animate-bounce" style={{ animationDuration: "0.6s", animationDelay: "300ms" }} />
                      </span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>

                <button
                  id={`copy-msg-${message.id}`}
                  onClick={handleCopy}
                  title="Copy"
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>

                {isLatest && onRegenerate && (
                  <button
                    id={`regenerate-msg-${message.id}`}
                    onClick={onRegenerate}
                    title="Regenerate"
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  id={`like-msg-${message.id}`}
                  onClick={() => {
                    if (feedbackRating === "positive" && !showFeedbackPopover) {
                      setFeedbackRating(null);
                      setShowFeedbackPopover(false);
                    } else {
                      setFeedbackRating("positive");
                      setShowFeedbackPopover(true);
                    }
                  }}
                  title="Good response"
                  className={`p-1.5 rounded-lg transition-colors ${
                    feedbackRating === "positive"
                      ? "text-emerald-400 bg-emerald-950/50"
                      : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                </button>

                <button
                  id={`dislike-msg-${message.id}`}
                  onClick={() => {
                    if (feedbackRating === "negative" && !showFeedbackPopover) {
                      setFeedbackRating(null);
                      setShowFeedbackPopover(false);
                    } else {
                      setFeedbackRating("negative");
                      setShowFeedbackPopover(true);
                    }
                  }}
                  title="Bad response"
                  className={`p-1.5 rounded-lg transition-colors ${
                    feedbackRating === "negative"
                      ? "text-rose-400 bg-rose-950/50"
                      : "text-neutral-400 hover:text-white hover:bg-neutral-800"
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>

                {message.feedback && (
                  <span className="text-[10px] text-cyan-400/90 ml-1.5 px-2 py-0.5 rounded-full bg-cyan-950/50">
                    Reasoning Calibrated
                  </span>
                )}
              </>
            )}

            {isUser && !isEditing && (
              <div className="flex items-center gap-1.5">
                {versionsCount > 1 && onSwitchVersion && (
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-neutral-800/80 border border-neutral-700/50 text-[11px] text-neutral-300">
                    <button
                      id={`prev-version-${message.id}`}
                      disabled={currentVersionIdx <= 0}
                      onClick={() => onSwitchVersion(message.id, currentVersionIdx - 1)}
                      className="p-0.5 rounded hover:bg-neutral-700 disabled:opacity-30 disabled:hover:bg-transparent text-neutral-400 hover:text-white"
                      title="Previous version"
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <span className="font-mono text-[10px] select-none px-0.5">
                      {currentVersionIdx + 1}/{versionsCount}
                    </span>
                    <button
                      id={`next-version-${message.id}`}
                      disabled={currentVersionIdx >= versionsCount - 1}
                      onClick={() => onSwitchVersion(message.id, currentVersionIdx + 1)}
                      className="p-0.5 rounded hover:bg-neutral-700 disabled:opacity-30 disabled:hover:bg-transparent text-neutral-400 hover:text-white"
                      title="Next version"
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {onEditUserMessage && (
                  <button
                    id={`edit-message-${message.id}`}
                    onClick={() => {
                      setEditContent(message.content);
                      setIsEditing(true);
                    }}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors flex items-center gap-1 text-xs"
                    title="Edit message"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Feedback & Reasoning Calibration Popover */}
          {!isUser && showFeedbackPopover && feedbackRating && (
            <FeedbackPopover
              messageId={message.id}
              rating={feedbackRating}
              promptSnippet={userPromptContext}
              responseSnippet={message.content}
              onClose={() => setShowFeedbackPopover(false)}
              onSubmit={(fb) => {
                if (onFeedbackSubmit) {
                  onFeedbackSubmit(fb);
                }
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
