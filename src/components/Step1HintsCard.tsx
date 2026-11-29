import React from 'react';
import { Lightbulb, Plus } from 'lucide-react';
import { isMostlyEnglish } from '../utils/privacy';

interface Step1HintsCardProps {
  planFirst: string;
  planEvent: string;
  planNow: string;
  onInsertText: (text: string) => void;
}

export function Step1HintsCard({
  planFirst,
  planEvent,
  planNow,
  onInsertText,
}: Step1HintsCardProps) {
  const rows = [
    {
      label: '1. First Thought',
      note: planFirst.trim(),
      starter: 'At first, I thought ',
    },
    {
      label: '2. What Happened',
      note: planEvent.trim(),
      starter: 'I tried to ',
    },
    {
      label: '3. Now I Think',
      note: planNow.trim(),
      starter: 'Now I think ',
    },
  ];

  const hasAnyNote = rows.some((r) => r.note.length > 0);

  return (
    <aside
      aria-label="Step 1 Writing Hints"
      className="bg-white border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-start gap-2">
        <Lightbulb className="w-4 h-4 text-indigo-700 mt-0.5 shrink-0" />
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Step 1 Notes · Writing Hints
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {hasAnyNote
              ? 'Use your Step 1 ideas below. Tap a button to add a starter or your own English note.'
              : 'No notes from Step 1 yet. You can tap any starter below to begin.'}
          </p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 text-sm">
        {rows.map((row) => {
          const canInsertNote = isMostlyEnglish(row.note);
          return (
            <div key={row.label} className="py-3 first:pt-1 last:pb-0 space-y-2">
              <p className="text-xs font-semibold text-slate-600">{row.label}</p>

              <p className="text-sm text-slate-900 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 break-words">
                {row.note || <span className="text-slate-400">No note added</span>}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {canInsertNote ? (
                  <button
                    type="button"
                    onClick={() => onInsertText(row.note)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-indigo-700 text-white text-xs font-medium hover:bg-indigo-800 inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Use my note</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => onInsertText(row.starter)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50/70 text-indigo-900 text-xs font-medium hover:bg-indigo-100 inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{row.starter}…</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
