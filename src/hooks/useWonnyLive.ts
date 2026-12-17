import { useCallback, useEffect, useRef, useState } from "react";
import {
  CareerProfile,
  MaleVoiceChoice,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
} from "../data/careerProfile";
import {
  computeRmsLevel,
  decodeBase64Pcm24ToAudioBuffer,
  downsampleAndEncodePcm16,
} from "../lib/pcmAudio";

export type LiveConnectionState = "idle" | "connecting" | "live" | "error";

export interface TranscriptEntry {
  id: string;
  role: "user" | "wonny" | "system";
  text: string;
  language: SupportedLanguage;
  timestamp: number;
}

interface UseWonnyLiveOptions {
  language: SupportedLanguage;
  voiceName: MaleVoiceChoice;
  careerProfile: CareerProfile;
}

export function useWonnyLive({
  language,
  voiceName,
  careerProfile,
}: UseWonnyLiveOptions) {
  const [status, setStatus] = useState<LiveConnectionState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isWonnySpeaking, setIsWonnySpeaking] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  // Refs to prevent stale closures inside audio/ws callbacks
  const isMutedRef = useRef(isMuted);
  const languageRef = useRef(language);
  const voiceRef = useRef(voiceName);
  const profileRef = useRef(careerProfile);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    voiceRef.current = voiceName;
  }, [voiceName]);

  useEffect(() => {
    profileRef.current = careerProfile;
  }, [careerProfile]);

  const appendTranscript = useCallback(
    (role: TranscriptEntry["role"], chunk: string) => {
      const cleaned = chunk;
      if (!cleaned.trim()) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role && Date.now() - last.timestamp < 5000) {
          const updated = [...prev];
          const needsSpace =
            last.text.length > 0 &&
            !last.text.endsWith(" ") &&
            !cleaned.startsWith(" ") &&
            !/^[.,!?;:'")]/.test(cleaned);
          updated[updated.length - 1] = {
            ...last,
            text: last.text + (needsSpace ? " " : "") + cleaned,
            timestamp: Date.now(),
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role,
            text: cleaned.trimStart(),
            language: languageRef.current,
            timestamp: Date.now(),
          },
        ];
      });
    },
    []
  );

  const stopPlaybackQueue = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsWonnySpeaking(false);
  }, []);

  const teardownMediaAndSocket = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    analyserRef.current = null;

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: "stop" }));
        } catch {
          // ignore
        }
      }
      try {
        ws.close();
      } catch {
        // ignore
      }
    }

    setInputLevel(0);
    setOutputLevel(0);
    setIsWonnySpeaking(false);
  }, [stopPlaybackQueue]);

  const stopSession = useCallback(() => {
    teardownMediaAndSocket();
    setStatus("idle");
  }, [teardownMediaAndSocket]);

  const startSession = useCallback(
    async (opts?: { language?: SupportedLanguage; initialPrompt?: string }) => {
      const targetLang = opts?.language ?? languageRef.current;
      const langSpec =
        SUPPORTED_LANGUAGES.find((l) => l.code === targetLang) ??
        SUPPORTED_LANGUAGES[0];

      teardownMediaAndSocket();
      setErrorMessage(null);
      setStatus("connecting");
      setElapsedSeconds(0);

      let micStream: MediaStream | null = null;
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        // Allow text-only live voice reception if mic access is denied
        micStream = null;
      }

      try {
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        await outputCtx.resume();
        const analyser = outputCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.connect(outputCtx.destination);
        outputCtxRef.current = outputCtx;
        analyserRef.current = analyser;

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
        wsRef.current = ws;

        // Output visualizer polling loop
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          if (analyserRef.current && activeSourcesRef.current.size > 0) {
            analyserRef.current.getByteTimeDomainData(freqData);
            let sum = 0;
            for (let i = 0; i < freqData.length; i++) {
              const normalized = (freqData[i] - 128) / 128;
              sum += normalized * normalized;
            }
            const rms = Math.sqrt(sum / freqData.length);
            setOutputLevel(Math.min(1, rms * 4.2));
          } else {
            setOutputLevel(0);
          }
          rafRef.current = requestAnimationFrame(tickMeter);
        };
        rafRef.current = requestAnimationFrame(tickMeter);

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: "start",
              language: targetLang,
              voiceName: voiceRef.current,
              careerProfile: profileRef.current,
              initialPrompt: opts?.initialPrompt ?? langSpec.introTrigger,
            })
          );
        };

        ws.onmessage = (event) => {
          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(event.data) as Record<string, unknown>;
          } catch {
            return;
          }

          if (msg.type === "ready") {
            setStatus("live");
            if (timerRef.current !== null) window.clearInterval(timerRef.current);
            timerRef.current = window.setInterval(() => {
              setElapsedSeconds((s) => s + 1);
            }, 1000);

            if (micStream) {
              micStreamRef.current = micStream;
              const inputCtx = new AudioContext({ sampleRate: 16000 });
              inputCtx.resume().catch(() => {});
              inputCtxRef.current = inputCtx;

              const source = inputCtx.createMediaStreamSource(micStream);
              const processor = inputCtx.createScriptProcessor(4096, 1, 1);
              // Connect through a silent gain node to prevent mic feedback loop
              const silentGain = inputCtx.createGain();
              silentGain.gain.value = 0;

              source.connect(processor);
              processor.connect(silentGain);
              silentGain.connect(inputCtx.destination);

              sourceNodeRef.current = source;
              processorRef.current = processor;

              processor.onaudioprocess = (audioEvent) => {
                if (
                  !wsRef.current ||
                  wsRef.current.readyState !== WebSocket.OPEN
                ) {
                  return;
                }
                const rawSamples = audioEvent.inputBuffer.getChannelData(0);
                if (isMutedRef.current) {
                  setInputLevel(0);
                  return;
                }
                setInputLevel(computeRmsLevel(rawSamples));
                const base64Pcm = downsampleAndEncodePcm16(
                  rawSamples,
                  inputCtx.sampleRate
                );
                wsRef.current.send(
                  JSON.stringify({ type: "audio", data: base64Pcm })
                );
              };
            } else {
              appendTranscript(
                "system",
                "Microphone unavailable — listening mode active. You can type questions below."
              );
            }
            return;
          }

          if (msg.type === "audio" && typeof msg.data === "string") {
            const ctx = outputCtxRef.current;
            const outAnalyser = analyserRef.current;
            if (!ctx || !outAnalyser) return;
            if (ctx.state === "suspended") {
              ctx.resume().catch(() => {});
            }

            const audioBuffer = decodeBase64Pcm24ToAudioBuffer(ctx, msg.data);
            const bufferSource = ctx.createBufferSource();
            bufferSource.buffer = audioBuffer;
            bufferSource.connect(outAnalyser);

            const now = ctx.currentTime;
            const startTime = Math.max(now + 0.015, nextStartTimeRef.current);
            bufferSource.start(startTime);
            nextStartTimeRef.current = startTime + audioBuffer.duration;

            activeSourcesRef.current.add(bufferSource);
            setIsWonnySpeaking(true);

            bufferSource.onended = () => {
              activeSourcesRef.current.delete(bufferSource);
              if (activeSourcesRef.current.size === 0) {
                setIsWonnySpeaking(false);
              }
            };
            return;
          }

          if (msg.type === "inputTranscript" && typeof msg.text === "string") {
            appendTranscript("user", msg.text);
            return;
          }

          if (msg.type === "outputTranscript" && typeof msg.text === "string") {
            appendTranscript("wonny", msg.text);
            return;
          }

          if (msg.type === "interrupted") {
            stopPlaybackQueue();
            return;
          }

          if (msg.type === "error" && typeof msg.message === "string") {
            setErrorMessage(msg.message);
            setStatus("error");
            teardownMediaAndSocket();
            return;
          }

          if (msg.type === "closed") {
            teardownMediaAndSocket();
            setStatus("idle");
          }
        };

        ws.onerror = () => {
          setErrorMessage("Connection to Wonny voice service was interrupted.");
          setStatus("error");
          teardownMediaAndSocket();
        };

        ws.onclose = () => {
          setStatus((current) => (current === "error" ? "error" : "idle"));
        };
      } catch (err: unknown) {
        if (micStream) {
          micStream.getTracks().forEach((t) => t.stop());
        }
        const message =
          err instanceof Error ? err.message : "Failed to initialize voice session.";
        setErrorMessage(message);
        setStatus("error");
        teardownMediaAndSocket();
      }
    },
    [appendTranscript, stopPlaybackQueue, teardownMediaAndSocket]
  );

  const sendTextPrompt = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      appendTranscript("user", trimmed);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
      } else {
        await startSession({
          language: languageRef.current,
          initialPrompt: trimmed,
        });
      }
    },
    [appendTranscript, startSession]
  );

  const switchLiveLanguage = useCallback(
    (nextLang: SupportedLanguage, announce = true) => {
      languageRef.current = nextLang;
      if (
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN &&
        status === "live"
      ) {
        const langSpec =
          SUPPORTED_LANGUAGES.find((l) => l.code === nextLang) ??
          SUPPORTED_LANGUAGES[0];
        wsRef.current.send(
          JSON.stringify({
            type: "updateContext",
            language: nextLang,
            careerProfile: profileRef.current,
            prompt: announce ? langSpec.switchTrigger : undefined,
          })
        );
      }
    },
    [status]
  );

  const syncCareerProfile = useCallback(
    (nextProfile: CareerProfile) => {
      profileRef.current = nextProfile;
      if (
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN &&
        status === "live"
      ) {
        wsRef.current.send(
          JSON.stringify({
            type: "updateContext",
            language: languageRef.current,
            careerProfile: nextProfile,
          })
        );
      }
    },
    [status]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  useEffect(() => {
    return () => {
      teardownMediaAndSocket();
    };
  }, [teardownMediaAndSocket]);

  return {
    status,
    errorMessage,
    isMuted,
    isWonnySpeaking,
    inputLevel,
    outputLevel,
    elapsedSeconds,
    transcript,
    startSession,
    stopSession,
    toggleMute,
    sendTextPrompt,
    switchLiveLanguage,
    syncCareerProfile,
    clearTranscript,
  };
}
