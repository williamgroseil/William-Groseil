import React from "react";
import type { LiveConnectionState } from "../hooks/useWonnyLive";

interface AcousticOrbProps {
  status: LiveConnectionState;
  isWonnySpeaking: boolean;
  isMuted: boolean;
  inputLevel: number;
  outputLevel: number;
}

export const AcousticOrb: React.FC<AcousticOrbProps> = ({
  status,
  isWonnySpeaking,
  isMuted,
  inputLevel,
  outputLevel,
}) => {
  const activeEnergy =
    status === "live"
      ? isWonnySpeaking
        ? Math.max(0.18, outputLevel)
        : isMuted
        ? 0.04
        : Math.max(0.08, inputLevel)
      : status === "connecting"
      ? 0.14
      : 0.02;

  const bars = 28;
  const ringScale = 1 + activeEnergy * 0.14;
  const outerRingScale = 1 + activeEnergy * 0.24;

  return (
    <div
      className="relative flex flex-col items-center justify-center py-6 select-none"
      aria-hidden="true"
    >
      <div className="relative flex items-center justify-center w-44 h-44">
        {/* Outer architectural acoustic ring */}
        <div
          className="absolute inset-0 rounded-full border border-[#7D5631]/25 transition-transform duration-150 ease-editorial"
          style={{ transform: `scale(${outerRingScale})` }}
        />
        {/* Middle harmonic ring */}
        <div
          className="absolute inset-4 rounded-full border border-[#1A1917]/15 transition-transform duration-150 ease-editorial"
          style={{ transform: `scale(${ringScale})` }}
        />
        {/* Core cream-linen medallion */}
        <div className="relative flex items-center justify-center w-28 h-28 rounded-full bg-[#FAF7F2] border border-[#1A1917]/15 shadow-sm">
          <div className="flex items-center justify-center gap-[3px] h-10 px-3">
            {Array.from({ length: bars }).map((_, index) => {
              const centerDist = Math.abs(index - (bars - 1) / 2) / (bars / 2);
              const envelope = Math.max(0.2, 1 - centerDist * 0.85);
              const harmonic =
                0.5 + 0.5 * Math.sin(index * 0.85 + activeEnergy * 18);
              const heightPct =
                status === "live"
                  ? Math.min(100, Math.max(14, (activeEnergy * 88 * envelope * (0.65 + harmonic * 0.6))))
                  : status === "connecting"
                  ? 22 + harmonic * 18
                  : 14 + envelope * 12;

              return (
                <span
                  key={index}
                  className={`w-[2px] rounded-full transition-all duration-100 ease-editorial ${
                    status === "live" && isWonnySpeaking
                      ? "bg-[#7D5631]"
                      : status === "live"
                      ? "bg-[#1A1917]"
                      : "bg-[#1A1917]/30"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
