export type SlothasfModelCategory =
  | "flagship"
  | "fast"
  | "reasoning"
  | "thinking"
  | "coding"
  | "autonomous";

export interface SlothasfModelDefinition {
  id: string;
  name: string;
  version: string;
  badge: string;
  description: string;
  category: SlothasfModelCategory;
  thinkingLevel?: "LOW" | "HIGH";
  temperature?: number;
  systemDirective?: string;
  specialty: string;
  contextWindow: string;
}

export interface AttachmentInput {
  id?: string;
  name?: string;
  type?: "image" | "file";
  mimeType?: string;
  data: string; // base64
}

export interface ChatMessageInput {
  role: "user" | "assistant" | "system";
  content: string;
  attachments?: AttachmentInput[];
}

export interface ReasoningFeedbackInput {
  messageId: string;
  rating: "positive" | "negative";
  tags: string[];
  note?: string;
  promptSnippet?: string;
  responseSnippet?: string;
  timestamp?: number;
}

export interface ReasoningProfileData {
  totalSignals: number;
  positiveCount: number;
  negativeCount: number;
  alignmentScore: number;
  reasoningPace: "concise" | "balanced" | "deep";
  codeStrictness: "minimal" | "standard" | "exhaustive";
  stepByStepDeduction: boolean;
  continuousLearningActive: boolean;
  learnedRules: string[];
  topFeedbackTags: { tag: string; count: number }[];
  lastUpdated: number;
}

export interface ChatStreamRequest {
  messages: ChatMessageInput[];
  model?: string;
  systemInstruction?: string;
  useSearch?: boolean;
  thinkingLevel?: "OFF" | "LOW" | "HIGH";
  reasoningProfile?: Partial<ReasoningProfileData>;
}

export interface GroundingSourceOutput {
  title: string;
  uri: string;
}

