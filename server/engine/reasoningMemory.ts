import { ReasoningFeedbackInput, ReasoningProfileData } from "../types";

export const DEFAULT_LEARNED_RULES: string[] = [
  "Prioritize complete, working, production-grade implementations without leaving placeholder comments.",
  "State solutions and core findings directly before providing step-by-step rationales.",
  "When providing code, include clear TypeScript interfaces and type safety.",
  "For complex algorithmic or mathematical queries, lay out explicit deductive derivations.",
];

export class ReasoningMemoryManager {
  private feedbackLog: ReasoningFeedbackInput[] = [];
  private profile: ReasoningProfileData = {
    totalSignals: 4,
    positiveCount: 4,
    negativeCount: 0,
    alignmentScore: 100,
    reasoningPace: "balanced",
    codeStrictness: "standard",
    stepByStepDeduction: true,
    continuousLearningActive: true,
    learnedRules: [...DEFAULT_LEARNED_RULES],
    topFeedbackTags: [
      { tag: "Clean code structure", count: 3 },
      { tag: "Accurate step-by-step logic", count: 2 },
      { tag: "Optimal explanation depth", count: 2 },
    ],
    lastUpdated: Date.now(),
  };

  /**
   * Get current reasoning profile
   */
  getProfile(): ReasoningProfileData {
    return { ...this.profile };
  }

  /**
   * Record a new user feedback signal and auto-distill insights
   */
  recordFeedback(input: ReasoningFeedbackInput): ReasoningProfileData {
    const entry: ReasoningFeedbackInput = {
      ...input,
      timestamp: input.timestamp || Date.now(),
    };
    this.feedbackLog.push(entry);

    // Update counts
    if (entry.rating === "positive") {
      this.profile.positiveCount += 1;
    } else {
      this.profile.negativeCount += 1;
    }
    this.profile.totalSignals += 1;

    // Calculate alignment score (weighted positive ratio)
    const ratio =
      this.profile.totalSignals > 0
        ? (this.profile.positiveCount / this.profile.totalSignals) * 100
        : 100;
    this.profile.alignmentScore = Math.min(100, Math.max(0, Math.round(ratio)));

    // Update top feedback tags
    for (const tag of entry.tags || []) {
      const existing = this.profile.topFeedbackTags.find((t) => t.tag === tag);
      if (existing) {
        existing.count += 1;
      } else {
        this.profile.topFeedbackTags.push({ tag, count: 1 });
      }
    }
    this.profile.topFeedbackTags.sort((a, b) => b.count - a.count);

    // Continuous learning auto-distillation if active
    if (this.profile.continuousLearningActive) {
      this.autoDistillRuleFromFeedback(entry);
    }

    this.profile.lastUpdated = Date.now();
    return this.getProfile();
  }

  /**
   * Update profile parameters directly
   */
  updateProfile(updates: Partial<ReasoningProfileData>): ReasoningProfileData {
    this.profile = {
      ...this.profile,
      ...updates,
      lastUpdated: Date.now(),
    };
    return this.getProfile();
  }

  /**
   * Add a custom learned rule
   */
  addRule(rule: string): ReasoningProfileData {
    const trimmed = rule.trim();
    if (trimmed && !this.profile.learnedRules.includes(trimmed)) {
      this.profile.learnedRules.push(trimmed);
      this.profile.lastUpdated = Date.now();
    }
    return this.getProfile();
  }

  /**
   * Remove a learned rule
   */
  removeRule(index: number): ReasoningProfileData {
    if (index >= 0 && index < this.profile.learnedRules.length) {
      this.profile.learnedRules.splice(index, 1);
      this.profile.lastUpdated = Date.now();
    }
    return this.getProfile();
  }

  /**
   * Reset learned profile to defaults
   */
  resetProfile(): ReasoningProfileData {
    this.feedbackLog = [];
    this.profile = {
      totalSignals: 0,
      positiveCount: 0,
      negativeCount: 0,
      alignmentScore: 100,
      reasoningPace: "balanced",
      codeStrictness: "standard",
      stepByStepDeduction: true,
      continuousLearningActive: true,
      learnedRules: [...DEFAULT_LEARNED_RULES],
      topFeedbackTags: [],
      lastUpdated: Date.now(),
    };
    return this.getProfile();
  }

  /**
   * Distill new rule from feedback tags and notes
   */
  private autoDistillRuleFromFeedback(entry: ReasoningFeedbackInput): void {
    if (entry.rating === "negative") {
      if (entry.tags.includes("Too verbose") || entry.tags.includes("Unnecessary fluff")) {
        this.addRule("Eliminate conversational filler; deliver compact, high-density explanations.");
        this.profile.reasoningPace = "concise";
      }
      if (entry.tags.includes("Lacked depth") || entry.tags.includes("Too shallow")) {
        this.addRule("Provide exhaustive analysis, comprehensive proofs, and deep technical context.");
        this.profile.reasoningPace = "deep";
      }
      if (entry.tags.includes("Incomplete code") || entry.tags.includes("Missing edge cases")) {
        this.addRule("Always supply full, end-to-end code files with thorough edge-case handling.");
        this.profile.codeStrictness = "exhaustive";
      }
      if (entry.tags.includes("Flawed logic") || entry.tags.includes("Incorrect math")) {
        this.addRule("Double-check all mathematical computations and state explicit verification steps.");
        this.profile.stepByStepDeduction = true;
      }
    } else if (entry.rating === "positive") {
      if (entry.tags.includes("Great step-by-step logic")) {
        this.profile.stepByStepDeduction = true;
      }
      if (entry.tags.includes("Clean code structure")) {
        this.addRule("Maintain modular architecture with explicit naming conventions and type safety.");
      }
    }

    if (entry.note && entry.note.trim().length > 10) {
      const customRule = `User feedback constraint: ${entry.note.trim()}`;
      if (!this.profile.learnedRules.includes(customRule)) {
        // Keep max 8 active rules
        if (this.profile.learnedRules.length >= 8) {
          this.profile.learnedRules.shift();
        }
        this.profile.learnedRules.push(customRule);
      }
    }
  }

  /**
   * Generate dynamic reasoning guidelines for the system prompt
   */
  buildAdaptiveReasoningPrompt(clientProfile?: Partial<ReasoningProfileData>): string {
    const eff = { ...this.profile, ...clientProfile };

    if (!eff.continuousLearningActive && (!eff.learnedRules || eff.learnedRules.length === 0)) {
      return "";
    }

    const paceDirectives: Record<string, string> = {
      concise: "Prioritize brevity, dense information transfer, and immediate answers.",
      balanced: "Provide balanced explanations with clear context and clean takeaways.",
      deep: "Perform deep, multi-layered exploratory reasoning with first-principles derivation and thorough proof.",
    };

    const codeDirectives: Record<string, string> = {
      minimal: "Provide minimal, concise code snippets focusing solely on the critical logic.",
      standard: "Provide idiomatic, well-structured, production-ready code with essential error handling.",
      exhaustive: "Provide comprehensive, self-contained, enterprise-grade implementations with full TypeScript types, defensive edge-case handling, and unit test suggestions.",
    };

    const lines: string[] = [
      "### SLOTHASF ADAPTIVE REASONING & USER COGNITIVE PROFILE (LEARNED FROM FEEDBACK):",
      `- **Reasoning Depth Mode**: ${paceDirectives[eff.reasoningPace] || paceDirectives.balanced}`,
      `- **Code Generation Strictness**: ${codeDirectives[eff.codeStrictness] || codeDirectives.standard}`,
      `- **Step-by-Step Logic**: ${
        eff.stepByStepDeduction
          ? "Always show visible deduction steps, intermediate reasoning stages, and logical progression."
          : "Deliver direct conclusions unless step-by-step explanation is explicitly requested."
      }`,
    ];

    if (eff.learnedRules && eff.learnedRules.length > 0) {
      lines.push("\n**Active Cognitive Alignment Rules (Formulated from User Feedback Data)**:");
      eff.learnedRules.forEach((rule, idx) => {
        lines.push(`${idx + 1}. ${rule}`);
      });
    }

    return lines.join("\n");
  }
}

export const reasoningMemory = new ReasoningMemoryManager();
