import { useState } from "react";
import {
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Check,
  X,
  BrainCircuit,
  Send,
} from "lucide-react";
import { FeedbackRating, ReasoningFeedback } from "../types";
import {
  POSITIVE_FEEDBACK_TAGS,
  NEGATIVE_FEEDBACK_TAGS,
} from "../utils/reasoning";

interface FeedbackPopoverProps {
  messageId: string;
  rating: FeedbackRating;
  promptSnippet?: string;
  responseSnippet?: string;
  onClose: () => void;
  onSubmit: (feedback: ReasoningFeedback) => void;
}

export function FeedbackPopover({
  messageId,
  rating,
  promptSnippet,
  responseSnippet,
  onClose,
  onSubmit,
}: FeedbackPopoverProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const availableTags =
    rating === "positive" ? POSITIVE_FEEDBACK_TAGS : NEGATIVE_FEEDBACK_TAGS;

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSave = () => {
    const feedback: ReasoningFeedback = {
      messageId,
      rating,
      tags: selectedTags,
      note: note.trim() || undefined,
      promptSnippet: promptSnippet?.slice(0, 200),
      responseSnippet: responseSnippet?.slice(0, 300),
      timestamp: Date.now(),
    };

    onSubmit(feedback);
    setSubmitted(true);
    setTimeout(() => {
      onClose();
    }, 1400);
  };

  return (
    <div className="relative mt-2 p-3 rounded-2xl bg-[#0a1428] border border-sky-500/40 shadow-xl shadow-sky-950/80 text-xs text-slate-200 w-full max-w-md animate-fade-in backdrop-blur-xl z-20">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-sky-950/80">
        <div className="flex items-center gap-1.5 font-medium text-sky-200">
          {rating === "positive" ? (
            <ThumbsUp className="w-3.5 h-3.5 text-sky-400 fill-sky-400/20" />
          ) : (
            <ThumbsDown className="w-3.5 h-3.5 text-rose-400 fill-rose-400/20" />
          )}
          <span>
            {rating === "positive"
              ? "What worked well in this reasoning?"
              : "How can Slothasf improve reasoning here?"}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-200 p-0.5 rounded"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {submitted ? (
        <div className="py-4 text-center space-y-1.5 animate-fade-in">
          <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/50 flex items-center justify-center mx-auto text-sky-300">
            <Check className="w-4 h-4" />
          </div>
          <p className="font-semibold text-slate-100">
            Reasoning Memory Updated!
          </p>
          <p className="text-[11px] text-slate-400">
            Slothasf AI will calibrate its logic depth and style for future turns.
          </p>
        </div>
      ) : (
        <div className="pt-2.5 space-y-2.5">
          {/* Quick Tag Pills */}
          <div className="flex flex-wrap gap-1.5">
            {availableTags.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                    isSelected
                      ? rating === "positive"
                        ? "bg-sky-500/25 border border-sky-400/60 text-sky-200 shadow-sm shadow-sky-500/10"
                        : "bg-rose-500/25 border border-rose-400/60 text-rose-200 shadow-sm shadow-rose-500/10"
                      : "bg-[#060c18] border border-sky-950/80 text-slate-400 hover:text-slate-200 hover:border-sky-800"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {/* Optional Note */}
          <div className="relative">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add specific reasoning instruction (optional)..."
              className="w-full pl-2.5 pr-8 py-1.5 rounded-xl bg-[#060c18] border border-sky-950/80 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/50"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
              }}
            />
            <button
              onClick={handleSave}
              title="Submit feedback"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors"
            >
              <Send className="w-3 h-3" />
            </button>
          </div>

          {/* Footer note */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
            <span className="flex items-center gap-1">
              <BrainCircuit className="w-3 h-3 text-cyan-400" />
              Continuous Cognitive Alignment Active
            </span>
            <button
              onClick={handleSave}
              className="text-sky-300 hover:text-sky-200 font-semibold"
            >
              Save & Calibrate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
