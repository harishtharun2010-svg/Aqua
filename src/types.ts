export type Role = "user" | "assistant" | "system";

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  data: string; // base64 or data URL
  type: "image" | "file";
}

export interface GroundingSource {
  title?: string;
  uri?: string;
}

export type FeedbackRating = "positive" | "negative";

export interface ReasoningFeedback {
  id?: string;
  messageId: string;
  rating: FeedbackRating;
  tags: string[];
  note?: string;
  promptSnippet?: string;
  responseSnippet?: string;
  timestamp: number;
}

export interface MessageVersion {
  content: string;
  attachments?: Attachment[];
  timestamp: number;
  assistantResponse?: Message;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  groundingSources?: GroundingSource[];
  isStreaming?: boolean;
  isError?: boolean;
  feedback?: ReasoningFeedback;
  versions?: MessageVersion[];
  currentVersionIndex?: number;
  generatedImage?: {
    url: string;
    prompt: string;
    aspectRatio?: string;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  isPinned?: boolean;
  model: string;
  systemInstruction?: string;
  personaId?: string;
}

export interface Persona {
  id: string;
  name: string;
  icon: string;
  description: string;
  systemInstruction: string;
  category: "general" | "coding" | "writing" | "learning" | "business";
}

export interface ReasoningProfile {
  totalSignals: number;
  positiveCount: number;
  negativeCount: number;
  alignmentScore: number; // 0 - 100%
  reasoningPace: "concise" | "balanced" | "deep";
  codeStrictness: "minimal" | "standard" | "exhaustive";
  stepByStepDeduction: boolean;
  continuousLearningActive: boolean;
  learnedRules: string[];
  topFeedbackTags: { tag: string; count: number }[];
  lastUpdated: number;
}

export interface AppSettings {
  theme: "dark" | "light" | "system";
  defaultModel: string;
  useSearchByDefault: boolean;
  defaultThinkingLevel: "OFF" | "LOW" | "HIGH";
  soundEffects: boolean;
  codeLineNumbers: boolean;
  streamSpeed: "instant" | "normal" | "slow";
  speechVoice?: string;
  adaptiveReasoningEnabled: boolean;
}
