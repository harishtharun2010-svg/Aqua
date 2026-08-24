import { useEffect, useState } from "react";
import { SlothasfSleepingIcon } from "./SlothasfLogo";
import { Sparkles } from "lucide-react";

interface LoadingScreenProps {
  onComplete?: () => void;
  minDurationMs?: number;
}

export function LoadingScreen({ onComplete, minDurationMs = 1200 }: LoadingScreenProps) {
  const [progress, setProgress] = useState(15);
  const [statusIndex, setStatusIndex] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  const statusMessages = [
    "Initializing Slothasf Neural Core...",
    "Warming up reasoning engine...",
    "Loading memory & context embeddings...",
    "Ready to assist.",
  ];

  useEffect(() => {
    // Progress increment timer
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        const step = Math.floor(Math.random() * 20) + 10;
        return Math.min(100, prev + step);
      });
    }, 180);

    // Status message cycler
    const statusInterval = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % statusMessages.length);
    }, 380);

    // Completion timeout
    const finishTimer = setTimeout(() => {
      setFadeOut(true);
      const closeTimer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 400);
      return () => clearTimeout(closeTimer);
    }, minDurationMs);

    return () => {
      clearInterval(progressInterval);
      clearInterval(statusInterval);
      clearTimeout(finishTimer);
    };
  }, [minDurationMs, onComplete]);

  return (
    <div
      id="app-loading-screen"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070c18] transition-opacity duration-400 select-none ${
        fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Background ambient glow */}
      <div className="absolute w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute w-72 h-72 rounded-full bg-blue-600/10 blur-2xl pointer-events-none -top-10 -left-10" />

      <div className="relative z-10 flex flex-col items-center max-w-sm px-6 text-center space-y-6">
        {/* Animated Brand Icon */}
        <div className="relative">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-b from-[#13284d] to-[#081226] border border-cyan-500/30 flex items-center justify-center p-3.5 shadow-2xl shadow-cyan-950/80 ring-1 ring-cyan-400/20">
            <SlothasfSleepingIcon className="w-full h-full text-cyan-300 animate-pulse" />
          </div>
          {/* Subtle spinning accent ring */}
          <div className="absolute -inset-2 rounded-[28px] border border-cyan-400/20 animate-spin" style={{ animationDuration: "8s" }} />
        </div>

        {/* Title & Brand */}
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center justify-center gap-2">
            <span>Slothasf AI</span>
            <Sparkles className="w-4 h-4 text-cyan-400" />
          </h1>
          <p className="text-xs text-neutral-400 font-mono">
            {statusMessages[statusIndex]}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="w-48 sm:w-56 space-y-2">
          <div className="h-1.5 w-full bg-neutral-800/80 rounded-full overflow-hidden p-0.5">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 rounded-full transition-all duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-neutral-500 font-mono">
            <span>STARTING</span>
            <span>{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
