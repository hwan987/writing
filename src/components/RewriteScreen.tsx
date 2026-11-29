import React, { useRef } from 'react';
import { BookOpenCheck, CheckCircle2, HelpCircle } from 'lucide-react';
import type { CoachFeedback, SupportLevel } from '../types';
import type { PrivacyCheckResult } from '../utils/privacy';
import { FramePanel } from './FramePanel';
import { Step1HintsCard } from './Step1HintsCard';

interface RewriteScreenProps {
  topic: string;
  level: SupportLevel;
  planFirst: string;
  planEvent: string;
  planNow: string;
  draft: string;
  feedback: CoachFeedback;
  hintStage: number;
  hasCheckedRevision: boolean;
  showFrames: boolean;
  loadingHint: boolean;
  privacyWarning: PrivacyCheckResult | null;
  onToggleFrames: () => void;
  onChangeDraft: (value: string) => void;
  onRequestAnotherHint: () => void;
}

export function RewriteScreen({
  topic,
  level,
  planFirst,
  planEvent,
  planNow,
  draft,
  feedback,
  hintStage,
  hasCheckedRevision,
  showFrames,
  loadingHint,
  privacyWarning,
  onToggleFrames,
  onChangeDraft,
  onRequestAnotherHint,
}: RewriteScreenProps) {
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-4">
        {/* Question kept above the editable draft */}
        <section className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-indigo-800">
            <span>Coach&apos;s Question · Hint {hintStage}</span>
            <span>Topic: {topic}</span>
          </div>
          <p className="text-base font-semibold text-slate-900 leading-relaxed">
            {feedback.question}
          </p>
          {hintStage >= 2 ? (
            <p className="text-xs sm:text-sm text-slate-700 pt-1">
              {feedback.focus}
            </p>
          ) : null}
        </section>

        {/* Structure labels + Sentence Frames button above the editor */}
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

        {/* Editable draft */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
          <label htmlFor="rewrite-editor" className="sr-only">
            Revise your English story
          </label>
          <textarea
            ref={textareaRef}
            id="rewrite-editor"
            rows={6}
            maxLength={2000}
            value={draft}
            onChange={(e) => onChangeDraft(e.target.value)}
            className="w-full resize-y min-h-[160px] text-base sm:text-lg leading-relaxed text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
          />
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400 tabular-nums">
            <span>Revise one part to make your story clearer</span>
            <span>{draft.length} / 2000</span>
          </div>
        </div>

        {/* "Another hint" below the editor */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onRequestAnotherHint}
            disabled={loadingHint || hintStage >= 3}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2 transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-indigo-700" />
            <span>
              {loadingHint
                ? 'Getting hint...'
                : hintStage >= 3
                  ? 'All 3 hints used'
                  : `Another hint (${hintStage + 1}/3)`}
            </span>
          </button>

          <span className="text-xs text-slate-500">AI can be wrong.</span>
        </div>

        {/* Revision check result */}
        {hasCheckedRevision ? (
          <section
            aria-live="polite"
            className={`border rounded-2xl p-4 sm:p-5 space-y-2 ${
              feedback.isResolved
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CheckCircle2
                className={`w-4 h-4 ${feedback.isResolved ? 'text-emerald-700' : 'text-indigo-700'}`}
              />
              <span>
                {feedback.isResolved ? 'Great update!' : 'Coach Check'}
              </span>
            </div>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              {feedback.checkSummary || feedback.praise}
            </p>
            {!feedback.isResolved ? (
              <p className="text-sm text-slate-700 pt-1">
                {feedback.focus} {feedback.question}
              </p>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Step 1 Notes Hints */}
      <div className="lg:col-span-4">
        <Step1HintsCard
          planFirst={planFirst}
          planEvent={planEvent}
          planNow={planNow}
          onInsertText={handleInsertText}
        />
      </div>
    </div>
  );
}
