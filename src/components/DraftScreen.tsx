import React, { useRef } from 'react';
import { BookOpenCheck } from 'lucide-react';
import type { SupportLevel } from '../types';
import type { PrivacyCheckResult } from '../utils/privacy';
import { FramePanel } from './FramePanel';
import { Step1HintsCard } from './Step1HintsCard';

interface DraftScreenProps {
  topic: string;
  level: SupportLevel;
  planFirst: string;
  planEvent: string;
  planNow: string;
  draft: string;
  showFrames: boolean;
  privacyWarning: PrivacyCheckResult | null;
  onToggleFrames: () => void;
  onChangeDraft: (value: string) => void;
}

export function DraftScreen({
  topic,
  level,
  planFirst,
  planEvent,
  planNow,
  draft,
  showFrames,
  privacyWarning,
  onToggleFrames,
  onChangeDraft,
}: DraftScreenProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleInsertText = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      const separator = draft && !/\s$/.test(draft) ? ' ' : '';
      onChangeDraft(`${draft}${separator}${snippet}`);
      return;
    }

    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
    const inserted = `${needsLeadingSpace ? ' ' : ''}${snippet}`;
    const nextValue = `${before}${inserted}${after}`;

    onChangeDraft(nextValue);

    const nextCursor = before.length + inserted.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-xs text-slate-500">Topic: {topic}</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Write your three-sentence story
        </h1>
        <p className="text-sm text-slate-600">
          Connect your first thought, what happened, and what you think now in English. Four or five sentences are fine too.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step 1 Notes Hints (shown above editor on mobile, beside editor on desktop) */}
        <div className="lg:col-span-4 lg:order-2">
          <Step1HintsCard
            planFirst={planFirst}
            planEvent={planEvent}
            planNow={planNow}
            onInsertText={handleInsertText}
          />
        </div>

        {/* Main Editor Column */}
        <div className="lg:col-span-8 lg:order-1 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700">
              <span>First Thought</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span>What Happened</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span>Now I Think</span>
            </div>

            <button
              type="button"
              onClick={onToggleFrames}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showFrames
                  ? 'border-indigo-700 bg-indigo-50 text-indigo-800'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <BookOpenCheck className="w-4 h-4" />
              <span>{showFrames ? 'Hide Sentence Frames' : 'See Sentence Frames'}</span>
            </button>
          </div>

          {showFrames ? (
            <FramePanel
              level={level}
              onInsertOpening={handleInsertText}
              onClose={onToggleFrames}
            />
          ) : null}

          {privacyWarning?.hasPrivacyRisk ? (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-950 space-y-1"
            >
              <p className="font-semibold">{privacyWarning.message}</p>
              <p className="text-xs text-amber-800">{privacyWarning.detail}</p>
            </div>
          ) : null}

          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
            <label htmlFor="draft-editor" className="sr-only">
              English draft editor
            </label>
            <textarea
              ref={textareaRef}
              id="draft-editor"
              rows={6}
              maxLength={2000}
              value={draft}
              onChange={(e) => onChangeDraft(e.target.value)}
              placeholder="At first, I thought ... I tried to ... Now I think ..."
              className="w-full resize-y min-h-[170px] text-base sm:text-lg leading-relaxed text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
            />
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400 tabular-nums">
              <span>Write one short paragraph in English</span>
              <span>{draft.length} / 2000</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
