import React from 'react';
import { ArrowLeft, BookOpen, Home, LogOut, ShieldCheck } from 'lucide-react';
import type { ScreenId, SupportLevel } from '../types';
import { STEP_LABELS } from '../utils/frames';

interface AppShellProps {
  screen: ScreenId;
  level: SupportLevel;
  userDisplayName: string | null;
  isTeacher: boolean;
  isSignedIn: boolean;
  onGoHome: () => void;
  onOpenMyRecords: () => void;
  onOpenTeacherView: () => void;
  onSignOut: () => void;
  onBack?: () => void;
  primaryLabel?: string;
  onPrimaryAction?: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  secondaryRightAction?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  screen,
  level,
  userDisplayName,
  isTeacher,
  isSignedIn,
  onGoHome,
  onOpenMyRecords,
  onOpenTeacherView,
  onSignOut,
  onBack,
  primaryLabel,
  onPrimaryAction,
  primaryDisabled = false,
  primaryLoading = false,
  secondaryRightAction,
  children,
}: AppShellProps) {
  const stepInfo = STEP_LABELS.find((s) => s.screen === screen);
  const isWorkflowScreen = Boolean(stepInfo);
  const showBottomBar = Boolean(onBack || primaryLabel);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        {isWorkflowScreen && stepInfo ? (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] min-w-[44px] inline-flex items-center gap-1.5 px-2 -ml-2 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              aria-label="Home"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>

            <div className="flex flex-col items-center min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                <span>{stepInfo.step} / 5</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span>{stepInfo.title}</span>
              </div>
              <div className="flex items-center gap-1 mt-1" aria-hidden="true">
                {STEP_LABELS.map((item) => (
                  <span
                    key={item.step}
                    className={`h-1 rounded-full transition-all ${
                      item.step === stepInfo.step
                        ? 'w-5 bg-indigo-700'
                        : item.step < stepInfo.step
                          ? 'w-2.5 bg-indigo-300'
                          : 'w-2.5 bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="text-right whitespace-nowrap shrink-0">
              <span className="text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
                Level {level}
              </span>
            </div>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onGoHome}
              className="text-xl font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center"
            >
              At First
            </button>

            {isSignedIn ? (
              <nav className="flex items-center gap-4 sm:gap-6">
                <button
                  type="button"
                  onClick={onOpenMyRecords}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    screen === 'my-records'
                      ? 'text-indigo-700 underline underline-offset-4'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>My Records</span>
                </button>

                {isTeacher ? (
                  <button
                    type="button"
                    onClick={onOpenTeacherView}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      screen === 'teacher-view'
                        ? 'text-indigo-700 underline underline-offset-4'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Teacher View</span>
                  </button>
                ) : null}

                <div className="hidden sm:flex items-center gap-3 text-sm text-slate-500 pl-2 border-l border-slate-200">
                  <span className="max-w-[140px] truncate">{userDisplayName || 'Student'}</span>
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[44px] inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </nav>
            ) : (
              <span className="text-sm text-slate-500 whitespace-nowrap shrink-0">
                Three-Sentence Story Writing
              </span>
            )}
          </div>
        )}
      </header>

      <main className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 ${showBottomBar ? 'pb-24' : 'pb-10'}`}>
        {children}
      </main>

      {showBottomBar ? (
        <footer className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div>
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 active:scale-[0.99] transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              {secondaryRightAction}
              {primaryLabel && onPrimaryAction ? (
                <button
                  type="button"
                  onClick={onPrimaryAction}
                  disabled={primaryDisabled || primaryLoading}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800 disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.99] transition-all inline-flex items-center justify-center whitespace-nowrap shrink-0 shadow-sm"
                >
                  {primaryLoading ? 'Thinking...' : primaryLabel}
                </button>
              ) : null}
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
