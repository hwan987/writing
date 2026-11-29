import React from 'react';
import type { PrivacyCheckResult } from '../utils/privacy';

interface PlanScreenProps {
  topic: string;
  planFirst: string;
  planEvent: string;
  planNow: string;
  privacyWarning: PrivacyCheckResult | null;
  onChangePlanFirst: (value: string) => void;
  onChangePlanEvent: (value: string) => void;
  onChangePlanNow: (value: string) => void;
}

export function PlanScreen({
  topic,
  planFirst,
  planEvent,
  planNow,
  privacyWarning,
  onChangePlanFirst,
  onChangePlanEvent,
  onChangePlanNow,
}: PlanScreenProps) {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs text-slate-500">Topic: {topic}</p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Plan your story in three short notes
        </h1>
        <p className="text-sm text-slate-600">
          Write short sentences or keywords in English (or Korean if you need). These notes will stay visible as writing hints in the next steps.
        </p>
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

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="plan-first" className="text-sm font-semibold text-slate-900">
              First Thought
            </label>
            <span className="text-xs text-slate-500">Sentence 1 hint</span>
          </div>
          <p className="text-sm text-slate-700">What did you think at first?</p>
          <input
            id="plan-first"
            type="text"
            maxLength={300}
            value={planFirst}
            onChange={(e) => onChangePlanFirst(e.target.value)}
            placeholder="e.g., I thought cooking was easy."
            className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
          />
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="plan-event" className="text-sm font-semibold text-slate-900">
              What Happened
            </label>
            <span className="text-xs text-slate-500">Sentence 2 hint</span>
          </div>
          <p className="text-sm text-slate-700">What did you try, see, or hear?</p>
          <input
            id="plan-event"
            type="text"
            maxLength={300}
            value={planEvent}
            onChange={(e) => onChangePlanEvent(e.target.value)}
            placeholder="e.g., I burned the egg in the pan."
            className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
          />
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="plan-now" className="text-sm font-semibold text-slate-900">
              Now I Think
            </label>
            <span className="text-xs text-slate-500">Sentence 3 hint</span>
          </div>
          <p className="text-sm text-slate-700">What do you think or feel now?</p>
          <input
            id="plan-now"
            type="text"
            maxLength={300}
            value={planNow}
            onChange={(e) => onChangePlanNow(e.target.value)}
            placeholder="e.g., Now I think cooking takes practice."
            className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
          />
        </div>
      </div>
    </div>
  );
}
