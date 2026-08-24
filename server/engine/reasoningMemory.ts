import { ReasoningFeedbackInput, ReasoningProfileData } from "../types";

export const DEFAULT_LEARNED_RULES: string[] = [
  "Prioritize complete, working, production-grade implementations without leaving placeholder comments.",
  "State solutions and core findings directly before providing step-by-step rationales.",
  "When providing code, include clear TypeScript interfaces and type safety.",
  "For complex algorithmic or mathematical queries, lay out explicit deductive derivations.",
];

export function createDefaultProfile(): ReasoningProfileData {
  return {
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
}

export class ReasoningMemoryManager {
  // Session/Client isolated store to prevent cross-visitor prompt contamination
  private sessionProfiles: Map<string, ReasoningProfileData> = new Map();

  private getSessionProfile(sessionId: string = "default"): ReasoningProfileData {
    if (!this.sessionProfiles.has(sessionId)) {
      this.sessionProfiles.set(sessionId, createDefaultProfile());
    }
    return this.sessionProfiles.get(sessionId)!;
  }

  /**
   * Get current reasoning profile for a session
   */
  getProfile(sessionId: string = "default"): ReasoningProfileData {
    return { ...this.getSessionProfile(sessionId) };
  }

  /**
   * Record a new user feedback signal scoped to a session
   */
  recordFeedback(
    input: ReasoningFeedbackInput,
    sessionId: string = "default"
  ): ReasoningProfileData {
    const profile = this.getSessionProfile(sessionId);
    const entry: ReasoningFeedbackInput = {
      ...input,
      timestamp: input.timestamp || Date.now(),
    };

    // Update counts
    if (entry.rating === "positive") {
      profile.positiveCount += 1;
    } else {
      profile.negativeCount += 1;
    }
    profile.totalSignals += 1;

    // Calculate alignment score
    const ratio =
      profile.totalSignals > 0
        ? (profile.positiveCount / profile.totalSignals) * 100
        : 100;
    profile.alignmentScore = Math.min(100, Math.max(0, Math.round(ratio)));

    // Update top feedback tags
    for (const tag of entry.tags || []) {
      const existing = profile.topFeedbackTags.find((t) => t.tag === tag);
      if (existing) {
        existing.count += 1;
      } else {
        profile.topFeedbackTags.push({ tag, count: 1 });
      }
    }
    profile.topFeedbackTags.sort((a, b) => b.count - a.count);

    // Continuous learning auto-distillation if active
    if (profile.continuousLearningActive) {
      this.autoDistillRuleFromFeedback(profile, entry);
    }

    profile.lastUpdated = Date.now();
    return { ...profile };
  }

  /**
   * Update profile parameters for a session
   */
  updateProfile(
    updates: Partial<ReasoningProfileData>,
    sessionId: string = "default"
  ): ReasoningProfileData {
    const profile = this.getSessionProfile(sessionId);
    Object.assign(profile, updates, { lastUpdated: Date.now() });
    return { ...profile };
  }

  /**
   * Add a custom learned rule to a session profile
   */
  addRule(rule: string, sessionId: string = "default"): ReasoningProfileData {
    const profile = this.getSessionProfile(sessionId);
    const trimmed = rule.trim();
    if (trimmed && !profile.learnedRules.includes(trimmed)) {
      profile.learnedRules.push(trimmed);
      profile.lastUpdated = Date.now();
    }
    return { ...profile };
  }

  /**
   * Remove a learned rule
   */
  removeRule(index: number, sessionId: string = "default"): ReasoningProfileData {
    const profile = this.getSessionProfile(sessionId);
    if (index >= 0 && index < profile.learnedRules.length) {
      profile.learnedRules.splice(index, 1);
      profile.lastUpdated = Date.now();
    }
    return { ...profile };
  }

  /**
   * Reset learned profile to defaults for a session
   */
  resetProfile(sessionId: string = "default"): ReasoningProfileData {
    const fresh = createDefaultProfile();
    this.sessionProfiles.set(sessionId, fresh);
    return { ...fresh };
  }

  /**
   * Distill new rule from feedback tags and notes
   */
  private autoDistillRuleFromFeedback(
    profile: ReasoningProfileData,
    entry: ReasoningFeedbackInput
  ): void {
    if (entry.rating === "negative") {
      if (entry.tags.includes("Too verbose") || entry.tags.includes("Unnecessary fluff")) {
        if (!profile.learnedRules.includes("Eliminate conversational filler; deliver compact, high-density explanations.")) {
          profile.learnedRules.push("Eliminate conversational filler; deliver compact, high-density explanations.");
        }
        profile.reasoningPace = "concise";
      }
      if (entry.tags.includes("Lacked depth") || entry.tags.includes("Too shallow")) {
        if (!profile.learnedRules.includes("Provide exhaustive analysis, comprehensive proofs, and deep technical context.")) {
          profile.learnedRules.push("Provide exhaustive analysis, comprehensive proofs, and deep technical context.");
        }
        profile.reasoningPace = "deep";
      }
      if (entry.tags.includes("Incomplete code") || entry.tags.includes("Missing edge cases")) {
        if (!profile.learnedRules.includes("Always supply full, end-to-end code files with thorough edge-case handling.")) {
          profile.learnedRules.push("Always supply full, end-to-end code files with thorough edge-case handling.");
        }
        profile.codeStrictness = "exhaustive";
      }
      if (entry.tags.includes("Flawed logic") || entry.tags.includes("Incorrect math")) {
        if (!profile.learnedRules.includes("Double-check all mathematical computations and state explicit verification steps.")) {
          profile.learnedRules.push("Double-check all mathematical computations and state explicit verification steps.");
        }
        profile.stepByStepDeduction = true;
      }
    } else if (entry.rating === "positive") {
      if (entry.tags.includes("Great step-by-step logic")) {
        profile.stepByStepDeduction = true;
      }
      if (entry.tags.includes("Clean code structure")) {
        const rule = "Maintain modular architecture with explicit naming conventions and type safety.";
        if (!profile.learnedRules.includes(rule)) {
          profile.learnedRules.push(rule);
        }
      }
    }

    if (entry.note && entry.note.trim().length > 10) {
      const customRule = `User feedback constraint: ${entry.note.trim()}`;
      if (!profile.learnedRules.includes(customRule)) {
        if (profile.learnedRules.length >= 8) {
          profile.learnedRules.shift();
        }
        profile.learnedRules.push(customRule);
      }
    }
  }

  /**
   * Generate dynamic reasoning guidelines for the system prompt
   * Uses client's passed profile if provided, guaranteeing zero cross-session bleed.
   */
  buildAdaptiveReasoningPrompt(clientProfile?: Partial<ReasoningProfileData>): string {
    const eff = clientProfile || createDefaultProfile();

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
      `- **Reasoning Depth Mode**: ${paceDirectives[eff.reasoningPace || "balanced"] || paceDirectives.balanced}`,
      `- **Code Generation Strictness**: ${codeDirectives[eff.codeStrictness || "standard"] || codeDirectives.standard}`,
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
