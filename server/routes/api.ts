import { Router } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import {
  SLOTHASF_MODELS,
  slothasfKernel,
} from "../engine/slothasfKernel";
import { reasoningMemory } from "../engine/reasoningMemory";
import { ChatStreamRequest, ReasoningFeedbackInput } from "../types";

export const apiRouter = Router();

// Helper to extract session ID for user-isolated reasoning preferences
function getSessionId(req: any): string {
  // Check session established by sessionMiddleware
  if (req.sessionId && typeof req.sessionId === "string" && req.sessionId.trim()) {
    return req.sessionId.trim();
  }
  const header = req.headers["x-session-id"] || req.headers["x-client-id"];
  if (typeof header === "string" && header.trim()) {
    return header.trim();
  }
  // Fallback to IP address if no header or session is present
  return req.ip || req.socket?.remoteAddress || "anon-client";
}

// Rate limiter for streaming chat requests (60 req / 15 min per trusted session / IP)
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: true },
  keyGenerator: (req) =>
    req.trustedSessionId ?? ipKeyGenerator(req.ip ?? req.socket?.remoteAddress ?? "127.0.0.1"),
  message: {
    error: "Chat request limit reached (60 requests per 15m). Please wait a moment before sending more messages.",
  },
});

// Rate limiter for image generation requests (20 req / 15 min per trusted session / IP)
const imageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: true },
  keyGenerator: (req) =>
    req.trustedSessionId ?? ipKeyGenerator(req.ip ?? req.socket?.remoteAddress ?? "127.0.0.1"),
  message: {
    error: "Image generation quota reached (20 images per 15m). Please wait a moment before synthesizing more visuals.",
  },
});

// General API rate limiter (200 req / 15 min per trusted session / IP)
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false, default: true },
  keyGenerator: (req) =>
    req.trustedSessionId ?? ipKeyGenerator(req.ip ?? req.socket?.remoteAddress ?? "127.0.0.1"),
});

apiRouter.use(generalLimiter);

// Engine Health Check
apiRouter.get("/health", (_req, res) => {
  res.json({
    status: "online",
    system: "Slothasf AI Assistant Core Engine",
    version: "3.5.2-neural",
    architecture: "Slothasf Multi-Model Cognitive Pipeline",
    timestamp: Date.now(),
  });
});

// Model Registry
apiRouter.get("/models", (_req, res) => {
  res.json({
    models: SLOTHASF_MODELS,
    defaultModel: "slothasf-v3.5-ultra",
  });
});

// Streaming Chat Endpoint (Server-Sent Events) with Rate Limiting
apiRouter.post("/chat/stream", chatLimiter, async (req, res) => {
  const requestBody = req.body as ChatStreamRequest;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const emitEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    await slothasfKernel.processStream(requestBody, emitEvent);
    res.end();
  } catch (error: any) {
    console.error("Slothasf Kernel processing error:", error);
    emitEvent("error", {
      message: error.message || "Slothasf AI Engine encountered an execution error.",
    });
    res.end();
  }
});

// Auto Title Generation
apiRouter.post("/chat/title", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== "string") {
      return res.json({ title: "New Conversation" });
    }
    const title = await slothasfKernel.generateTitle(message);
    res.json({ title });
  } catch {
    res.json({ title: "New Conversation" });
  }
});

// Slothasf Vision Studio Image Generation with Rate Limiting
apiRouter.post("/image/generate", imageLimiter, async (req, res) => {
  const { prompt, aspectRatio = "1:1" } = req.body;
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Image prompt is required." });
  }

  try {
    const imageUrl = await slothasfKernel.generateVision(prompt, aspectRatio);
    res.json({ imageUrl });
  } catch (error: any) {
    console.error("Slothasf Vision generation error:", error);
    res.status(500).json({
      error: error.message || "Failed to synthesize visual art in Slothasf Vision Studio.",
    });
  }
});

// ==========================================
// ADAPTIVE REASONING & USER FEEDBACK ENGINE (SESSION-SCOPED)
// ==========================================

// Get user reasoning intelligence profile (isolated per session)
apiRouter.get("/reasoning/profile", (req, res) => {
  const sessionId = getSessionId(req);
  const profile = reasoningMemory.getProfile(sessionId);
  res.json({ profile });
});

// Submit user feedback to train / calibrate future reasoning (isolated per session)
apiRouter.post("/reasoning/feedback", (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const feedbackData = req.body as ReasoningFeedbackInput;
    if (!feedbackData || !feedbackData.messageId || !feedbackData.rating) {
      return res.status(400).json({ error: "Missing required feedback fields." });
    }

    const updatedProfile = reasoningMemory.recordFeedback(feedbackData, sessionId);
    res.json({
      success: true,
      message: "Feedback captured and integrated into Slothasf reasoning kernel.",
      profile: updatedProfile,
    });
  } catch (error: any) {
    console.error("Error recording reasoning feedback:", error);
    res.status(500).json({ error: "Failed to record feedback." });
  }
});

// Update adaptive reasoning preferences (isolated per session)
apiRouter.post("/reasoning/profile", (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const updates = req.body;
    const profile = reasoningMemory.updateProfile(updates, sessionId);
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update profile." });
  }
});

// Add custom learned rule (isolated per session)
apiRouter.post("/reasoning/rules", (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const { rule } = req.body;
    if (!rule || typeof rule !== "string") {
      return res.status(400).json({ error: "Rule string is required." });
    }
    const profile = reasoningMemory.addRule(rule, sessionId);
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete learned rule (isolated per session)
apiRouter.delete("/reasoning/rules/:index", (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const index = parseInt(req.params.index, 10);
    if (isNaN(index)) {
      return res.status(400).json({ error: "Invalid rule index." });
    }
    const profile = reasoningMemory.removeRule(index, sessionId);
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Reset reasoning memory (isolated per session)
apiRouter.post("/reasoning/reset", (req, res) => {
  const sessionId = getSessionId(req);
  const profile = reasoningMemory.resetProfile(sessionId);
  res.json({ success: true, profile });
});

