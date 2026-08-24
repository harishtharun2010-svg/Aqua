import {
  Code2,
  BrainCircuit,
  Mail,
  Database,
  Layers,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { SlothClawIcon } from "./SlothClawIcon";
import { SlothasfLogo } from "./SlothasfLogo";
import { PROMPT_STARTERS, PRESET_PERSONAS, PromptStarter } from "../data/personas";

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string, isImageGen?: boolean) => void;
  activePersonaId: string;
  onSelectPersona: (personaId: string) => void;
}

export function WelcomeScreen({
  onSelectPrompt,
  activePersonaId,
  onSelectPersona,
}: WelcomeScreenProps) {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case "Code2":
        return <Code2 className="w-5 h-5 text-emerald-400" />;
      case "BrainCircuit":
        return <BrainCircuit className="w-5 h-5 text-sky-400" />;
      case "Mail":
        return <Mail className="w-5 h-5 text-amber-400" />;
      case "Database":
        return <Database className="w-5 h-5 text-indigo-400" />;
      case "Sparkles":
        return <SlothClawIcon className="w-5 h-5 text-purple-400" />;
      case "Layers":
        return <Layers className="w-5 h-5 text-teal-400" />;
      default:
        return <SlothClawIcon className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 md:py-12 flex flex-col items-center justify-center min-h-[70vh]">
      {/* Hero Brand Banner & Title */}
      <div className="text-center flex flex-col items-center space-y-4 mb-8">
        <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#0e1c38] via-[#091326] to-[#050b16] border border-sky-500/30 shadow-xl shadow-sky-950/60 flex items-center justify-center">
          <SlothasfLogo showText={true} className="scale-110" />
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 text-xs font-semibold tracking-wide">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
          <span>Slothasf Multi-Model Cognitive Suite • Neural v3.5</span>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-neutral-100">
          What can Slothasf AI solve for you?
        </h1>

        <p className="text-neutral-400 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
          Powered by Slothasf Multi-Model Cognitive Pipeline with deep chain-of-thought derivations,
          real-time search grounding, vision studio, and polyglot code synthesis.
        </p>
      </div>

      {/* Persona Presets Bar */}
      <div className="w-full mb-8">
        <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3 px-1">
          Choose AI Persona & Focus Mode
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {PRESET_PERSONAS.map((persona) => {
            const isActive = activePersonaId === persona.id;
            return (
              <button
                key={persona.id}
                id={`persona-btn-${persona.id}`}
                onClick={() => onSelectPersona(persona.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                  isActive
                    ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-sm"
                    : "bg-neutral-900/80 border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700"
                }`}
              >
                {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>{persona.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Suggested Prompt Cards */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {PROMPT_STARTERS.map((starter: PromptStarter, index: number) => (
          <button
            key={index}
            id={`starter-card-${index}`}
            onClick={() =>
              onSelectPrompt(starter.prompt, starter.category === "image")
            }
            className="group text-left p-4 rounded-2xl bg-neutral-900/70 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-neutral-800 group-hover:bg-neutral-700/80 flex items-center justify-center transition-colors">
                {getIcon(starter.iconName)}
              </div>
              <h3 className="font-semibold text-neutral-200 text-sm group-hover:text-emerald-400 transition-colors">
                {starter.title}
              </h3>
              <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                {starter.description}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-[11px] text-neutral-500 font-mono">
              <span className="capitalize">{starter.category}</span>
              <span className="opacity-0 group-hover:opacity-100 text-emerald-400 transition-opacity flex items-center gap-1 font-sans">
                Run prompt &rarr;
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Feature Highlights Footer */}
      <div className="mt-10 pt-6 border-t border-neutral-800/60 w-full flex flex-wrap items-center justify-center gap-6 text-xs text-neutral-400">
        <span className="flex items-center gap-1.5">
          <SlothClawIcon className="w-4 h-4 text-emerald-400" />
          Neural Cognitive Engine
        </span>
        <span className="flex items-center gap-1.5">
          <Globe className="w-4 h-4 text-sky-400" />
          Live Google Search
        </span>
        <span className="flex items-center gap-1.5">
          <SlothClawIcon className="w-4 h-4 text-purple-400" />
          Vision Studio
        </span>
        <span className="flex items-center gap-1.5">
          <Code2 className="w-4 h-4 text-teal-400" />
          Syntax Highlighting
        </span>
      </div>
    </div>
  );
}
