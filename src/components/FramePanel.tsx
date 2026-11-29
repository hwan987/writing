import React from 'react';
import { X } from 'lucide-react';
import type { SupportLevel } from '../types';
import { SENTENCE_FRAMES } from '../utils/frames';

interface FramePanelProps {
  level: SupportLevel;
  onInsertOpening: (opening: string) => void;
  onClose: () => void;
}

export function FramePanel({ level, onInsertOpening, onClose }: FramePanelProps) {
  return (
    <section
      aria-label="Sentence Frames"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Sentence Frames</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tap any starter to insert it at your cursor. You can edit or write freely anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          aria-label="Close sentence frames"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {SENTENCE_FRAMES.map((row) => (
          <div key={row.part} className="py-3 first:pt-0 last:pb-0 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">{row.part}</span>
              <span className="text-xs text-slate-500">{row.guidingQuestion}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {row.openings.map((opening) => (
                <button
                  key={opening}
                  type="button"
                  onClick={() => onInsertOpening(opening)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-900 text-sm font-medium hover:bg-indigo-100 active:scale-[0.99] transition-all whitespace-nowrap"
                >
                  {opening}…
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{row.guideCue}</p>

            {level === 1 && row.wordForms && row.wordForms.length > 0 ? (
              <p className="text-xs text-indigo-800 bg-indigo-50/50 px-2.5 py-1.5 rounded-lg">
                Helpful verb forms: {row.wordForms.join(' · ')}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
