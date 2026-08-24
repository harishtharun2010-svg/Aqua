import { useState, useRef, useEffect } from "react";
import {
  ArrowUp,
  Square,
  Paperclip,
  Globe,
  Mic,
  MicOff,
  X,
  FileText,
} from "lucide-react";
import { SlothasfSleepingIcon } from "./SlothasfLogo";
import { Attachment } from "../types";

interface ChatInputProps {
  onSendMessage: (
    content: string,
    attachments: Attachment[],
    isImageGenMode?: boolean
  ) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  useSearch: boolean;
  onToggleSearch: () => void;
  isImageGenMode: boolean;
  onToggleImageGen: () => void;
}

export function ChatInput({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  useSearch,
  onToggleSearch,
  isImageGenMode,
  onToggleImageGen,
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [speechWarning, setSpeechWarning] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const textBeforeSpeechRef = useRef<string>("");

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [input]);

  // Focus textarea when session changes or mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Setup Web Speech API for voice dictation
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || "en-US";

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        const spoken = (finalTranscript + (interimTranscript ? " " + interimTranscript : "")).trim();
        const base = textBeforeSpeechRef.current.trim();
        const combined = base ? (spoken ? `${base} ${spoken}` : base) : spoken;
        setInput(combined);
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition event error:", event.error);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setSpeechWarning("Microphone access was denied. Please allow microphone permission in your browser.");
        } else if (event.error === "no-speech") {
          // No speech detected, keep waiting or stop gracefully
        } else {
          setSpeechWarning(`Voice error: ${event.error || "Unable to transcribe"}`);
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore error on unmount
        }
      }
    };
  }, []);

  const toggleRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition && !recognitionRef.current) {
      setSpeechWarning("Voice-to-Text is not supported by your browser. Please try Chrome, Edge, or Safari.");
      setTimeout(() => setSpeechWarning(null), 5000);
      return;
    }

    if (isRecording) {
      try {
        recognitionRef.current?.stop();
      } catch (err) {
        console.error("Error stopping speech recognition:", err);
      }
      setIsRecording(false);
    } else {
      try {
        setSpeechWarning(null);
        textBeforeSpeechRef.current = input;
        recognitionRef.current?.start();
        setIsRecording(true);
      } catch (err: any) {
        console.error("Speech recognition start error:", err);
        // If already started or another instance exists
        try {
          recognitionRef.current?.stop();
          setTimeout(() => {
            textBeforeSpeechRef.current = input;
            recognitionRef.current?.start();
            setIsRecording(true);
          }, 150);
        } catch {
          setSpeechWarning("Could not start microphone. Please check permissions.");
          setTimeout(() => setSpeechWarning(null), 4000);
          setIsRecording(false);
        }
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (isStreaming) {
      onStopStreaming();
      return;
    }

    const trimmed = input.trim();
    if (!trimmed && attachments.length === 0) return;

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    onSendMessage(trimmed, attachments, isImageGenMode);
    setInput("");
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      const isImage = file.type.startsWith("image/");

      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (!result) return;

        const newAtt: Attachment = {
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          data: result,
          type: isImage ? "image" : "file",
        };

        setAttachments((prev) => [...prev, newAtt]);
      };

      if (isImage) {
        reader.readAsDataURL(file);
      } else {
        // Read text/code files
        reader.readAsDataURL(file);
      }
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Handle paste image directly into chat
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            if (dataUrl) {
              const newAtt: Attachment = {
                id: `paste_${Date.now()}`,
                name: "Pasted Image.png",
                mimeType: file.type,
                size: file.size,
                data: dataUrl,
                type: "image",
              };
              setAttachments((prev) => [...prev, newAtt]);
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const canSubmit = (input.trim().length > 0 || attachments.length > 0) && !isStreaming;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-4 md:pb-6">
      <div className="relative rounded-2xl border border-sky-500/30 bg-[#091325]/95 shadow-2xl shadow-sky-950/80 backdrop-blur-xl transition-all focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-500/20">
        {/* Speech / Input Warning Notice */}
        {speechWarning && (
          <div className="mx-3 mt-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between animate-fade-in">
            <span>{speechWarning}</span>
            <button
              onClick={() => setSpeechWarning(null)}
              className="text-amber-400 hover:text-amber-200 ml-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Attachment Previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2.5 p-3 border-b border-sky-950/80">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative group/thumb rounded-xl overflow-hidden border border-sky-500/30 bg-[#0c1830] flex items-center p-1.5 gap-2 max-w-[200px]"
              >
                {att.type === "image" ? (
                  <img
                    src={att.data}
                    alt={att.name}
                    className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#112244] flex items-center justify-center flex-shrink-0">
                    <FileText className="w-5 h-5 text-sky-300" />
                  </div>
                )}
                <span className="text-xs text-slate-200 truncate pr-4">
                  {att.name}
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-[#070c18]/90 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Textarea */}
        <div className="flex items-end px-3 pt-3 pb-2 gap-2">
          <textarea
            ref={textareaRef}
            id="chat-input-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              isImageGenMode
                ? "Describe the image you want Slothasf Vision Studio to create..."
                : isRecording
                ? "Listening to your voice..."
                : "Ask Slothasf AI anything, write code, analyze data, or upload files..."
            }
            rows={1}
            className="w-full max-h-48 resize-none bg-transparent text-slate-100 placeholder-slate-500 text-[15px] leading-relaxed focus:outline-none py-1.5 px-1"
          />
        </div>

        {/* Control toolbar */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1 text-xs">
          {/* Left tools: Attach, Web Search, Image Gen, Voice */}
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,text/*,.pdf,.json,.csv,.py,.js,.ts,.tsx,.html"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload-input"
            />
            <button
              id="attach-file-button"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach image or document"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-[#0f1f3d] transition-colors"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            {/* Web Search Grounding Toggle */}
            <button
              id="toggle-search-button"
              type="button"
              onClick={onToggleSearch}
              title={useSearch ? "Web Search: ON" : "Enable Web Search"}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                useSearch
                  ? "bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm shadow-sky-500/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-[#0f1f3d]"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Search {useSearch ? "On" : ""}</span>
            </button>

            {/* Image Generation Mode Toggle */}
            <button
              id="toggle-image-gen-button"
              type="button"
              onClick={onToggleImageGen}
              title={
                isImageGenMode
                  ? "Image Mode: ON"
                  : "Switch to Slothasf Image Studio"
              }
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                isImageGenMode
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-[#0f1f3d]"
              }`}
            >
              <SlothasfSleepingIcon className="w-4 h-3 text-cyan-400" />
              <span>{isImageGenMode ? "Vision Mode" : "Vision Studio"}</span>
            </button>

            {/* Voice Dictation (Voice-to-Text) */}
            <button
              id="voice-dictation-button"
              type="button"
              onClick={toggleRecording}
              title={isRecording ? "Stop dictation" : "Voice-to-Text (Dictate prompt)"}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                isRecording
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-sm shadow-rose-950/60"
                  : "text-slate-400 hover:text-slate-200 hover:bg-[#0f1f3d]"
              }`}
            >
              {isRecording ? (
                <>
                  <MicOff className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                  <span className="font-medium text-rose-200">Listening...</span>
                  <span className="flex gap-0.5 items-end h-2.5 ml-0.5">
                    <span
                      className="w-0.5 h-1.5 bg-rose-400 animate-bounce"
                      style={{ animationDuration: "0.6s", animationDelay: "0ms" }}
                    />
                    <span
                      className="w-0.5 h-2.5 bg-rose-400 animate-bounce"
                      style={{ animationDuration: "0.6s", animationDelay: "150ms" }}
                    />
                    <span
                      className="w-0.5 h-2 bg-rose-400 animate-bounce"
                      style={{ animationDuration: "0.6s", animationDelay: "300ms" }}
                    />
                  </span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Voice</span>
                </>
              )}
            </button>
          </div>

          {/* Right tool: Send / Stop Button */}
          <div className="flex items-center gap-2">
            {isStreaming ? (
              <button
                id="stop-streaming-button"
                type="button"
                onClick={onStopStreaming}
                title="Stop response"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-medium shadow-md transition-all"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="text-xs">Stop</span>
              </button>
            ) : (
              <button
                id="send-message-button"
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                title="Send message (Enter)"
                className={`p-2 rounded-xl flex items-center justify-center transition-all ${
                  canSubmit
                    ? "bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 font-semibold shadow-md shadow-sky-500/30 hover:scale-105 active:scale-95"
                    : "bg-[#0b162c] text-slate-600 cursor-not-allowed"
                }`}
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500 px-3 pt-2">
        <span>Slothasf AI Cognitive Architecture • Live Search Connected</span>
        <span>Shift + Enter for new line</span>
      </div>
    </div>
  );
}
