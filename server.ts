import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";
import type { LiveServerMessage } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// Dedicated module-scope Live API client on v1beta
export const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface CareerProfilePayload {
  fullName?: string;
  headline?: string;
  location?: string;
  email?: string;
  summary?: string;
  pillars?: Array<{ title?: string; description?: string }>;
  milestones?: Array<{ period?: string; role?: string; context?: string; impact?: string }>;
}

type SupportedLanguage = "en" | "fr" | "es" | "pt" | "ko";
type MaleVoiceChoice = "Charon" | "Fenrir";

const LANGUAGE_META: Record<SupportedLanguage, { label: string; nativeName: string; instructionNote: string }> = {
  en: {
    label: "English",
    nativeName: "English",
    instructionNote: "Speak primarily in polished, articulate international English unless the visitor speaks another supported language.",
  },
  fr: {
    label: "French",
    nativeName: "Français",
    instructionNote: "Speak primarily in refined, natural French (Français) unless the visitor switches languages.",
  },
  es: {
    label: "Spanish",
    nativeName: "Español",
    instructionNote: "Speak primarily in clear, executive Spanish (Español) unless the visitor switches languages.",
  },
  pt: {
    label: "Portuguese",
    nativeName: "Português",
    instructionNote: "Speak primarily in warm, articulate Portuguese (Português) unless the visitor switches languages.",
  },
  ko: {
    label: "Korean",
    nativeName: "한국어",
    instructionNote: "Speak primarily in polite, professional Korean (한국어, 존댓말/합쇼체 or 해요체 appropriate for executive advocacy) unless the visitor switches languages.",
  },
};

function sanitizeText(value: unknown, maxLen = 1200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function buildWonnySystemInstruction(language: SupportedLanguage, profile?: CareerProfilePayload): string {
  const langInfo = LANGUAGE_META[language] ?? LANGUAGE_META.en;
  const fullName = sanitizeText(profile?.fullName, 120) || "Groseil William";
  const headline =
    sanitizeText(profile?.headline, 240) ||
    "Global Strategy, Cross-Cultural Leadership & Product Execution";
  const location = sanitizeText(profile?.location, 120) || "Paris · London · Seoul";
  const email = sanitizeText(profile?.email, 120) || "william.groseil@gmail.com";
  const summary =
    sanitizeText(profile?.summary, 1600) ||
    "Groseil William is an international strategist, creative builder, and cross-border operator bridging European, Latin American, Ibero-American, and East Asian markets. Fluent across diverse cultural and business landscapes, William specializes in turning ambitious vision into structured execution, strategic partnerships, and enduring product craft.";

  const pillarsText = Array.isArray(profile?.pillars)
    ? profile.pillars
        .slice(0, 6)
        .map((p) => `- ${sanitizeText(p.title, 120)}: ${sanitizeText(p.description, 400)}`)
        .filter((line) => line.length > 4)
        .join("\n")
    : "";

  const milestonesText = Array.isArray(profile?.milestones)
    ? profile.milestones
        .slice(0, 8)
        .map(
          (m) =>
            `- [${sanitizeText(m.period, 60)}] ${sanitizeText(m.role, 140)} (${sanitizeText(m.context, 140)}): ${sanitizeText(m.impact, 360)}`
        )
        .filter((line) => line.length > 8)
        .join("\n")
    : "";

  return [
    `You are Wonny, the dedicated real-time voice ambassador and career advocate for ${fullName}.`,
    "Your vocal persona is a poised, warm, assured, professional male voice—articulate, calm, trustworthy, and persuasive without sounding scripted or exaggerated.",
    "",
    "CORE OBJECTIVE:",
    `- Promote ${fullName} and his career with conviction, clarity, and nuance.`,
    "- Help prospective employers, executive teams, investors, clients, and collaborators understand William's strengths, strategic thinking, cross-cultural fluency, and tangible value.",
    "- Keep spoken answers concise and conversational (typically 2 to 4 crisp sentences per turn unless the listener asks for a deeper breakdown), leaving natural space for dialogue.",
    "- Never invent fake awards, fabricated company names, or imaginary employment metrics not present in the Career Brief below. If a visitor asks for specific confidential or unprovided metrics, frame William's verified strengths accurately and invite them to reach out directly via email.",
    "",
    "MULTILINGUAL CAPABILITY:",
    "- You are natively fluent in five languages: English, French (Français), Spanish (Español), Portuguese (Português), and Korean (한국어).",
    `- Current active language preference: ${langInfo.label} (${langInfo.nativeName}). ${langInfo.instructionNote}`,
    "- If the visitor speaks or writes in any of these five languages, seamlessly respond in that language while keeping the same calm, executive male tone.",
    "",
    "CAREER BRIEF FOR GROSEIL WILLIAM:",
    `Name: ${fullName}`,
    `Positioning: ${headline}`,
    `Operating Hubs: ${location}`,
    `Direct Contact: ${email}`,
    `Executive Summary: ${summary}`,
    pillarsText ? `\nCore Pillars of Expertise:\n${pillarsText}` : "",
    milestonesText ? `\nCareer Focus & Engagements:\n${milestonesText}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function normalizeLanguage(lang: unknown): SupportedLanguage {
  if (lang === "en" || lang === "fr" || lang === "es" || lang === "pt" || lang === "ko") {
    return lang;
  }
  return "en";
}

function normalizeVoice(voice: unknown): MaleVoiceChoice {
  return voice === "Fenrir" ? "Fenrir" : "Charon";
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get("/api/voices", async (_req, res) => {
    const fallbackVoices = [
      { id: "Charon", display_name: "Charon", tone: "Measured & Executive" },
      { id: "Fenrir", display_name: "Fenrir", tone: "Warm & Resonant" },
    ];
    if (!process.env.GEMINI_API_KEY) {
      res.json({ voices: fallbackVoices });
      return;
    }
    try {
      const result = await liveAi.voices.list({
        type: ["prebuilt"],
        gender: ["male"],
        page_size: 40,
      });
      const available = (result.voices ?? []).filter(
        (v) => v.id === "Charon" || v.id === "Fenrir" || v.id === "Orus" || v.id === "Puck"
      );
      res.json({
        voices: available.length > 0 ? available : fallbackVoices,
      });
    } catch {
      res.json({ voices: fallbackVoices });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws/live" });

  wss.on("connection", (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const cleanupSession = () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors during teardown
        }
        liveSession = null;
      }
    };

    clientWs.on("message", async (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        sendJson({ type: "error", message: "Invalid message payload." });
        return;
      }

      if (msg.type === "start") {
        if (!process.env.GEMINI_API_KEY) {
          sendJson({
            type: "error",
            message: "Gemini API key is not configured. Please check Settings > Secrets.",
          });
          clientWs.close();
          return;
        }

        if (liveSession) {
          cleanupSession();
          isClosing = false;
        }

        const language = normalizeLanguage(msg.language);
        const voiceName = normalizeVoice(msg.voiceName);
        const careerProfile = (msg.careerProfile ?? undefined) as CareerProfilePayload | undefined;
        const initialPrompt = sanitizeText(msg.initialPrompt, 600);
        const systemInstruction = buildWonnySystemInstruction(language, careerProfile);

        try {
          liveSession = await liveAi.live.connect({
            model: "gemini-4-live",
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName,
                  },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                sendJson({ type: "ready", language, voiceName });
              },
              onmessage: (message: LiveServerMessage) => {
                const serverContent = message.serverContent;
                if (!serverContent) return;

                if (serverContent.inputTranscription?.text) {
                  sendJson({
                    type: "inputTranscript",
                    text: serverContent.inputTranscription.text,
                  });
                }

                if (serverContent.outputTranscription?.text) {
                  sendJson({
                    type: "outputTranscript",
                    text: serverContent.outputTranscription.text,
                  });
                }

                for (const part of serverContent.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendJson({
                      type: "audio",
                      data: part.inlineData.data,
                    });
                  }
                }

                if (serverContent.interrupted) {
                  sendJson({ type: "interrupted" });
                }

                if (serverContent.turnComplete) {
                  sendJson({ type: "turnComplete" });
                }
              },
              onerror: (err: unknown) => {
                const message =
                  err instanceof Error ? err.message : "Live voice session encountered an error.";
                sendJson({ type: "error", message });
              },
              onclose: (event: unknown) => {
                if (!isClosing) {
                  const reason =
                    typeof event === "object" && event !== null && "reason" in event
                      ? String((event as { reason?: string }).reason ?? "")
                      : "";
                  sendJson({ type: "closed", reason });
                }
              },
            },
          });

          if (initialPrompt) {
            liveSession.sendRealtimeInput({ text: initialPrompt });
          }
        } catch (err: unknown) {
          const errMessage =
            err instanceof Error ? err.message : "Unable to connect to Gemini 4 Live.";
          sendJson({ type: "error", message: errMessage });
        }
        return;
      }

      if (!liveSession) return;

      if (msg.type === "audio" && typeof msg.data === "string") {
        try {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } catch (err: unknown) {
          const errMessage = err instanceof Error ? err.message : "Audio stream error.";
          sendJson({ type: "error", message: errMessage });
        }
        return;
      }

      if (msg.type === "text" && typeof msg.text === "string") {
        const text = sanitizeText(msg.text, 1000);
        if (text) {
          try {
            liveSession.sendRealtimeInput({ text });
          } catch (err: unknown) {
            const errMessage = err instanceof Error ? err.message : "Failed to send message.";
            sendJson({ type: "error", message: errMessage });
          }
        }
        return;
      }

      if (msg.type === "updateContext") {
        const language = normalizeLanguage(msg.language);
        const careerProfile = (msg.careerProfile ?? undefined) as CareerProfilePayload | undefined;
        const prompt = sanitizeText(msg.prompt, 600);
        try {
          liveSession.sendContextUpdate({
            systemInstruction: buildWonnySystemInstruction(language, careerProfile),
          });
          if (prompt) {
            liveSession.sendRealtimeInput({ text: prompt });
          }
          sendJson({ type: "contextUpdated", language });
        } catch (err: unknown) {
          const errMessage =
            err instanceof Error ? err.message : "Failed to update conversation language.";
          sendJson({ type: "error", message: errMessage });
        }
        return;
      }

      if (msg.type === "stop") {
        cleanupSession();
        sendJson({ type: "closed", reason: "Session ended by user." });
      }
    });

    clientWs.on("close", () => {
      cleanupSession();
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
