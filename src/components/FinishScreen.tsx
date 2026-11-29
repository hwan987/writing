import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Eye, EyeOff, PlusCircle, Sparkles } from 'lucide-react';
import type { SupportLevel } from '../types';
import { SAMPLE_STORY } from '../utils/frames';
import {
  computeWordDiff,
  detectPrivacyIssues,
  splitIntoSentences,
  type PrivacyCheckResult,
} from '../utils/privacy';

interface FinishScreenProps {
  topic: string;
  firstDraft: string;
  finalText: string;
  reflection: string;
  level: SupportLevel;
  nextLevel: SupportLevel;
  hintCount: number;
  hintStages: number[];
  isSaved: boolean;
  saveMessage: string;
  privacyWarning: PrivacyCheckResult | null;
  onChangeReflection: (value: string) => void;
  onUpdateFinalText: (nextText: string) => void;
  onOpenMyRecords: () => void;
  onStartNewStory: () => void;
}

export function FinishScreen({
  topic,
  firstDraft,
  finalText,
  reflection,
  level,
  nextLevel,
  hintCount,
  hintStages,
  isSaved,
  saveMessage,
  privacyWarning,
  onChangeReflection,
  onUpdateFinalText,
  onOpenMyRecords,
  onStartNewStory,
}: FinishScreenProps) {
  const [showSample, setShowSample] = useState(false);
  const [isExtending, setIsExtending] = useState(false);
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState(0);
  const [detailDraft, setDetailDraft] = useState('');
  const [extendError, setExtendError] = useState('');

  const diffTokens = useMemo(
    () => computeWordDiff(firstDraft, finalText),
    [firstDraft, finalText]
  );

  const sentences = useMemo(() => splitIntoSentences(finalText), [finalText]);

  const handleOpenExtend = () => {
    const firstList = splitIntoSentences(finalText);
    const defaultIdx = firstList.length >= 2 ? 1 : 0;
    setSelectedSentenceIdx(defaultIdx);
    setDetailDraft(firstList[defaultIdx] || '');
    setExtendError('');
    setShowSample(false);
    setIsExtending(true);
  };

  const handleSelectSentence = (idx: number) => {
    setSelectedSentenceIdx(idx);
    setDetailDraft(sentences[idx] || '');
    setExtendError('');
  };

  const handleApplyExtension = () => {
    const trimmed = detailDraft.trim();
    if (!trimmed) {
      setExtendError('Please write a complete sentence with what you saw, heard, or did.');
      return;
    }

    const pii = detectPrivacyIssues(trimmed, topic);
    if (pii.hasPrivacyRisk) {
      setExtendError(pii.message);
      return;
    }

    const updatedSentences = [...sentences];
    if (updatedSentences.length === 0) {
      onUpdateFinalText(trimmed);
    } else {
      updatedSentences[selectedSentenceIdx] = trimmed;
      onUpdateFinalText(updatedSentences.join(' '));
    }
    setIsExtending(false);
    setExtendError('');
  };

  const stageLabel =
    hintStages.length > 0 ? ` (Stages ${hintStages.join(', ')})` : '';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Topic: {topic}</span>
          <span aria-hidden="true">·</span>
          <span>Compare First Draft and Final Story</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Your story is ready
        </h1>
      </div>

      {privacyWarning?.hasPrivacyRisk ? (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-950 space-y-1"
        >
          <p className="font-semibold">{privacyWarning.message}</p>
          <p className="text-xs text-amber-800">{privacyWarning.detail}</p>
        </div>
      ) : null}

      {isSaved && saveMessage ? (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-950">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{saveMessage}</span>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={onOpenMyRecords}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-900 hover:bg-emerald-100 transition-colors"
            >
              View My Records
            </button>
            <button
              type="button"
              onClick={onStartNewStory}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-800 text-white hover:bg-emerald-900 transition-colors"
            >
              New Story
            </button>
          </div>
        </div>
      ) : null}

      {/* Stacked First draft and Final story */}
      <section className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <h2 className="text-xs font-semibold text-slate-500">First draft</h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-wrap">
            {firstDraft || '(No draft)'}
          </p>
        </div>

        <div className="bg-white border border-indigo-200 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-indigo-800">
              Final story (changes highlighted)
            </h2>
            <span className="text-xs text-slate-500">Green words show what you added</span>
          </div>

          <p className="text-base sm:text-lg text-slate-900 leading-relaxed flex flex-wrap gap-x-1.5 gap-y-1">
            {diffTokens.map((tok, idx) => {
              if (tok.kind === 'added') {
                return (
                  <mark
                    key={`${idx}-${tok.text}`}
                    className="bg-emerald-100 text-emerald-950 px-1 rounded font-medium"
                  >
                    {tok.text}
                  </mark>
                );
              }
              if (tok.kind === 'removed') {
                return (
                  <span
                    key={`${idx}-${tok.text}`}
                    className="line-through text-slate-400 text-sm self-center"
                  >
                    {tok.text}
                  </span>
                );
              }
              return <span key={`${idx}-${tok.text}`}>{tok.text}</span>;
            })}
          </p>

          {!isExtending ? (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleOpenExtend}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs sm:text-sm font-medium hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-indigo-700" />
                <span>Add one more detail</span>
              </button>
              <span className="text-xs text-slate-500">
                Choose one sentence and add something you saw, heard, or did.
              </span>
            </div>
          ) : null}
        </div>
      </section>

      {/* Optional "Add one more detail" inline editor */}
      {isExtending ? (
        <section className="bg-white border border-indigo-300 rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">Add one more detail</h3>
            <p className="text-xs text-slate-600">
              Select a sentence below and expand it with what you saw, heard, or did.
            </p>
          </div>

          <div className="space-y-2">
            {sentences.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectSentence(idx)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                  selectedSentenceIdx === idx
                    ? 'border-indigo-700 bg-indigo-50 text-slate-900 font-medium'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {idx + 1}. {s}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <label htmlFor="extend-sentence-input" className="block text-xs font-medium text-slate-700">
              Edit the selected sentence
            </label>
            <textarea
              id="extend-sentence-input"
              rows={3}
              maxLength={600}
              value={detailDraft}
              onChange={(e) => setDetailDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            {extendError ? <p className="text-xs text-rose-600">{extendError}</p> : null}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsExtending(false)}
              className="min-h-[40px] px-4 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyExtension}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-indigo-700 text-white text-sm font-medium hover:bg-indigo-800"
            >
              Apply Change
            </button>
          </div>
        </section>
      ) : null}

      {/* What I changed (Reflection) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
        <label htmlFor="reflection-input" className="block text-sm font-semibold text-slate-900">
          What I changed
        </label>
        <p className="text-xs text-slate-600">
          Write one short note in English or Korean about how your final story reads compared to your first draft.
        </p>
        <textarea
          id="reflection-input"
          rows={3}
          maxLength={1000}
          value={reflection}
          onChange={(e) => onChangeReflection(e.target.value)}
          placeholder="e.g., I added that I burned the egg, so the reason is clearer."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
        />
      </section>

      {/* AI helped me with + See a sample */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Sparkles className="w-4 h-4 text-indigo-700" />
            <span>AI helped me with</span>
          </div>
          <p className="text-sm font-medium text-slate-900 tabular-nums">
            {hintCount} {hintCount === 1 ? 'hint' : 'hints'} used{stageLabel}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            Support Level {level}
            {nextLevel !== level ? ` → Next story: Level ${nextLevel}` : ` · Next story: Level ${nextLevel}`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-slate-500" />
              <span>Sample Story</span>
            </span>
            <button
              type="button"
              disabled={isExtending}
              onClick={() => setShowSample((prev) => !prev)}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              {showSample ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showSample ? 'Hide sample' : 'See a sample'}</span>
            </button>
          </div>
          {isExtending ? (
            <p className="text-xs text-slate-500">
              The sample stays hidden while you edit your sentence.
            </p>
          ) : showSample ? (
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
              {SAMPLE_STORY}
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Compare your finished story with a sample story after writing.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
