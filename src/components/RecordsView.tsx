import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Search, ShieldCheck } from 'lucide-react';
import type { SupportLevel, TopicCategory, WritingSessionRecord } from '../types';
import { TOPIC_CATEGORIES } from '../utils/frames';

interface RecordsViewProps {
  mode: 'my-records' | 'teacher-view';
  records: WritingSessionRecord[];
  loading: boolean;
  onBackHome: () => void;
  onOpenRecord?: (record: WritingSessionRecord) => void;
}

function getCategoryLabel(cat: TopicCategory): string {
  return TOPIC_CATEGORIES.find((c) => c.id === cat)?.label || 'My Own Topic';
}

export function RecordsView({
  mode,
  records,
  loading,
  onBackHome,
  onOpenRecord,
}: RecordsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | SupportLevel>('all');

  const isTeacherMode = mode === 'teacher-view';

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((rec) => {
      if (levelFilter !== 'all' && rec.level !== levelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.displayName.toLowerCase().includes(q) ||
        rec.topic.toLowerCase().includes(q) ||
        rec.finalText.toLowerCase().includes(q)
      );
    });
  }, [records, searchTerm, levelFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-800">
            {isTeacherMode ? <ShieldCheck className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
            <span>{isTeacherMode ? 'Read-only class records' : 'Your saved stories'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {isTeacherMode ? 'Teacher View' : 'My Records'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isTeacherMode ? 'Search by student or topic' : 'Search by topic or sentence'}
            className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          {(['all', 1, 2, 3] as const).map((lvl) => (
            <button
              key={String(lvl)}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                levelFilter === lvl
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lvl === 'all' ? 'All' : `Level ${lvl}`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          Loading records...
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">No records found yet.</p>
          <p className="text-xs text-slate-500">
            {isTeacherMode
              ? 'Student writing sessions will appear here once saved.'
              : 'Finish a story and click Save to keep it in My Records.'}
          </p>
        </div>
      ) : isTeacherMode ? (
        /* Teacher View: Read-only table on desktop, cards on mobile */
        <>
          <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4 whitespace-nowrap">Student</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Topic</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Level</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Hints</th>
                    <th className="py-3.5 px-4 min-w-[220px]">First draft</th>
                    <th className="py-3.5 px-4 min-w-[240px]">Final text</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm align-top">
                  {filteredRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {rec.displayName}
                      </td>
                      <td className="py-4 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {rec.date}
                      </td>
                      <td className="py-4 px-4 text-slate-800">
                        <div className="font-medium">{rec.topic}</div>
                        <div className="text-xs text-slate-500">
                          {getCategoryLabel(rec.topicCategory)}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        Level {rec.level}
                      </td>
                      <td className="py-4 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        {rec.hintCount}
                        {rec.hintStages.length > 0 ? ` (${rec.hintStages.join(', ')})` : ''}
                      </td>
                      <td className="py-4 px-4 text-slate-600 leading-relaxed">
                        {rec.firstDraft}
                      </td>
                      <td className="py-4 px-4 text-slate-900 leading-relaxed">
                        <div>{rec.finalText}</div>
                        {rec.reflection ? (
                          <p className="text-xs text-slate-500 mt-2">
                            Reflection: {rec.reflection}
                          </p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:hidden space-y-4">
            {filteredRecords.map((rec) => (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">{rec.displayName}</h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {rec.date} · Level {rec.level} · {rec.hintCount} hints
                  </span>
                </div>
                <p className="text-sm font-medium text-indigo-800">
                  {rec.topic} ({getCategoryLabel(rec.topicCategory)})
                </p>
                <div className="space-y-2 pt-2 border-t border-slate-100 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500">First draft</p>
                    <p className="text-slate-600 mt-0.5">{rec.firstDraft}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Final text</p>
                    <p className="text-slate-900 mt-0.5">{rec.finalText}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        /* Student My Records */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecords.map((rec) => (
            <article
              key={rec.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                  <span>{rec.date}</span>
                  <span>
                    Level {rec.level} · {rec.hintCount} {rec.hintCount === 1 ? 'hint' : 'hints'}
                    {rec.hintStages.length > 0 ? ` (Stages ${rec.hintStages.join(', ')})` : ''}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-semibold text-slate-900">{rec.topic}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {getCategoryLabel(rec.topicCategory)}
                  </p>
                </div>

                <div className="space-y-2 text-sm pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-slate-500">First draft</p>
                    <p className="text-slate-600 mt-0.5 line-clamp-3">{rec.firstDraft}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-indigo-800">Final story</p>
                    <p className="text-slate-900 mt-0.5">{rec.finalText}</p>
                  </div>
                  {rec.reflection ? (
                    <p className="text-xs text-slate-500 pt-1">Reflection: {rec.reflection}</p>
                  ) : null}
                </div>
              </div>

              {onOpenRecord ? (
                <button
                  type="button"
                  onClick={() => onOpenRecord(rec)}
                  className="min-h-[42px] w-full px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm font-medium hover:bg-slate-100 transition-colors"
                >
                  Open Story
                </button>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
