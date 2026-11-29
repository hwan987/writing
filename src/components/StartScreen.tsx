import React, { useState } from 'react';
import { BookOpen, LogIn, PenLine } from 'lucide-react';
import type { TopicCategory } from '../types';
import { TOPIC_CATEGORIES } from '../utils/frames';

interface StartScreenProps {
  isSignedIn: boolean;
  authLoading: boolean;
  authError: string;
  userDisplayName: string | null;
  selectedCategory: TopicCategory | null;
  topic: string;
  hasInProgressWork: boolean;
  onSignIn: () => void;
  onSelectCategory: (category: TopicCategory) => void;
  onChangeTopic: (value: string) => void;
  onOpenMyRecords: () => void;
  onResumeWork: () => void;
}

export function StartScreen({
  isSignedIn,
  authLoading,
  authError,
  userDisplayName,
  selectedCategory,
  topic,
  hasInProgressWork,
  onSignIn,
  onSelectCategory,
  onChangeTopic,
  onOpenMyRecords,
  onResumeWork,
}: StartScreenProps) {
  const [imageError, setImageError] = useState(false);

  const selectedCategoryObj = TOPIC_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="space-y-8">
      {/* Hero section: Big unmistakable title + middle-school illustration */}
      <section className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-sm font-medium text-indigo-700">
                First Thought · What Happened · Now I Think
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-display text-balance">
                At First
              </h1>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-md">
                직접 겪은 일을 바탕으로 처음 생각이 바뀐 순간을 영어 세 문장으로 써 보는 글쓰기 앱이에요.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100">
              {!isSignedIn ? (
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authLoading}
                    className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800 disabled:opacity-50 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
                  </button>
                  {authError ? (
                    <p className="text-xs text-rose-600">{authError}</p>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-sm font-medium text-slate-700">
                    Welcome, <span className="text-slate-900 font-semibold">{userDisplayName || 'Student'}</span>!
                  </p>
                  {hasInProgressWork ? (
                    <button
                      type="button"
                      onClick={onResumeWork}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                    >
                      Resume My Draft
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[240px] sm:min-h-[320px] bg-slate-100 relative">
            {!imageError ? (
              <img
                src="/src/assets/images/start_hero_teen_story_1795745564206.jpg"
                alt="Illustration of a sunlit middle school classroom desk with an open notebook, headphones, and backpack"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-indigo-50 via-slate-50 to-amber-50 text-slate-700">
                <PenLine className="w-12 h-12 text-indigo-700 mb-3" />
                <span className="text-2xl font-bold font-display text-slate-900">At First</span>
                <span className="text-sm text-slate-500 mt-1">Three-Sentence Story Writing</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Topic Selection after Google login */}
      {isSignedIn ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
              1. Choose a topic area
            </h2>
            <p className="text-sm text-slate-600">
              Pick a category to enter your own real-life topic.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TOPIC_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`min-h-[52px] px-4 py-3 rounded-xl border text-sm font-semibold transition-all ${
                    isSelected
                      ? 'border-indigo-700 bg-indigo-700 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {selectedCategory ? (
            <div className="pt-2 space-y-2">
              <label htmlFor="topic-input" className="block text-sm font-medium text-slate-800">
                What experience in <span className="font-semibold">{selectedCategoryObj?.label}</span> do you want to write about?
              </label>
              <input
                id="topic-input"
                type="text"
                maxLength={120}
                value={topic}
                onChange={(e) => onChangeTopic(e.target.value)}
                placeholder={selectedCategoryObj?.hint || 'e.g., cooking an egg for the first time'}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>
          ) : null}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onOpenMyRecords}
              className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-indigo-700 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>My Records</span>
            </button>
            <span className="text-xs text-slate-400">
              Enter your topic and tap Start below
            </span>
          </div>
        </section>
      ) : null}
    </div>
  );
}
