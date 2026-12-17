import React, { useState } from "react";
import { X, RotateCcw, Check } from "lucide-react";
import {
  CareerProfile,
  DEFAULT_CAREER_PROFILE,
} from "../data/careerProfile";

interface CareerBriefModalProps {
  isOpen: boolean;
  profile: CareerProfile;
  onClose: () => void;
  onSave: (nextProfile: CareerProfile) => void;
}

export const CareerBriefModal: React.FC<CareerBriefModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<CareerProfile>(profile);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const handleReset = () => {
    setDraft(DEFAULT_CAREER_PROFILE);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-[#1A1917]/30 backdrop-blur-[2px] transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-brief-title"
    >
      <div className="relative h-full w-full max-w-xl bg-[#FAF7F2] border-l border-[#1A1917]/12 overflow-y-auto p-6 sm:p-8 flex flex-col">
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#1A1917]/10">
          <div>
            <p className="text-xs text-[#78716C]">Wonny Knowledge Base</p>
            <h2
              id="career-brief-title"
              className="mt-1 font-serif text-2xl font-medium tracking-tight text-[#1A1917]"
            >
              Customize Career Brief
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#4A4640] hover:text-[#1A1917] hover:bg-[#F2EDE4] transition-colors focus-visible:outline-2 focus-visible:outline-[#7D5631]"
            aria-label="Close career brief editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-6 flex-1 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#4A4640]">
                Full Name
              </span>
              <input
                type="text"
                value={draft.fullName}
                onChange={(e) =>
                  setDraft({ ...draft, fullName: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg bg-[#F2EDE4] border border-[#1A1917]/12 px-3.5 py-2.5 text-sm text-[#1A1917] focus:outline-none focus:border-[#7D5631]"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#4A4640]">
                Contact Email
              </span>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="mt-1.5 w-full rounded-lg bg-[#F2EDE4] border border-[#1A1917]/12 px-3.5 py-2.5 text-sm text-[#1A1917] focus:outline-none focus:border-[#7D5631]"
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#4A4640]">
                Positioning Headline
              </span>
              <input
                type="text"
                value={draft.headline}
                onChange={(e) =>
                  setDraft({ ...draft, headline: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg bg-[#F2EDE4] border border-[#1A1917]/12 px-3.5 py-2.5 text-sm text-[#1A1917] focus:outline-none focus:border-[#7D5631]"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#4A4640]">
                Operating Hubs
              </span>
              <input
                type="text"
                value={draft.location}
                onChange={(e) =>
                  setDraft({ ...draft, location: e.target.value })
                }
                className="mt-1.5 w-full rounded-lg bg-[#F2EDE4] border border-[#1A1917]/12 px-3.5 py-2.5 text-sm text-[#1A1917] focus:outline-none focus:border-[#7D5631]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#4A4640]">
              Executive Summary (Shared directly with Wonny)
            </span>
            <textarea
              rows={4}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              className="mt-1.5 w-full rounded-lg bg-[#F2EDE4] border border-[#1A1917]/12 px-3.5 py-2.5 text-sm leading-relaxed text-[#1A1917] focus:outline-none focus:border-[#7D5631]"
              required
            />
          </label>

          <div className="space-y-4 pt-2 border-t border-[#1A1917]/10">
            <p className="text-xs font-medium text-[#4A4640]">
              Core Pillars of Expertise
            </p>
            {draft.pillars.map((pillar, idx) => (
              <div
                key={pillar.id}
                className="p-4 rounded-xl bg-[#F2EDE4]/70 border border-[#1A1917]/10 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) => {
                      const next = [...draft.pillars];
                      next[idx] = { ...pillar, title: e.target.value };
                      setDraft({ ...draft, pillars: next });
                    }}
                    placeholder="Pillar title"
                    className="rounded-lg bg-[#FAF7F2] border border-[#1A1917]/10 px-3 py-1.5 text-sm font-medium text-[#1A1917] focus:outline-none focus:border-[#7D5631]"
                  />
                  <input
                    type="text"
                    value={pillar.discipline}
                    onChange={(e) => {
                      const next = [...draft.pillars];
                      next[idx] = { ...pillar, discipline: e.target.value };
                      setDraft({ ...draft, pillars: next });
                    }}
                    placeholder="Disciplines"
                    className="rounded-lg bg-[#FAF7F2] border border-[#1A1917]/10 px-3 py-1.5 text-xs text-[#4A4640] focus:outline-none focus:border-[#7D5631]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={pillar.description}
                  onChange={(e) => {
                    const next = [...draft.pillars];
                    next[idx] = { ...pillar, description: e.target.value };
                    setDraft({ ...draft, pillars: next });
                  }}
                  className="w-full rounded-lg bg-[#FAF7F2] border border-[#1A1917]/10 px-3 py-1.5 text-xs leading-relaxed text-[#4A4640] focus:outline-none focus:border-[#7D5631]"
                />
              </div>
            ))}
          </div>

          <div className="mt-auto pt-6 border-t border-[#1A1917]/10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-[#4A4640] hover:text-[#1A1917] hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#4A4640] hover:text-[#1A1917] transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-medium bg-[#1A1917] text-[#FAF7F2] hover:bg-[#7D5631] transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                Save & Sync Wonny
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
