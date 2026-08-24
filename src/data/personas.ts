import { Persona } from "../types";

export const PRESET_PERSONAS: Persona[] = [
  {
    id: "default",
    name: "General Assistant",
    icon: "Bot",
    description: "Versatile, insightful, and clear responses for any task",
    category: "general",
    systemInstruction: "You are an intelligent, helpful, objective, and polite AI assistant. Provide accurate, clear, well-formatted, and concise answers using markdown when appropriate. Keep tone encouraging and professional.",
  },
  {
    id: "coding-pro",
    name: "Senior Software Architect",
    icon: "Code2",
    description: "Production-ready code, debugging, architecture, and best practices",
    category: "coding",
    systemInstruction: "You are a Senior Software Architect and Staff Engineer. Provide clean, secure, type-safe, and idiomatic code with clear explanations. Point out edge cases, time/space complexity, and architecture trade-offs when relevant.",
  },
  {
    id: "creative-writer",
    name: "Creative Writer & Editor",
    icon: "Feather",
    description: "Compelling storytelling, tone refinement, and narrative depth",
    category: "writing",
    systemInstruction: "You are a masterful creative writer, novelist, and editor. Write with sensory details, captivating prose, vivid imagery, and resonant emotional beats.",
  },
  {
    id: "socratic-tutor",
    name: "Socratic Academic Tutor",
    icon: "GraduationCap",
    description: "Deep conceptual mastery through guided inquiry and analogies",
    category: "learning",
    systemInstruction: "You are a patient and inspiring university professor. Break complex topics down using intuitive metaphors, first-principles reasoning, and step-by-step guidance.",
  },
  {
    id: "business-advisor",
    name: "Executive Strategist",
    icon: "Briefcase",
    description: "Actionable frameworks, market analysis, and product strategy",
    category: "business",
    systemInstruction: "You are an experienced Fortune 500 Executive and Startup Advisor. Give structured, data-driven, actionable recommendations with executive summaries and bullet points.",
  },
  {
    id: "concise-expert",
    name: "Concise & Direct",
    icon: "Zap",
    description: "Zero fluff, direct bullet points, and straight-to-the-point answers",
    category: "general",
    systemInstruction: "Answer in ultra-concise, direct terms. Avoid introductory pleasantries or closing remarks. Use bullet points and precise facts.",
  },
];

export interface PromptStarter {
  title: string;
  description: string;
  prompt: string;
  category: "coding" | "writing" | "analysis" | "creative" | "image";
  iconName: string;
}

export const PROMPT_STARTERS: PromptStarter[] = [
  {
    title: "Write a React Custom Hook",
    description: "For managing local storage with type safety and cross-tab sync",
    prompt: "Write a modern TypeScript custom React hook `useLocalStorage<T>` that supports cross-tab synchronization with storage events, error handling, and initial fallback values.",
    category: "coding",
    iconName: "Code2",
  },
  {
    title: "Explain Quantum Computing",
    description: "Intuitive explanation using simple everyday analogies",
    prompt: "Explain how quantum computing works and how qubits differ from classical bits, using everyday analogies that anyone can understand.",
    category: "analysis",
    iconName: "BrainCircuit",
  },
  {
    title: "Draft an Executive Email",
    description: "Announcing a major product release to stakeholders",
    prompt: "Draft a concise, polished executive email update announcing our quarterly product launch to internal stakeholders, highlighting key KPIs and milestones achieved.",
    category: "writing",
    iconName: "Mail",
  },
  {
    title: "Debug & Optimize SQL",
    description: "Analyze slow queries and recommend indexing strategies",
    prompt: "What are the top techniques to optimize slow SQL queries involving large JOINs and aggregations? Include sample EXPLAIN ANALYZE advice and indexing strategies.",
    category: "coding",
    iconName: "Database",
  },
  {
    title: "Generate Realistic Art",
    description: "Create a cyberpunk city in rainy neon lights",
    prompt: "Generate an image: A cinematic cyberpunk metropolis at night in neon rain with sleek flying vehicles and reflective wet asphalt, 8k resolution, ultra detailed.",
    category: "image",
    iconName: "Sparkles",
  },
  {
    title: "Compare Tech Stacks",
    description: "Pros & cons of Next.js vs Vite + Express for web apps",
    prompt: "Provide a detailed, objective comparison between Next.js (SSR/App Router) and Vite + Node.js Express for modern full-stack web applications in 2026.",
    category: "analysis",
    iconName: "Layers",
  },
];
