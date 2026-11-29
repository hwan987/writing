import React from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import type { CoachFeedback } from '../types';
import { splitIntoSentences } from '../utils/privacy';

interface HintScreenProps {
  topic: string;
  draft: string;
  feedback: CoachFeedback;
  hintStage: number;
}

function renderHighlightedDraft(draft: string, quotedPhrase: string): React.ReactNode {
  const cleanPhrase = quotedPhrase.trim().replace(/^["'“”]+|["'“”]+$/g, '');
  if (cleanPhrase) {
    const idx = draft.toLowerCase().indexOf(cleanPhrase.toLowerCase());
    if (idx !== -1) {
      const before = draft.slice(0, idx);
      const match = draft.slice(idx, idx + cleanPhrase.length);
      const after = draft.slice(idx + cleanPhrase.length);
      return (
        <>
          {before}
          <mark className="bg-amber-100 text-slate-900 px-1 py-0.5 rounded font-medium">
            {match}
          </mark>
          {after}
        </>
      );
    }
  }

  const sentences = splitIntoSentences(draft);
  if (sentences.length >= 2) {
    const targetSentence = sentences[1];
    const idx = draft.indexOf(targetSentence);
    if (idx !== -1) {
      return (
        <>
          {draft.slice(0, idx)}
          <mark className="bg-amber-100 text-slate-900 px-1 py-0.5 rounded font-medium">
            {targetSentence}
          </mark>
          {draft.slice(idx + targetSentence.length)}
        </>
      );
    }
  }

  return draft;
}

export function HintScreen({ topic, draft, feedback, hintStage }: HintScreenProps) {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Topic: {topic}</span>
          <span aria-hidden="true">·</span>
          <span>Hint {hintStage}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Read your story like a reader
        </h1>
      </div>

      {/* Draft with one highlighted phrase */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-2">
        <p className="text-xs font-medium text-slate-500">Your Draft (highlighted focus)</p>
        <p className="text-base sm:text-lg leading-relaxed text-slate-900 whitespace-pre-wrap">
          {renderHighlightedDraft(draft, feedback.quotedPhrase)}
        </p>
      </section>

      {/* Coach Feedback */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-800">
          <MessageCircleQuestion className="w-4 h-4" />
          <span>At First Writing Coach</span>
        </div>

        <div className="space-y-4 divide-y divide-slate-100">
          <div className="space-y-1">
            <h2 className="text-xs font-semibold text-emerald-800">What Went Well</h2>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              {feedback.praise}
            </p>
          </div>

          <div className="pt-4 space-y-1">
            <h2 className="text-xs font-semibold text-amber-800">One Thing to Check</h2>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              {feedback.focus}
            </p>
          </div>

          <div className="pt-4 space-y-1">
            <h2 className="text-xs font-semibold text-indigo-800">Question</h2>
            <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
              {feedback.question}
            </p>
          </div>
        </div>

        {feedback.isFallback ? (
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            The coach could not connect right now, so a default prompt is shown. Your draft and level are safe.
          </p>
        ) : null}

        <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
          <span>AI can be wrong.</span>
        </div>
      </section>
    </div>
  );
}
