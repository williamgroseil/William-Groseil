import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Edit3,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Volume2,
} from "lucide-react";
import { AcousticOrb } from "./components/AcousticOrb";
import { CareerBriefModal } from "./components/CareerBriefModal";
import {
  CAREER_STORAGE_KEY,
  CareerProfile,
  DEFAULT_CAREER_PROFILE,
  HERO_PORTRAIT_IMAGE,
  MaleVoiceChoice,
  STRATEGY_IMAGE,
  STUDIO_VOICE_IMAGE,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
} from "./data/careerProfile";
import { useWonnyLive } from "./hooks/useWonnyLive";

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface EditorialImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  fallbackTitle,
  className = "",
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EBE4D8] border border-[#1A1917]/10 text-center p-6 ${className}`}
      >
        <span className="font-serif text-xl text-[#1A1917]/80">
          {fallbackTitle}
        </span>
        <span className="mt-1 text-xs text-[#78716C]">Groseil William</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default function App() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [voiceName, setVoiceName] = useState<MaleVoiceChoice>("Charon");
  const [careerProfile, setCareerProfile] = useState<CareerProfile>(() => {
    try {
      const saved = localStorage.getItem(CAREER_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as CareerProfile;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CAREER_PROFILE;
  });
  const [isBriefModalOpen, setIsBriefModalOpen] = useState(false);
  const [textDraft, setTextDraft] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);

  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const voiceStageRef = useRef<HTMLElement | null>(null);

  const {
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
  } = useWonnyLive({
    language,
    voiceName,
    careerProfile,
  });

  const activeLangSpec = useMemo(
    () =>
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ??
      SUPPORTED_LANGUAGES[0],
    [language]
  );

  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop =
        transcriptScrollRef.current.scrollHeight;
    }
  }, [transcript]);

  const handleSelectLanguage = (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    if (status === "live") {
      switchLiveLanguage(nextLang, true);
    }
  };

  const handleTalkInLanguage = async (
    nextLang: SupportedLanguage,
    prompt?: string
  ) => {
    setLanguage(nextLang);
    voiceStageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

    if (status === "live") {
      switchLiveLanguage(nextLang, !prompt);
      if (prompt) {
        await sendTextPrompt(prompt);
      }
    } else {
      const spec =
        SUPPORTED_LANGUAGES.find((l) => l.code === nextLang) ??
        SUPPORTED_LANGUAGES[0];
      await startSession({
        language: nextLang,
        initialPrompt: prompt ?? spec.introTrigger,
      });
    }
  };

  const handleAskWonnyTopic = async (prompt: string) => {
    voiceStageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    await sendTextPrompt(prompt);
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textDraft.trim()) return;
    const msg = textDraft;
    setTextDraft("");
    await sendTextPrompt(msg);
  };

  const handleSaveCareerProfile = (nextProfile: CareerProfile) => {
    setCareerProfile(nextProfile);
    try {
      localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {
      // ignore storage errors
    }
    syncCareerProfile(nextProfile);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(careerProfile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // fallback if clipboard is unavailable
    }
  };

  const statusLabel =
    status === "connecting"
      ? "Connecting"
      : status === "live"
      ? isWonnySpeaking
        ? "Wonny Speaking"
        : isMuted
        ? "Microphone Muted"
        : "Listening"
      : status === "error"
      ? "Attention Required"
      : "Standby";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1917] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#1A1917]/10">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1A1917] whitespace-nowrap shrink-0"
          >
            {careerProfile.fullName}
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm text-[#4A4640]"
          >
            <a
              href="#overview"
              className="hover:text-[#1A1917] transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#career"
              className="hover:text-[#1A1917] transition-colors whitespace-nowrap shrink-0"
            >
              Career
            </a>
            <a
              href="#languages"
              className="hover:text-[#1A1917] transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#contact"
              className="hover:text-[#1A1917] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            {status === "live" ? (
              <button
                type="button"
                onClick={stopSession}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#7D5631] text-[#FAF7F2] hover:bg-[#1A1917] transition-colors duration-200 ease-editorial whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                End Voice Session
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleTalkInLanguage(language)}
                disabled={status === "connecting"}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#1A1917] text-[#FAF7F2] hover:bg-[#7D5631] disabled:opacity-60 transition-colors duration-200 ease-editorial whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                Speak with Wonny
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section
          id="overview"
          ref={voiceStageRef}
          className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-10 pb-14 lg:pt-14 lg:pb-16"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Column: Editorial Positioning + Language & Voice Controls */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div>
                <p className="text-xs tracking-wide text-[#78716C]">
                  Wonny Voice Concierge
                  <span aria-hidden="true" className="mx-2">
                    ·
                  </span>
                  {careerProfile.location}
                </p>

                <h1
                  className="mt-4 font-serif font-medium text-[#1A1917] tracking-tight text-balance leading-[1.06]"
                  style={{ fontSize: "clamp(2.35rem, 4.1vw, 3.65rem)" }}
                >
                  A multilingual voice introducing the career of{" "}
                  <span className="italic font-normal text-[#7D5631]">
                    {careerProfile.fullName}.
                  </span>
                </h1>

                <p className="mt-5 text-[15.5px] leading-relaxed text-[#4A4640] max-w-xl">
                  Meet <strong className="font-medium text-[#1A1917]">Wonny</strong>,
                  William&apos;s dedicated executive voice assistant. Converse
                  naturally in five languages to explore his international
                  experience, strategic leadership, and partnership impact.
                </p>

                {/* 5-Language Segmented Selector */}
                <div className="mt-8">
                  <div className="flex items-center justify-between gap-4 mb-2.5">
                    <span className="text-xs font-medium text-[#4A4640]">
                      Conversation Language
                    </span>
                    <span className="text-xs text-[#78716C]">
                      {activeLangSpec.regionLabel}
                    </span>
                  </div>
                  <div
                    role="tablist"
                    aria-label="Select conversation language"
                    className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2EDE4] border border-[#1A1917]/10"
                  >
                    {SUPPORTED_LANGUAGES.map((item) => {
                      const active = item.code === language;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleSelectLanguage(item.code)}
                          className={`flex-1 min-w-[84px] px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 ease-editorial whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? "bg-[#FAF7F2] text-[#1A1917] shadow-xs border border-[#1A1917]/10"
                              : "text-[#4A4640] hover:text-[#1A1917]"
                          }`}
                        >
                          {item.nativeName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Voice Actions + Male Register Selector */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {status === "live" ? (
                    <>
                      <button
                        type="button"
                        onClick={stopSession}
                        className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl text-sm font-medium bg-[#7D5631] text-[#FAF7F2] hover:bg-[#1A1917] transition-colors duration-200 ease-editorial whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <PhoneOff className="w-4 h-4" />
                        End Conversation
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-[#F2EDE4] text-[#1A1917] border border-[#1A1917]/12 hover:border-[#1A1917]/30 transition-colors duration-200 ease-editorial whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isMuted ? (
                          <>
                            <MicOff className="w-4 h-4 text-[#7D5631]" />
                            Unmute
                          </>
                        ) : (
                          <>
                            <Mic className="w-4 h-4" />
                            Mute Mic
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startSession({ language })}
                      disabled={status === "connecting"}
                      className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-medium bg-[#1A1917] text-[#FAF7F2] hover:bg-[#7D5631] disabled:opacity-60 transition-colors duration-200 ease-editorial whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {status === "connecting" ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Connecting Wonny...
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" />
                          Start Voice Conversation
                        </>
                      )}
                    </button>
                  )}

                  {/* Male Voice Register Switch */}
                  <div
                    className="inline-flex items-center p-1 rounded-xl bg-[#F2EDE4] border border-[#1A1917]/10"
                    aria-label="Wonny male vocal register"
                  >
                    {(
                      [
                        { id: "Charon", label: "Executive" },
                        { id: "Fenrir", label: "Warm" },
                      ] as const
                    ).map((v) => {
                      const active = voiceName === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={status === "live" || status === "connecting"}
                          onClick={() => setVoiceName(v.id)}
                          title={
                            status === "live"
                              ? "End session to change voice tone"
                              : `Use ${v.id} (${v.label}) male voice`
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? "bg-[#FAF7F2] text-[#1A1917] shadow-xs"
                              : "text-[#78716C] hover:text-[#1A1917]"
                          } disabled:opacity-65 cursor-pointer disabled:cursor-not-allowed`}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Localized Conversation Starters */}
              <div className="pt-6 border-t border-[#1A1917]/10">
                <p className="text-xs font-medium text-[#78716C] mb-3">
                  Suggested questions in {activeLangSpec.nativeName}
                </p>
                <div className="flex flex-col gap-2">
                  {activeLangSpec.quickQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => handleAskWonnyTopic(question)}
                      className="group flex items-center justify-between gap-4 text-left px-4 py-2.5 rounded-xl bg-[#F2EDE4]/65 hover:bg-[#F2EDE4] border border-[#1A1917]/8 hover:border-[#1A1917]/20 transition-all duration-200 ease-editorial cursor-pointer"
                    >
                      <span className="text-sm text-[#1A1917] truncate">
                        {question}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#78716C] group-hover:text-[#7D5631] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Live Voice Stage & Editorial Portrait */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl bg-[#F2EDE4]/75 border border-[#1A1917]/10 p-6 sm:p-8 flex flex-col justify-between">
                {/* Stage Header */}
                <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#1A1917]/10">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-xl font-medium text-[#1A1917]">
                        Wonny
                      </span>
                      <span className="text-xs text-[#78716C]">
                        {activeLangSpec.nativeName}
                        <span aria-hidden="true" className="mx-1.5">
                          ·
                        </span>
                        {voiceName}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    {status === "live" && (
                      <span className="font-mono tabular-nums text-[#4A4640]">
                        {formatDuration(elapsedSeconds)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1A1917]">
                      {status === "live" && (
                        <Volume2 className="w-3.5 h-3.5 text-[#7D5631]" />
                      )}
                      {statusLabel}
                    </span>
                  </div>
                </div>

                {/* Center Stage: Portrait + Acoustic Instrument / Live Transcript */}
                <div className="flex-1 flex flex-col justify-center py-5">
                  {errorMessage && (
                    <div
                      role="alert"
                      className="mb-4 p-4 rounded-xl bg-[#FAF7F2] border border-[#7D5631]/40 text-sm text-[#1A1917] flex items-center justify-between gap-4"
                    >
                      <span className="text-xs leading-relaxed text-[#4A4640]">
                        {errorMessage}
                      </span>
                      <button
                        type="button"
                        onClick={() => startSession({ language })}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1A1917] text-[#FAF7F2] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {status === "idle" && transcript.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                      <div className="sm:col-span-5">
                        <div className="overflow-hidden rounded-xl border border-[#1A1917]/10 aspect-[3/4]">
                          <EditorialImage
                            src={HERO_PORTRAIT_IMAGE}
                            alt="Groseil William in a minimalist sunlit architectural studio"
                            fallbackTitle="Groseil William"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-7 flex flex-col items-center sm:items-start text-center sm:text-left">
                        <div className="w-full flex justify-center sm:justify-start">
                          <AcousticOrb
                            status={status}
                            isWonnySpeaking={isWonnySpeaking}
                            isMuted={isMuted}
                            inputLevel={inputLevel}
                            outputLevel={outputLevel}
                          />
                        </div>
                        <blockquote className="font-serif text-xl sm:text-2xl leading-snug text-[#1A1917] italic">
                          &ldquo;{activeLangSpec.greeting}&rdquo;
                        </blockquote>
                        <p className="mt-3 text-xs text-[#78716C]">
                          Press Start Voice Conversation to speak aloud, or send
                          a question below.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col flex-1 justify-between gap-4">
                      <AcousticOrb
                        status={status}
                        isWonnySpeaking={isWonnySpeaking}
                        isMuted={isMuted}
                        inputLevel={inputLevel}
                        outputLevel={outputLevel}
                      />

                      <div className="flex items-center justify-between text-xs text-[#78716C]">
                        <span>Live Conversation Transcript</span>
                        {transcript.length > 0 && (
                          <button
                            type="button"
                            onClick={clearTranscript}
                            className="hover:text-[#1A1917] transition-colors cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <div
                        ref={transcriptScrollRef}
                        className="h-52 overflow-y-auto rounded-xl bg-[#FAF7F2] border border-[#1A1917]/10 p-4 space-y-3"
                      >
                        {transcript.length === 0 ? (
                          <p className="text-xs text-[#78716C] italic">
                            Listening for conversation in{" "}
                            {activeLangSpec.nativeName}...
                          </p>
                        ) : (
                          transcript.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex flex-col gap-0.5 text-sm leading-relaxed"
                            >
                              <span className="text-[11px] font-medium text-[#78716C]">
                                {entry.role === "wonny"
                                  ? "Wonny"
                                  : entry.role === "user"
                                  ? "Visitor"
                                  : "Session"}
                              </span>
                              <p
                                className={
                                  entry.role === "wonny"
                                    ? "text-[#1A1917]"
                                    : entry.role === "user"
                                    ? "text-[#7D5631]"
                                    : "text-[#78716C] text-xs"
                                }
                              >
                                {entry.text}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Text Fallback / Prompt Input */}
                <form
                  onSubmit={handleTextSubmit}
                  className="pt-4 border-t border-[#1A1917]/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={textDraft}
                    onChange={(e) => setTextDraft(e.target.value)}
                    placeholder={`Ask Wonny in ${activeLangSpec.nativeName}...`}
                    aria-label="Send a text question to Wonny"
                    className="flex-1 rounded-xl bg-[#FAF7F2] border border-[#1A1917]/12 px-4 py-2.5 text-sm text-[#1A1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#7D5631] transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!textDraft.trim()}
                    aria-label="Send message to Wonny"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#1A1917] text-[#FAF7F2] hover:bg-[#7D5631] disabled:opacity-40 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* 4-Column Editorial Strip directly below Hero Split */}
          <div className="mt-14 pt-8 pb-8 border-y border-[#1A1917]/10 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono tabular-nums text-2xl font-medium text-[#1A1917]">
                05
              </p>
              <p className="mt-1 text-sm text-[#4A4640]">
                Languages Supported
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                EN · FR · ES · PT · KO
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl font-medium text-[#1A1917]">
                24 kHz
              </p>
              <p className="mt-1 text-sm text-[#4A4640]">
                Professional Male Voice
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Charon &amp; Fenrir registers
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl font-medium text-[#1A1917]">
                Live
              </p>
              <p className="mt-1 text-sm text-[#4A4640]">
                Bidirectional Dialogue
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                Natural interruption &amp; cadence
              </p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-2xl font-medium text-[#1A1917]">
                Global
              </p>
              <p className="mt-1 text-sm text-[#4A4640]">
                Career Advocacy
              </p>
              <p className="mt-0.5 text-xs text-[#78716C]">
                {careerProfile.location}
              </p>
            </div>
          </div>
        </section>

        {/* Career Trajectory & Value Pillars */}
        <section
          id="career"
          className="max-w-[1200px] mx-auto px-6 lg:px-10 py-14 lg:py-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#78716C]">
                  Executive Career Brief
                  <span aria-hidden="true" className="mx-2">
                    ·
                  </span>
                  {careerProfile.fullName}
                </p>
                <h2
                  className="mt-3 font-serif font-medium text-[#1A1917] tracking-tight text-balance leading-[1.12]"
                  style={{ fontSize: "clamp(1.85rem, 3vw, 2.75rem)" }}
                >
                  {careerProfile.headline}
                </h2>
                <p className="mt-5 text-[15.5px] leading-relaxed text-[#4A4640] max-w-2xl">
                  {careerProfile.summary}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleAskWonnyTopic(
                      `Give an inspiring 30-second executive pitch promoting ${careerProfile.fullName} and his career strengths.`
                    )
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-medium bg-[#1A1917] text-[#FAF7F2] hover:bg-[#7D5631] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  Hear Wonny&apos;s Executive Pitch
                </button>
                <button
                  type="button"
                  onClick={() => setIsBriefModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium bg-[#F2EDE4] text-[#1A1917] border border-[#1A1917]/12 hover:border-[#1A1917]/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Customize Career Brief
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <div className="w-full overflow-hidden rounded-2xl border border-[#1A1917]/10 aspect-[4/3] lg:aspect-auto lg:h-full">
                <EditorialImage
                  src={STRATEGY_IMAGE}
                  alt="Minimalist travertine conference table and linen monographs in sunlit architectural studio"
                  fallbackTitle="Strategic Practice"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 3 Core Pillars */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
            {careerProfile.pillars.map((pillar, index) => (
              <div
                key={pillar.id}
                className="rounded-2xl bg-[#F2EDE4]/60 border border-[#1A1917]/10 p-6 sm:p-7 flex flex-col justify-between transition-colors duration-200 hover:bg-[#F2EDE4]"
              >
                <div>
                  <p className="text-xs text-[#78716C]">
                    <span className="font-mono tabular-nums">
                      0{index + 1}.
                    </span>
                    <span aria-hidden="true" className="mx-2">
                      ·
                    </span>
                    {pillar.discipline}
                  </p>
                  <h3 className="mt-3 font-serif text-2xl font-medium text-[#1A1917]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4A4640]">
                    {pillar.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleAskWonnyTopic(pillar.wonnyPrompt)}
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#1A1917] hover:text-[#7D5631] transition-colors self-start cursor-pointer"
                >
                  Ask Wonny about this
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Career Focus & Engagements */}
          <div className="mt-16 pt-12 border-t border-[#1A1917]/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs text-[#78716C]">
                  Trajectory &amp; Focus Areas
                </p>
                <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#1A1917]">
                  Selected Mandates &amp; Capabilities
                </h3>
              </div>
              <p className="text-xs text-[#78716C]">
                Select any row for a spoken walkthrough from Wonny
              </p>
            </div>

            <div className="divide-y divide-[#1A1917]/10 border-y border-[#1A1917]/10">
              {careerProfile.milestones.map((item) => (
                <div
                  key={item.id}
                  className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
                >
                  <div className="md:col-span-3">
                    <p className="font-mono tabular-nums text-xs text-[#78716C]">
                      {item.period}
                    </p>
                    <p className="mt-1 text-xs text-[#7D5631]">
                      {item.context}
                    </p>
                  </div>
                  <div className="md:col-span-6">
                    <h4 className="font-serif text-xl font-medium text-[#1A1917]">
                      {item.role}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4A4640]">
                      {item.impact}
                    </p>
                  </div>
                  <div className="md:col-span-3 flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => handleAskWonnyTopic(item.wonnyPrompt)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#F2EDE4] text-[#1A1917] hover:bg-[#1A1917] hover:text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      Discuss with Wonny
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Five-Language Voice Showcase */}
        <section
          id="languages"
          className="bg-[#F2EDE4]/65 border-y border-[#1A1917]/10 py-16 lg:py-20"
        >
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs text-[#78716C]">
                    Five-Language Fluency
                  </p>
                  <h2
                    className="mt-3 font-serif font-medium text-[#1A1917] tracking-tight text-balance leading-[1.12]"
                    style={{ fontSize: "clamp(1.85rem, 3vw, 2.75rem)" }}
                  >
                    One poised voice across five global languages.
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#4A4640]">
                    Whether welcoming recruiters in Paris, partners in Madrid or
                    São Paulo, or executives in Seoul, Wonny communicates
                    William&apos;s story natively with a calm, authoritative male
                    tone.
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#1A1917]/10 aspect-[4/3]">
                  <EditorialImage
                    src={STUDIO_VOICE_IMAGE}
                    alt="Minimalist walnut acoustic desk and studio microphone in natural light"
                    fallbackTitle="Acoustic Voice Studio"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
                <div className="divide-y divide-[#1A1917]/10 border-y border-[#1A1917]/10">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const isSelected = lang.code === language;
                    return (
                      <div
                        key={lang.code}
                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="max-w-lg">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-serif text-2xl font-medium text-[#1A1917]">
                              {lang.nativeName}
                            </span>
                            <span className="text-xs text-[#78716C]">
                              {lang.englishName}
                              <span aria-hidden="true" className="mx-1.5">
                                ·
                              </span>
                              {lang.regionLabel}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-[#4A4640] leading-relaxed">
                            &ldquo;{lang.greeting}&rdquo;
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleTalkInLanguage(lang.code)}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isSelected && status === "live"
                              ? "bg-[#7D5631] text-[#FAF7F2]"
                              : "bg-[#FAF7F2] text-[#1A1917] border border-[#1A1917]/15 hover:bg-[#1A1917] hover:text-[#FAF7F2]"
                          }`}
                        >
                          <Mic className="w-3.5 h-3.5" />
                          {isSelected && status === "live"
                            ? "Active Language"
                            : `Converse in ${lang.nativeName}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Direct Inquiry Section */}
        <section
          id="contact"
          className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 lg:py-20"
        >
          <div className="rounded-2xl bg-[#F2EDE4]/75 border border-[#1A1917]/10 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs text-[#78716C]">
                Direct Collaboration &amp; Inquiries
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#1A1917] text-balance">
                Ready to connect with {careerProfile.fullName}?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4A4640]">
                Reach out directly for leadership roles, international
                consulting, or strategic partnerships—or ask Wonny to outline
                how William can contribute to your upcoming initiative.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={`mailto:${careerProfile.email}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium bg-[#1A1917] text-[#FAF7F2] hover:bg-[#7D5631] transition-colors whitespace-nowrap shrink-0"
              >
                {careerProfile.email}
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium bg-[#FAF7F2] text-[#1A1917] border border-[#1A1917]/15 hover:border-[#1A1917]/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-4 h-4 text-[#7D5631]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Email
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1A1917]/10 py-8">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
          <span>
            {careerProfile.fullName}
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            Wonny Voice Concierge
          </span>
          <span>English · Français · Español · Português · 한국어</span>
        </div>
      </footer>

      <CareerBriefModal
        key={isBriefModalOpen ? "open" : "closed"}
        isOpen={isBriefModalOpen}
        profile={careerProfile}
        onClose={() => setIsBriefModalOpen(false)}
        onSave={handleSaveCareerProfile}
      />
    </div>
  );
}
