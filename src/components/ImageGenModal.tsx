import { useState } from "react";
import { X, Download, MessageSquarePlus, Loader2, Image as ImageIcon } from "lucide-react";
import { SlothClawIcon } from "./SlothClawIcon";

interface ImageGenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertToChat: (imageUrl: string, prompt: string, aspectRatio: string) => void;
}

const STYLE_PRESETS = [
  "Photorealistic 8k",
  "Cyberpunk neon",
  "Anime studio style",
  "3D Pixar render",
  "Watercolor painting",
  "Minimalist vector illustration",
  "Dark fantasy concept art",
  "Cinematic documentary photography",
];

const ASPECT_RATIOS = [
  { id: "1:1", label: "1:1 Square", icon: "aspect-square" },
  { id: "16:9", label: "16:9 Landscape", icon: "aspect-video" },
  { id: "9:16", label: "9:16 Portrait", icon: "aspect-[9/16]" },
  { id: "4:3", label: "4:3 Classic", icon: "aspect-[4/3]" },
  { id: "3:4", label: "3:4 Tall", icon: "aspect-[3/4]" },
];

export function ImageGenModal({
  isOpen,
  onClose,
  onInsertToChat,
}: ImageGenModalProps) {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState<string>("1:1");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/image/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), aspectRatio }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate image.");
      }

      setGeneratedImage(data.imageUrl);
    } catch (err: any) {
      console.error("Image generation error:", err);
      setErrorMsg(err.message || "Failed to create image.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInsert = () => {
    if (generatedImage && prompt) {
      onInsertToChat(generatedImage, prompt, aspectRatio);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        id="image-gen-modal-card"
        className="w-full max-w-2xl rounded-3xl bg-neutral-900 border border-neutral-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-neutral-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 p-1.5">
              <SlothClawIcon className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="font-bold text-base">Slothasf Generative Vision Studio</h2>
              <p className="text-[11px] text-neutral-400">
                Synthesize high-resolution visual art using Slothasf Vision Studio
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-neutral-300">
          {/* Prompt input */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-200 uppercase tracking-wider">
              Image Prompt
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A futuristic cyber cafe in Tokyo during heavy rain, neon reflections on puddles, warm cozy interior, 8k resolution..."
              rows={3}
              className="w-full p-3.5 rounded-2xl bg-neutral-800 border border-neutral-700 text-neutral-100 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500 leading-relaxed"
            />
          </div>

          {/* Quick Style Tags */}
          <div>
            <span className="text-[11px] text-neutral-400 block mb-2 font-medium">
              Add Style Modifiers:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STYLE_PRESETS.map((style) => (
                <button
                  key={style}
                  onClick={() =>
                    setPrompt((prev) =>
                      prev ? `${prev}, ${style}` : style
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700 text-[11px] text-neutral-300 transition-colors"
                >
                  + {style}
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-200 uppercase tracking-wider">
              Aspect Ratio
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {ASPECT_RATIOS.map((ar) => (
                <button
                  key={ar.id}
                  onClick={() => setAspectRatio(ar.id)}
                  className={`p-2.5 rounded-xl border text-center font-medium transition-all ${
                    aspectRatio === ar.id
                      ? "bg-purple-500/20 border-purple-500/50 text-purple-300 shadow-sm"
                      : "bg-neutral-800/60 border-neutral-700/60 text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <div className="text-xs font-semibold">{ar.id}</div>
                  <div className="text-[10px] text-neutral-500 mt-0.5">
                    {ar.label.split(" ")[1]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          {/* Generated Result Preview */}
          {generatedImage && (
            <div className="space-y-3 pt-2">
              <div className="rounded-2xl overflow-hidden bg-black/60 border border-neutral-700/80 flex items-center justify-center p-2">
                <img
                  src={generatedImage}
                  alt={prompt}
                  className="max-h-[360px] w-auto rounded-xl object-contain"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <a
                  href={generatedImage}
                  download="generated-image.png"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold transition-colors"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Download Image</span>
                </a>

                <button
                  onClick={handleInsert}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold shadow-md transition-colors"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Send to Chat</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer with Generate Button */}
        <div className="p-4 border-t border-neutral-800 flex items-center justify-between bg-neutral-950/60">
          <span className="text-[11px] text-neutral-500">
            Free • Powered by Gemini Image Generation
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
            >
              Cancel
            </button>

            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isGenerating}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold shadow-md transition-all ${
                !prompt.trim() || isGenerating
                  ? "bg-neutral-800 text-neutral-500 cursor-not-allowed"
                  : "bg-purple-600 hover:bg-purple-500 text-white hover:scale-102"
              }`}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Visual Art...</span>
                </>
              ) : (
                <>
                  <SlothClawIcon className="w-4 h-4" />
                  <span>Generate Image</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
