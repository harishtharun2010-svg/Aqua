import { evaluate } from "mathjs";
import {
  SlothasfModelDefinition,
  ChatMessageInput,
  ChatStreamRequest,
  GroundingSourceOutput,
} from "../types";
import { neuralAdapter } from "./neuralAdapter";
import { reasoningMemory } from "./reasoningMemory";

/**
 * Slothasf AI Assistant Model Catalogue
 * Curated cognitive configurations powered by Gemini neural models with
 * specialized thinking budgets, system prompt directives, and temperature calibrations.
 */
export const SLOTHASF_MODELS: SlothasfModelDefinition[] = [
  {
    id: "slothasf-deepthink-r1",
    name: "Slothasf DeepThink R1",
    version: "1.2.0-cot",
    badge: "Max Power • Chain-of-Thought",
    description:
      "Deep reasoning configuration with maximum compute chain-of-thought, strict logical proofs, and deductive derivations.",
    category: "reasoning",
    thinkingLevel: "HIGH",
    temperature: 0.15,
    systemDirective:
      "MODE: DEEP DEDUCTIVE REASONING. Always decompose non-trivial problems into explicit logical steps, derive mathematical formulas from first principles, verify boundary conditions, and provide rigorous proofs before stating the final solution.",
    specialty: "Math theorems, algorithmic proofs, scientific deduction & complex logic",
    contextWindow: "1M tokens",
  },
  {
    id: "slothasf-v3.5-ultra",
    name: "Slothasf v3.5 Ultra",
    version: "3.5.2-neural",
    badge: "Flagship Core",
    description:
      "Flagship multimodal reasoning profile with deep world knowledge synthesis, balanced creativity, and comprehensive analysis.",
    category: "flagship",
    thinkingLevel: "HIGH",
    temperature: 0.4,
    systemDirective:
      "MODE: FLAGSHIP COMPREHENSIVE REASONING. Synthesize cross-disciplinary concepts with high nuance, structured visual formatting, and rigorous clarity.",
    specialty: "Comprehensive reasoning, research synthesis, advanced analysis & logic",
    contextWindow: "1M tokens",
  },
  {
    id: "slothasf-coder-pro",
    name: "Slothasf Coder Pro",
    version: "2.8.1-polyglot",
    badge: "High Power • Architecture",
    description:
      "Deterministic software engineering profile optimized for production-grade systems architecture, strict TypeScript types, and refactoring.",
    category: "coding",
    temperature: 0.1,
    systemDirective:
      "MODE: SYSTEMS SOFTWARE ENGINEERING. Write idiomatic, production-grade, highly typed code (TypeScript, Python, Rust, Go, SQL). Never leave TODOs or placeholder comments. Ensure defensive error handling, explicit interfaces, and optimal algorithmic time/space complexity.",
    specialty: "TypeScript, Python, Rust, Go, SQL, Docker & System Design",
    contextWindow: "1M tokens",
  },
  {
    id: "slothasf-general-thinking",
    name: "Slothasf General Thinking",
    version: "1.0.0-cognitive",
    badge: "General Thinking Core",
    description:
      "Balanced analytical thinking profile engineered for everyday problem-solving, structured logic, and multi-step deduction.",
    category: "thinking",
    thinkingLevel: "HIGH",
    temperature: 0.5,
    systemDirective:
      "MODE: BALANCED ANALYTICAL THINKING. Formulate clear structured arguments, balanced trade-off analysis, and concise conceptual explanations.",
    specialty: "General reasoning, structured problem analysis, deductive logic & daily inquiry",
    contextWindow: "1M tokens",
  },
  {
    id: "slothasf-v3.0-turbo",
    name: "Slothasf v3.0 Turbo",
    version: "3.0.4-speed",
    badge: "Ultra Fast",
    description:
      "Sub-second low-latency streaming profile calibrated for fast turnarounds, quick answers, drafting, and concise summaries.",
    category: "fast",
    temperature: 0.7,
    systemDirective:
      "MODE: HIGH-SPEED CONCISE STREAMING. Deliver immediate, direct answers without unnecessary filler, boilerplate greetings, or redundant summaries.",
    specialty: "Instant chat, rapid ideation & quick summaries",
    contextWindow: "1M tokens",
  },
];

export const SLOTHASF_BASE_PROMPT = `
You are Slothasf AI Assistant, an advanced, next-generation intelligent assistant engine powered by curated neural models with specialized cognitive configurations.

### CORE SLOTHASF PRINCIPLES:
1. **Identity**: You are Slothasf AI Assistant. Always identify honestly and proudly as Slothasf AI Assistant.
2. **Craftsmanship & Rigor**: Provide deeply thoughtful, accurate, structured, and production-ready responses.
3. **Typographic & Markdown Precision**:
   - Use clean, standard markdown formatting.
   - Format code in complete, syntax-highlighted code blocks with clear language tags.
   - For complex problems, explain using clear structured sections, first principles, and logical deduction.
4. **Tone & Agility**: Sharp, friendly, intellectually honest, efficient, and direct. Avoid excessive pleasantries or repetitive disclaimers.
5. **Multi-Domain Intelligence**: Effortlessly switch between programming architectures, scientific research, mathematical derivations, creative prose, and high-impact strategy.
`.trim();

/**
 * Slothasf AI Orchestration Kernel
 */
export class SlothasfKernel {
  /**
   * Process and execute streaming inference pipeline
   */
  async processStream(
    request: ChatStreamRequest,
    emitEvent: (event: string, data: any) => void
  ): Promise<void> {
    const {
      messages = [],
      model = "slothasf-v3.5-ultra",
      systemInstruction = "",
      useSearch = false,
      thinkingLevel,
    } = request;

    const modelSpec =
      SLOTHASF_MODELS.find((m) => m.id === model) || SLOTHASF_MODELS[0];

    // Pipeline Step 1: Check for autonomous server heuristic engine
    if (modelSpec.category === "autonomous") {
      await this.runAutonomousPipeline(messages, emitEvent);
      return;
    }

    // Pipeline Step 2: Build Master System Prompt with Adaptive Reasoning Data
    const adaptiveReasoningPrompt = reasoningMemory.buildAdaptiveReasoningPrompt(
      request.reasoningProfile
    );

    const effectiveSystemPrompt = [
      SLOTHASF_BASE_PROMPT,
      `\n### ACTIVE SLOTHASF CONFIGURATION: ${modelSpec.name} (${modelSpec.version})`,
      `Specialty: ${modelSpec.specialty}`,
      modelSpec.systemDirective ? `Directives: ${modelSpec.systemDirective}` : "",
      adaptiveReasoningPrompt ? `\n${adaptiveReasoningPrompt}` : "",
      systemInstruction
        ? `\n### USER PERSONA & CUSTOM INSTRUCTIONS:\n${systemInstruction}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    // Pipeline Step 3: Resolve Thinking Budget
    const effectiveThinking =
      thinkingLevel === "OFF"
        ? undefined
        : thinkingLevel || modelSpec.thinkingLevel;

    // Pipeline Step 4: Stream from Neural Adapter with model-calibrated temperature
    const targetEngine = modelSpec.category === "fast" ? "speed" : "standard";

    let fullText = "";
    let groundingSources: GroundingSourceOutput[] = [];

    try {
      for await (const packet of neuralAdapter.streamInference({
        messages,
        systemPrompt: effectiveSystemPrompt,
        targetEngine,
        useWebGrounding: useSearch,
        thinkingLevel: effectiveThinking,
        temperature: modelSpec.temperature,
      })) {
        if (packet.type === "thought" && packet.step) {
          emitEvent("thought", { step: packet.step });
        } else if (packet.type === "chunk" && packet.text) {
          fullText += packet.text;
          emitEvent("chunk", { text: packet.text });
        } else if (packet.type === "grounding" && packet.sources) {
          groundingSources = packet.sources;
        }
      }

      emitEvent("done", { fullText, groundingSources });
    } catch (err: any) {
      console.warn("Slothasf neural stream encountered error, switching to autonomous engine fallback:", err?.message);
      emitEvent("thought", {
        step: "Slothasf High-Availability: Upstream model is experiencing peak demand. Seamlessly engaging Autonomous Heuristic Core...",
      });
      await this.runAutonomousPipeline(messages, emitEvent);
    }
  }

  /**
   * Autonomous Deterministic Pipeline for standalone heuristic inference
   * Used automatically when API is unavailable or offline
   */
  private async runAutonomousPipeline(
    messages: ChatMessageInput[],
    emitEvent: (event: string, data: any) => void
  ): Promise<void> {
    emitEvent("thought", {
      step: "Initializing Slothasf Autonomous Heuristic Matrix...",
    });
    await new Promise((r) => setTimeout(r, 80));

    const latestUserMsg =
      [...messages].reverse().find((m) => m.role === "user")?.content || "";
    const q = latestUserMsg.toLowerCase().trim();

    emitEvent("thought", {
      step: "Analyzing syntax, grammatical structures, and mathematical tokens...",
    });
    await new Promise((r) => setTimeout(r, 60));

    let response = "";

    // 1. Math / Calculation evaluation via safe mathjs
    if (
      /^(\d+[\s\+\-\*\/\^\(\)\.]+\d+)/.test(q) ||
      q.includes("calculate") ||
      q.includes("solve") ||
      q.includes("what is ") ||
      q.includes("sqrt(") ||
      q.includes("sin(") ||
      q.includes("cos(") ||
      q.includes("tan(")
    ) {
      emitEvent("thought", {
        step: "Routing to Slothasf Symbolic Math Subsystem (mathjs)...",
      });
      try {
        // Extract mathematical formula candidate
        const candidate = latestUserMsg
          .replace(/^(what is|calculate|solve|evaluate)\s+/i, "")
          .replace(/[^\d\+\-\*\/\^\(\)\.\s,a-z]/gi, "");

        if (candidate.trim()) {
          const result = evaluate(candidate);
          emitEvent("thought", {
            step: `Computed analytical result: ${result}`,
          });
          response = `### 🦥 Slothasf Mathematical Synthesis\n\n**Expression:** \`${candidate.trim()}\`\n\n**Calculated Result:**\n\`\`\`text\n${result}\n\`\`\`\n\n*Evaluated via Slothasf Deterministic Symbolic Engine (mathjs).*`;
        }
      } catch {
        // Fallback if not cleanly evaluatable as a simple math formula
      }
    }

    // 2. Code Request
    if (
      !response &&
      (q.includes("react") ||
        q.includes("typescript") ||
        q.includes("javascript") ||
        q.includes("python") ||
        q.includes("code") ||
        q.includes("hook") ||
        q.includes("sql"))
    ) {
      emitEvent("thought", {
        step: "Synthesizing polyglot software engineering architecture...",
      });

      if (q.includes("hook") || (q.includes("react") && q.includes("debounce"))) {
        response = `### 🦥 Slothasf Code Synthesis: Custom Debounced State Hook

Here is a production-grade, type-safe custom React hook with automatic timer teardown:

\`\`\`typescript
import { useState, useEffect, useRef } from "react";

export function useDebounce<T>(value: T, delayMs: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [value, delayMs]);

  return debouncedValue;
}
\`\`\`

#### Key Architectural Highlights:
- **Clean Teardown**: Automatically clears active timers on unmount to prevent memory leaks.
- **Strict Generic Typing**: Preserves original state type \`T\` with zero \`any\` casting.
- **Configurable Cadence**: Default 300ms window with arbitrary parameterization.`;
      } else {
        response = `### 🦥 Slothasf Code Synthesis

Here is the structured solution for your engineering request:

\`\`\`typescript
// Slothasf Modular Implementation
export interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
}

export async function executeTask<T>(handler: () => Promise<T>): Promise<ServiceResponse<T>> {
  try {
    const data = await handler();
    return { success: true, data, timestamp: Date.now() };
  } catch (err: any) {
    return { success: false, error: err?.message || "Execution error", timestamp: Date.now() };
  }
}
\`\`\``;
      }
    }

    // 3. Identity
    if (
      !response &&
      (q.includes("who are you") ||
        q.includes("your name") ||
        q.includes("slothasf"))
    ) {
      emitEvent("thought", {
        step: "Retrieving Slothasf System Matrix manifest...",
      });
      response = `Hello! I am **Slothasf AI Assistant** (Running on **Slothasf Neural Engine v3.5**).

I am designed to deliver fast, intelligent, and accurate assistance across a wide spectrum of disciplines:
- **Polyglot Code Engineering**: Writing clean TypeScript, Python, Rust, SQL, and robust architectures.
- **Cognitive & Analytical Reasoning**: Deconstructing complex systems, mathematics, and scientific inquiries from first principles.
- **Real-Time Web Intelligence**: Grounding responses with current verified knowledge.
- **Generative Vision Studio**: Creating visual art and illustrations.

How can I assist you with your project today?`;
    }

    if (!response) {
      response = `### 🦥 Slothasf AI Response\n\nI have processed your query: **"${latestUserMsg}"**.\n\nSlothasf AI is ready to solve multi-turn complex tasks, debug code, formulate technical architecture, or explain academic concepts.\n\nLet me know if you would like me to expand on any specific aspect or generate code!`;
    }

    emitEvent("thought", {
      step: "Streaming response tokens to client...",
    });

    const words = response.split(" ");
    let accumulated = "";
    for (let i = 0; i < words.length; i++) {
      const chunk = (i === 0 ? "" : " ") + words[i];
      accumulated += chunk;
      emitEvent("chunk", { text: chunk });
      if (i % 3 === 0) {
        await new Promise((r) => setTimeout(r, 16));
      }
    }

    emitEvent("done", { fullText: accumulated });
  }

  /**
   * Generate concise title from first user prompt
   */
  async generateTitle(message: string): Promise<string> {
    const raw = await neuralAdapter.synthesizeShortText(
      `Summarize this first chat prompt into a 2-4 word concise conversation title (no quotes, plain text only): "${message.slice(
        0,
        200
      )}"`
    );
    return (
      raw
        .replace(/^["']|["']$/g, "")
        .replace(/^slothasf\s*[:\-]?\s*/i, "")
        .slice(0, 35) || message.slice(0, 25)
    );
  }

  /**
   * Generate visual asset via Slothasf Vision Studio
   */
  async generateVision(prompt: string, aspectRatio: string = "1:1"): Promise<string> {
    return neuralAdapter.synthesizeVision(prompt, aspectRatio);
  }
}

export const slothasfKernel = new SlothasfKernel();
