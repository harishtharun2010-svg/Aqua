import { GoogleGenAI } from "@google/genai";
import { ChatMessageInput, GroundingSourceOutput } from "../types";

/**
 * Slothasf Neural Provider Adapter
 * Encapsulates backend model connectivity, intelligent multi-model fallbacks,
 * exponential backoff retry on 503/429 spikes, and streaming protocol.
 */
class SlothasfNeuralAdapter {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (!this.client) {
      const apiKey = process.env.GEMINI_API_KEY || "";
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return this.client;
  }

  /**
   * Helper to execute with retry on transient 503 / 429 errors
   */
  private async executeStreamWithRetry(
    client: GoogleGenAI,
    candidateModels: string[],
    contents: any[],
    config: any
  ): Promise<{ stream: any; selectedModel: string }> {
    let lastError: any = null;

    for (const model of candidateModels) {
      // Up to 3 attempts per model with exponential backoff
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const streamResult = await (client as any).models.generateContentStream({
            model,
            contents,
            config,
          });
          return { stream: streamResult, selectedModel: model };
        } catch (err: any) {
          lastError = err;
          const errMsg = err?.message || "";
          const is503OrRateLimit =
            errMsg.includes("503") ||
            errMsg.includes("UNAVAILABLE") ||
            errMsg.includes("high demand") ||
            errMsg.includes("429") ||
            errMsg.includes("RESOURCE_EXHAUSTED") ||
            err?.status === 503 ||
            err?.status === 429;

          if (is503OrRateLimit && attempt < 3) {
            // Wait 500ms, 1200ms before retry
            const waitMs = attempt * 600;
            await new Promise((resolve) => setTimeout(resolve, waitMs));
            continue;
          }
          // If not retryable or max attempts exhausted for this candidate, try next model candidate
          break;
        }
      }
    }

    throw lastError || new Error("All AI model endpoints are currently unreachable.");
  }

  /**
   * Execute streaming generation through Slothasf Neural Interface
   */
  async *streamInference(params: {
    messages: ChatMessageInput[];
    systemPrompt: string;
    targetEngine: string;
    useWebGrounding?: boolean;
    thinkingLevel?: "LOW" | "HIGH";
    temperature?: number;
  }): AsyncGenerator<{
    type: "thought" | "chunk" | "grounding";
    text?: string;
    step?: string;
    sources?: GroundingSourceOutput[];
  }> {
    const client = this.getClient();

    // Map messages into internal payload representation
    const contents = params.messages
      .filter((m) => m.content || (m.attachments && m.attachments.length > 0))
      .map((msg) => {
        const parts: any[] = [];

        if (msg.attachments && Array.isArray(msg.attachments)) {
          for (const att of msg.attachments) {
            if (att.data) {
              const mime = (att.mimeType || "").toLowerCase();
              const isImageOrPdf =
                mime.startsWith("image/") ||
                mime === "application/pdf" ||
                mime.startsWith("audio/") ||
                mime.startsWith("video/");

              const base64Data = att.data.includes(",")
                ? att.data.split(",")[1]
                : att.data;

              if (isImageOrPdf) {
                // Pass binary / visual assets via inlineData
                parts.push({
                  inlineData: {
                    mimeType: att.mimeType || "image/png",
                    data: base64Data,
                  },
                });
              } else {
                // Decode text, code, CSV, JSON, markdown files into clean text parts
                try {
                  const decoded = Buffer.from(base64Data, "base64").toString("utf-8");
                  parts.push({
                    text: `\n\n[ATTACHED FILE CONTENT: "${att.name || "attachment"}" (${att.mimeType || "text/plain"})]:\n\`\`\`\n${decoded}\n\`\`\`\n`,
                  });
                } catch {
                  parts.push({
                    text: `\n\n[ATTACHED FILE REFERENCE: "${att.name || "attachment"}"]\n`,
                  });
                }
              }
            }
          }
        }

        if (msg.content && msg.content.trim()) {
          parts.push({ text: msg.content });
        }

        return {
          role: msg.role === "assistant" ? "model" : "user",
          parts: parts.length > 0 ? parts : [{ text: "" }],
        };
      });

    const config: any = {
      systemInstruction: params.systemPrompt,
    };

    if (typeof params.temperature === "number") {
      config.temperature = params.temperature;
    }

    if (params.useWebGrounding) {
      config.tools = [{ googleSearch: {} }];
      yield {
        type: "thought",
        step: "Slothasf Web Grounding: Querying real-time global knowledge index...",
      };
    }

    if (params.thinkingLevel) {
      config.thinkingConfig = {
        thinkingLevel: params.thinkingLevel,
      };
      yield {
        type: "thought",
        step: `Slothasf Deep Reasoning: Initializing multi-step cognitive verification (${params.thinkingLevel} budget)...`,
      };
    }

    // Candidate fallback priority sequence for high availability:
    // If standard 3.7 flash experiences temporary 503 spike, seamlessly fallback to 3.1 flash lite or flash latest
    const candidateModels =
      params.targetEngine === "speed"
        ? ["gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.7-flash"]
        : ["gemini-3.7-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];

    const { stream: streamResult, selectedModel } = await this.executeStreamWithRetry(
      client,
      candidateModels,
      contents,
      config
    );

    if (selectedModel !== candidateModels[0]) {
      yield {
        type: "thought",
        step: `Primary engine under heavy load. Slothasf auto-routed request to ${selectedModel} for high availability.`,
      };
    }

    const collectedSources: GroundingSourceOutput[] = [];

    for await (const chunk of streamResult) {
      const chunkText = chunk.text || "";
      if (chunkText) {
        yield { type: "chunk", text: chunkText };
      }

      const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
      if (groundingMetadata?.groundingChunks) {
        for (const gChunk of groundingMetadata.groundingChunks) {
          if (gChunk.web?.uri) {
            collectedSources.push({
              title: gChunk.web.title || gChunk.web.uri,
              uri: gChunk.web.uri,
            });
          }
        }
      }
    }

    if (collectedSources.length > 0) {
      const unique = Array.from(
        new Map(collectedSources.map((item) => [item.uri, item])).values()
      );
      yield { type: "grounding", sources: unique };
    }
  }

  /**
   * Fast text synthesis (for titles, classifications, etc.)
   */
  async synthesizeShortText(prompt: string): Promise<string> {
    const candidateModels = ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
    const client = this.getClient();

    for (const model of candidateModels) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: prompt,
        });
        return response.text?.trim() || "";
      } catch (err) {
        continue;
      }
    }
    return "";
  }

  /**
   * Slothasf Generative Vision Studio synthesis
   */
  async synthesizeVision(
    prompt: string,
    aspectRatio: string = "1:1"
  ): Promise<string> {
    const client = this.getClient();
    let lastError: any = null;

    // 1. Try Imagen 3 primary generative image engine
    try {
      const response = await (client as any).models.generateImages({
        model: "imagen-3.0-generate-002",
        prompt,
        config: {
          numberOfImages: 1,
          aspectRatio: aspectRatio as any,
          outputMimeType: "image/jpeg",
        },
      });

      const image = response.generatedImages?.[0];
      if (image?.image?.imageBytes) {
        return `data:image/jpeg;base64,${image.image.imageBytes}`;
      }
    } catch (err: any) {
      lastError = err;
      console.warn("Imagen 3 generateImages attempt failed, attempting fallback...", err?.message || err);
    }

    // 2. Fallback to Gemini 3.1 Flash Lite Image
    try {
      const response = await (client as any).models.generateContent({
        model: "gemini-3.1-flash-lite-image",
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio,
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          const mimeType = part.inlineData.mimeType || "image/png";
          return `data:${mimeType};base64,${part.inlineData.data}`;
        }
      }
    } catch (fallbackErr: any) {
      lastError = fallbackErr;
      console.error("Gemini Flash Lite Image fallback failed:", fallbackErr?.message || fallbackErr);
    }

    throw new Error(
      lastError?.message ||
        "Slothasf Vision Studio could not produce image. Please try a different prompt or retry in a moment."
    );
  }
}

export const neuralAdapter = new SlothasfNeuralAdapter();

