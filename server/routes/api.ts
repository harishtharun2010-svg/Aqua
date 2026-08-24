import { Router } from "express";
import {
  SLOTHASF_MODELS,
  slothasfKernel,
} from "../engine/slothasfKernel";
import { reasoningMemory } from "../engine/reasoningMemory";
import { ChatStreamRequest, ReasoningFeedbackInput } from "../types";

export const apiRouter = Router();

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

// Streaming Chat Endpoint (Server-Sent Events)
apiRouter.post("/chat/stream", async (req, res) => {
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

// Slothasf Vision Studio Image Generation
apiRouter.post("/image/generate", async (req, res) => {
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
// ADAPTIVE REASONING & USER FEEDBACK ENGINE
// ==========================================

// Get user reasoning intelligence profile
apiRouter.get("/reasoning/profile", (_req, res) => {
  const profile = reasoningMemory.getProfile();
  res.json({ profile });
});

// Submit user feedback to train / calibrate future reasoning
apiRouter.post("/reasoning/feedback", (req, res) => {
  try {
    const feedbackData = req.body as ReasoningFeedbackInput;
    if (!feedbackData || !feedbackData.messageId || !feedbackData.rating) {
      return res.status(400).json({ error: "Missing required feedback fields." });
    }

    const updatedProfile = reasoningMemory.recordFeedback(feedbackData);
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

// Update adaptive reasoning preferences
apiRouter.post("/reasoning/profile", (req, res) => {
  try {
    const updates = req.body;
    const profile = reasoningMemory.updateProfile(updates);
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update profile." });
  }
});

// Add custom learned rule
apiRouter.post("/reasoning/rules", (req, res) => {
  try {
    const { rule } = req.body;
    if (!rule || typeof rule !== "string") {
      return res.status(400).json({ error: "Rule string is required." });
    }
    const profile = reasoningMemory.addRule(rule);
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete learned rule
apiRouter.delete("/reasoning/rules/:index", (req, res) => {
  try {
    const index = parseInt(req.params.index, 10);
    if (isNaN(index)) {
      return res.status(400).json({ error: "Invalid rule index." });
    }
    const profile = reasoningMemory.removeRule(index);
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Reset reasoning memory
apiRouter.post("/reasoning/reset", (_req, res) => {
  const profile = reasoningMemory.resetProfile();
  res.json({ success: true, profile });
});

