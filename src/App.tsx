import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  CoachFeedback,
  ScreenId,
  SupportLevel,
  TopicCategory,
  WritingSessionRecord,
} from './types';
import { FALLBACK_HINT_QUESTION, TEACHER_EMAIL } from './utils/frames';
import { detectPrivacyIssues, type PrivacyCheckResult } from './utils/privacy';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { StartScreen } from './components/StartScreen';
import { PlanScreen } from './components/PlanScreen';
import { DraftScreen } from './components/DraftScreen';
import { HintScreen } from './components/HintScreen';
import { RewriteScreen } from './components/RewriteScreen';
import { FinishScreen } from './components/FinishScreen';
import { RecordsView } from './components/RecordsView';

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sess_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createFallbackFeedback(): CoachFeedback {
  return {
    praise: '지금까지 쓴 문장을 보니 생각을 영어로 표현하려고 노력한 점이 좋아요.',
    focus: '가운데 문장을 다시 읽어 보세요.',
    question: FALLBACK_HINT_QUESTION,
    quotedPhrase: '',
    issueCategory: 'missing_detail',
    isResolved: false,
    isUncertain: false,
    isFallback: true,
  };
}

function clampLevel(val: unknown): SupportLevel {
  if (val === 1 || val === 2 || val === 3) return val;
  return 2;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [screen, setScreen] = useState<ScreenId>('start');
  const [lastWorkflowScreen, setLastWorkflowScreen] = useState<ScreenId>('plan');

  // Adaptive support level (defaults to 2 for new students)
  const [level, setLevel] = useState<SupportLevel>(2);
  const [nextLevel, setNextLevel] = useState<SupportLevel>(2);

  // Active writing session state
  const [sessionId, setSessionId] = useState<string>(createSessionId);
  const [hasCreatedInFirestore, setHasCreatedInFirestore] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<TopicCategory | null>(null);
  const [topic, setTopic] = useState('');
  const [isImagined, setIsImagined] = useState(false);

  const [planFirst, setPlanFirst] = useState('');
  const [planEvent, setPlanEvent] = useState('');
  const [planNow, setPlanNow] = useState('');

  const [workingDraft, setWorkingDraft] = useState('');
  const [firstDraft, setFirstDraft] = useState('');
  const [reflection, setReflection] = useState('');

  // Frame panel state (Level 1 auto-opens on Draft)
  const [showFrames, setShowFrames] = useState(false);

  // Coach & hint ladder state
  const [feedback, setFeedback] = useState<CoachFeedback>(createFallbackFeedback);
  const [hintCount, setHintCount] = useState(0);
  const [hintStages, setHintStages] = useState<number[]>([]);
  const [currentHintStage, setCurrentHintStage] = useState(1);
  const [revisionCheckCount, setRevisionCheckCount] = useState(0);
  const [hadUnclearMeaning, setHadUnclearMeaning] = useState(false);
  const [hasCheckedRevision, setHasCheckedRevision] = useState(false);
  const [coachLoading, setCoachLoading] = useState(false);

  // Privacy & save state
  const [privacyWarning, setPrivacyWarning] = useState<PrivacyCheckResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Records state
  const [myRecords, setMyRecords] = useState<WritingSessionRecord[]>([]);
  const [teacherRecords, setTeacherRecords] = useState<WritingSessionRecord[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  const isTeacher = Boolean(
    user && user.email === TEACHER_EMAIL && user.emailVerified
  );

  // Keep track of whether level 1 auto-opened frames for this draft visit
  const autoOpenedForSessionRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const profileRef = doc(db, 'userProfiles', nextUser.uid);
          const snap = await getDoc(profileRef);
          if (snap.exists()) {
            const loadedLevel = clampLevel(snap.data().currentLevel);
            setLevel(loadedLevel);
            setNextLevel(loadedLevel);
          } else {
            await setDoc(profileRef, {
              ownerId: nextUser.uid,
              displayName: (nextUser.displayName || 'Student').slice(0, 100),
              currentLevel: 2,
              updatedAt: serverTimestamp(),
            });
            setLevel(2);
            setNextLevel(2);
          }
        } catch (err) {
          console.error('Profile sync skipped:', err);
        }
      } else {
        setMyRecords([]);
        setTeacherRecords([]);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to student's own records
  useEffect(() => {
    if (!authReady || !user) return;
    setRecordsLoading(true);
    const q = query(
      collection(db, 'writingSessions'),
      where('ownerId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: WritingSessionRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            displayName: String(data.displayName || 'Student'),
            date: String(data.date || ''),
            topicCategory: (data.topicCategory as TopicCategory) || '직접 정하기',
            topic: String(data.topic || ''),
            isImagined: Boolean(data.isImagined),
            planFirst: String(data.planFirst || ''),
            planEvent: String(data.planEvent || ''),
            planNow: String(data.planNow || ''),
            level: clampLevel(data.level),
            nextLevel: clampLevel(data.nextLevel),
            hintCount: Number(data.hintCount || 0),
            hintStages: Array.isArray(data.hintStages) ? data.hintStages : [],
            firstDraft: String(data.firstDraft || ''),
            finalText: String(data.finalText || ''),
            reflection: String(data.reflection || ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        items.sort((a, b) => {
          const aSec = (a.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
        setMyRecords(items);
        setRecordsLoading(false);
      },
      (error) => {
        setRecordsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'writingSessions');
      }
    );

    return () => unsubscribe();
  }, [authReady, user]);

  // Listen to all records ONLY when teacher email is signed in
  useEffect(() => {
    if (!authReady || !user || !isTeacher) {
      setTeacherRecords([]);
      return;
    }

    const q = query(
      collection(db, 'writingSessions'),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: WritingSessionRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            displayName: String(data.displayName || 'Student'),
            date: String(data.date || ''),
            topicCategory: (data.topicCategory as TopicCategory) || '직접 정하기',
            topic: String(data.topic || ''),
            isImagined: Boolean(data.isImagined),
            planFirst: String(data.planFirst || ''),
            planEvent: String(data.planEvent || ''),
            planNow: String(data.planNow || ''),
            level: clampLevel(data.level),
            nextLevel: clampLevel(data.nextLevel),
            hintCount: Number(data.hintCount || 0),
            hintStages: Array.isArray(data.hintStages) ? data.hintStages : [],
            firstDraft: String(data.firstDraft || ''),
            finalText: String(data.finalText || ''),
            reflection: String(data.reflection || ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        setTeacherRecords(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'writingSessions');
      }
    );

    return () => unsubscribe();
  }, [authReady, user, isTeacher]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Login error:', err);
      setAuthError('Could not finish Google sign-in. Please allow popups and try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setScreen('start');
  };

  const handleSelectCategory = (category: TopicCategory) => {
    if (selectedCategory !== category) {
      setSelectedCategory(category);
      // Section 6: The topic field starts blank after the student picks a category
      setTopic('');
    }
  };

  const resetForNewStory = (startingLevel: SupportLevel) => {
    setSessionId(createSessionId());
    setHasCreatedInFirestore(false);
    setSelectedCategory(null);
    setTopic('');
    setIsImagined(false);
    setPlanFirst('');
    setPlanEvent('');
    setPlanNow('');
    setWorkingDraft('');
    setFirstDraft('');
    setReflection('');
    setShowFrames(false);
    setFeedback(createFallbackFeedback());
    setHintCount(0);
    setHintStages([]);
    setCurrentHintStage(1);
    setRevisionCheckCount(0);
    setHadUnclearMeaning(false);
    setHasCheckedRevision(false);
    setPrivacyWarning(null);
    setIsSaved(false);
    setSaveMessage('');
    setLevel(startingLevel);
    setNextLevel(startingLevel);
    autoOpenedForSessionRef.current = false;
    setLastWorkflowScreen('plan');
    setScreen('start');
  };

  const navigateWorkflow = (target: ScreenId) => {
    setPrivacyWarning(null);
    if (target === 'draft') {
      if (level === 1 && !autoOpenedForSessionRef.current) {
        setShowFrames(true);
        autoOpenedForSessionRef.current = true;
      } else if (level !== 1 && !autoOpenedForSessionRef.current) {
        setShowFrames(false);
        autoOpenedForSessionRef.current = true;
      }
    }
    if (target === 'plan' || target === 'draft' || target === 'hint' || target === 'rewrite' || target === 'finish') {
      setLastWorkflowScreen(target);
    }
    setScreen(target);
  };

  const callCoachApi = async (payload: {
    mode: 'hint' | 'check';
    draft: string;
    hintStage: number;
    previousFocus?: string;
    previousQuestion?: string;
    previousCategory?: string;
  }): Promise<CoachFeedback> => {
    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: payload.mode,
          topic,
          isImagined,
          planFirst,
          planEvent,
          planNow,
          draft: payload.draft,
          hintStage: payload.hintStage,
          previousFocus: payload.previousFocus || '',
          previousQuestion: payload.previousQuestion || '',
          previousCategory: payload.previousCategory || '',
        }),
      });

      if (!response.ok) {
        return createFallbackFeedback();
      }

      const data = (await response.json()) as CoachFeedback;
      return {
        praise: data.praise || '생각을 영어로 쓰려고 노력한 점이 좋아요.',
        focus: data.focus || '가운데 문장을 다시 읽어 보세요.',
        question: data.question || FALLBACK_HINT_QUESTION,
        quotedPhrase: data.quotedPhrase || '',
        issueCategory: data.issueCategory || 'missing_detail',
        isResolved: Boolean(data.isResolved),
        isUncertain: Boolean(data.isUncertain),
        checkSummary: data.checkSummary || '',
        isFallback: false,
      };
    } catch {
      return createFallbackFeedback();
    }
  };

  const handleStartToPlan = () => {
    if (!selectedCategory || !topic.trim()) return;
    navigateWorkflow('plan');
  };

  const handlePlanToDraft = () => {
    const combinedPlan = `${planFirst} ${planEvent} ${planNow}`;
    const pii = detectPrivacyIssues(combinedPlan, topic);
    if (pii.hasPrivacyRisk) {
      setPrivacyWarning(pii);
      return;
    }
    navigateWorkflow('draft');
  };

  const handleGetFirstHint = async () => {
    const trimmed = workingDraft.trim();
    if (!trimmed) return;

    const pii = detectPrivacyIssues(trimmed, topic);
    if (pii.hasPrivacyRisk) {
      setPrivacyWarning(pii);
      return;
    }
    setPrivacyWarning(null);

    // Freeze the first submitted draft for Before/After comparison (Section 5.1)
    if (!firstDraft) {
      setFirstDraft(trimmed);
    }

    setCoachLoading(true);
    const result = await callCoachApi({
      mode: 'hint',
      draft: trimmed,
      hintStage: 1,
    });
    setCoachLoading(false);

    setFeedback(result);
    setCurrentHintStage(1);
    setHasCheckedRevision(false);

    if (!result.isFallback) {
      setHintCount((c) => c + 1);
      setHintStages((prev) => (prev.includes(1) ? prev : [...prev, 1]));
      if (result.issueCategory === 'unclear') {
        setHadUnclearMeaning(true);
      }
    }

    navigateWorkflow('hint');
  };

  const handleRequestAnotherHint = async () => {
    const trimmed = workingDraft.trim();
    if (!trimmed || currentHintStage >= 3) return;

    const pii = detectPrivacyIssues(trimmed, topic);
    if (pii.hasPrivacyRisk) {
      setPrivacyWarning(pii);
      return;
    }
    setPrivacyWarning(null);

    const nextStage = Math.min(3, currentHintStage + 1);
    setCoachLoading(true);
    const result = await callCoachApi({
      mode: 'hint',
      draft: trimmed,
      hintStage: nextStage,
      previousFocus: feedback.focus,
      previousQuestion: feedback.question,
      previousCategory: feedback.issueCategory,
    });
    setCoachLoading(false);

    setFeedback(result);
    setCurrentHintStage(nextStage);

    if (!result.isFallback) {
      setHintCount((c) => c + 1);
      setHintStages((prev) => (prev.includes(nextStage) ? prev : [...prev, nextStage]));
      if (result.issueCategory === 'unclear') {
        setHadUnclearMeaning(true);
      }
    }
  };

  const handleCheckRevision = async () => {
    const trimmed = workingDraft.trim();
    if (!trimmed) return;

    const pii = detectPrivacyIssues(trimmed, topic);
    if (pii.hasPrivacyRisk) {
      setPrivacyWarning(pii);
      return;
    }
    setPrivacyWarning(null);

    const nextCheckNumber = revisionCheckCount + 1;
    setRevisionCheckCount(nextCheckNumber);

    setCoachLoading(true);
    const result = await callCoachApi({
      mode: 'check',
      draft: trimmed,
      hintStage: currentHintStage,
      previousFocus: feedback.focus,
      previousQuestion: feedback.question,
      previousCategory: feedback.issueCategory,
    });
    setCoachLoading(false);

    setFeedback(result);
    setHasCheckedRevision(true);

    if (result.issueCategory === 'unclear') {
      setHadUnclearMeaning(true);
    }

    // Adaptive level decision (Section 5.2 & 5.3)
    if (!result.isFallback && !result.isUncertain && !hadUnclearMeaning && result.issueCategory !== 'unclear') {
      const maxStage = hintStages.length > 0 ? Math.max(...hintStages) : currentHintStage;
      const unchangedClear =
        trimmed === firstDraft.trim() && result.issueCategory === 'clear';

      if (result.isResolved && hintCount === 1 && nextCheckNumber === 1 && !unchangedClear) {
        setNextLevel(clampLevel(Math.min(3, level + 1)));
      } else if (!result.isResolved && maxStage >= 3) {
        setNextLevel(clampLevel(Math.max(1, level - 1)));
      } else {
        setNextLevel(level);
      }
    }
  };

  const handleSaveSession = async () => {
    if (!user) return;
    const finalTrimmed = workingDraft.trim();
    const pii = detectPrivacyIssues(`${finalTrimmed} ${reflection}`, topic);
    if (pii.hasPrivacyRisk) {
      setPrivacyWarning(pii);
      return;
    }
    setPrivacyWarning(null);
    setSaving(true);

    const path = `writingSessions/${sessionId}`;
    try {
      const safeFirstDraft = (firstDraft || finalTrimmed).slice(0, 2000);
      const safeFinalText = finalTrimmed.slice(0, 2000);
      const safeTopic = (topic.trim() || 'My story').slice(0, 120);
      const safeCategory: TopicCategory = selectedCategory || '직접 정하기';

      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        displayName: (user.displayName || 'Student').slice(0, 100),
        date: getTodayDateString(),
        topicCategory: safeCategory,
        topic: safeTopic,
        isImagined,
        planFirst: planFirst.slice(0, 300),
        planEvent: planEvent.slice(0, 300),
        planNow: planNow.slice(0, 300),
        level,
        nextLevel,
        hintCount: Math.min(20, hintCount),
        hintStages: hintStages.slice(0, 10),
        firstDraft: safeFirstDraft,
        finalText: safeFinalText,
        reflection: reflection.slice(0, 1000),
        updatedAt: serverTimestamp(),
      };

      if (!hasCreatedInFirestore) {
        payload.createdAt = serverTimestamp();
        await setDoc(doc(db, 'writingSessions', sessionId), payload);
        setHasCreatedInFirestore(true);
      } else {
        await setDoc(doc(db, 'writingSessions', sessionId), payload, { merge: true });
      }

      // Persist adaptive nextLevel to user's profile
      const profileRef = doc(db, 'userProfiles', user.uid);
      await setDoc(
        profileRef,
        {
          ownerId: user.uid,
          displayName: (user.displayName || 'Student').slice(0, 100),
          currentLevel: nextLevel,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      setIsSaved(true);
      setSaveMessage('Your story is saved! You can open it anytime in My Records.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenSavedRecord = (rec: WritingSessionRecord) => {
    setSessionId(rec.id);
    setHasCreatedInFirestore(true);
    setSelectedCategory(rec.topicCategory);
    setTopic(rec.topic);
    setIsImagined(rec.isImagined);
    setPlanFirst(rec.planFirst);
    setPlanEvent(rec.planEvent);
    setPlanNow(rec.planNow);
    setLevel(rec.level);
    setNextLevel(rec.nextLevel);
    setHintCount(rec.hintCount);
    setHintStages(rec.hintStages);
    setFirstDraft(rec.firstDraft);
    setWorkingDraft(rec.finalText);
    setReflection(rec.reflection);
    setIsSaved(false);
    setSaveMessage('');
    setPrivacyWarning(null);
    navigateWorkflow('finish');
  };

  const hasInProgressWork = Boolean(topic.trim() || planFirst.trim() || workingDraft.trim());

  // Determine bottom bar Back & Primary actions per screen
  let onBack: (() => void) | undefined;
  let primaryLabel: string | undefined;
  let onPrimaryAction: (() => void) | undefined;
  let primaryDisabled = false;
  let primaryLoading = false;
  let secondaryRightAction: React.ReactNode;

  if (screen === 'start' && user) {
    primaryLabel = 'Start';
    onPrimaryAction = handleStartToPlan;
    primaryDisabled = !selectedCategory || !topic.trim();
  } else if (screen === 'plan') {
    onBack = () => setScreen('start');
    primaryLabel = 'Write';
    onPrimaryAction = handlePlanToDraft;
  } else if (screen === 'draft') {
    onBack = () => navigateWorkflow('plan');
    primaryLabel = 'Get a hint';
    onPrimaryAction = handleGetFirstHint;
    primaryDisabled = !workingDraft.trim();
    primaryLoading = coachLoading;
  } else if (screen === 'hint') {
    onBack = () => navigateWorkflow('draft');
    primaryLabel = 'Revise';
    onPrimaryAction = () => navigateWorkflow('rewrite');
    if (feedback.isResolved) {
      secondaryRightAction = (
        <button
          type="button"
          onClick={() => navigateWorkflow('finish')}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-sm font-semibold hover:bg-indigo-100 transition-colors whitespace-nowrap"
        >
          Finish
        </button>
      );
    }
  } else if (screen === 'rewrite') {
    onBack = () => navigateWorkflow('hint');
    if (hasCheckedRevision) {
      primaryLabel = 'Finish';
      onPrimaryAction = () => navigateWorkflow('finish');
      secondaryRightAction = (
        <button
          type="button"
          onClick={handleCheckRevision}
          disabled={!workingDraft.trim() || coachLoading}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap"
        >
          {coachLoading ? 'Checking...' : 'Check my change'}
        </button>
      );
    } else {
      primaryLabel = 'Check my change';
      onPrimaryAction = handleCheckRevision;
      primaryDisabled = !workingDraft.trim();
      primaryLoading = coachLoading;
    }
  } else if (screen === 'finish') {
    onBack = () => navigateWorkflow(hintCount > 0 ? 'rewrite' : 'draft');
    primaryLabel = isSaved ? 'Update Save' : 'Save';
    onPrimaryAction = handleSaveSession;
    primaryDisabled = !workingDraft.trim();
    primaryLoading = saving;
  }

  return (
    <ErrorBoundary>
      <AppShell
        screen={screen}
        level={level}
        userDisplayName={user?.displayName || null}
        isTeacher={isTeacher}
        isSignedIn={Boolean(user)}
        onGoHome={() => setScreen('start')}
        onOpenMyRecords={() => setScreen('my-records')}
        onOpenTeacherView={() => {
          if (isTeacher) setScreen('teacher-view');
        }}
        onSignOut={handleSignOut}
        onBack={onBack}
        primaryLabel={primaryLabel}
        onPrimaryAction={onPrimaryAction}
        primaryDisabled={primaryDisabled}
        primaryLoading={primaryLoading}
        secondaryRightAction={secondaryRightAction}
      >
        {screen === 'start' ? (
          <StartScreen
            isSignedIn={Boolean(user)}
            authLoading={authLoading}
            authError={authError}
            userDisplayName={user?.displayName || null}
            selectedCategory={selectedCategory}
            topic={topic}
            hasInProgressWork={hasInProgressWork}
            onSignIn={handleSignIn}
            onSelectCategory={handleSelectCategory}
            onChangeTopic={setTopic}
            onOpenMyRecords={() => setScreen('my-records')}
            onResumeWork={() => navigateWorkflow(lastWorkflowScreen)}
          />
        ) : null}

        {screen === 'plan' ? (
          <PlanScreen
            topic={topic}
            planFirst={planFirst}
            planEvent={planEvent}
            planNow={planNow}
            privacyWarning={privacyWarning}
            onChangePlanFirst={setPlanFirst}
            onChangePlanEvent={setPlanEvent}
            onChangePlanNow={setPlanNow}
          />
        ) : null}

        {screen === 'draft' ? (
          <DraftScreen
            topic={topic}
            level={level}
            planFirst={planFirst}
            planEvent={planEvent}
            planNow={planNow}
            draft={workingDraft}
            showFrames={showFrames}
            privacyWarning={privacyWarning}
            onToggleFrames={() => setShowFrames((prev) => !prev)}
            onChangeDraft={setWorkingDraft}
          />
        ) : null}

        {screen === 'hint' ? (
          <HintScreen
            topic={topic}
            draft={workingDraft}
            feedback={feedback}
            hintStage={currentHintStage}
          />
        ) : null}

        {screen === 'rewrite' ? (
          <RewriteScreen
            topic={topic}
            level={level}
            planFirst={planFirst}
            planEvent={planEvent}
            planNow={planNow}
            draft={workingDraft}
            feedback={feedback}
            hintStage={currentHintStage}
            hasCheckedRevision={hasCheckedRevision}
            showFrames={showFrames}
            loadingHint={coachLoading}
            privacyWarning={privacyWarning}
            onToggleFrames={() => setShowFrames((prev) => !prev)}
            onChangeDraft={setWorkingDraft}
            onRequestAnotherHint={handleRequestAnotherHint}
          />
        ) : null}

        {screen === 'finish' ? (
          <FinishScreen
            topic={topic}
            firstDraft={firstDraft || workingDraft}
            finalText={workingDraft}
            reflection={reflection}
            level={level}
            nextLevel={nextLevel}
            hintCount={hintCount}
            hintStages={hintStages}
            isSaved={isSaved}
            saveMessage={saveMessage}
            privacyWarning={privacyWarning}
            onChangeReflection={setReflection}
            onUpdateFinalText={setWorkingDraft}
            onOpenMyRecords={() => setScreen('my-records')}
            onStartNewStory={() => resetForNewStory(nextLevel)}
          />
        ) : null}

        {screen === 'my-records' ? (
          <RecordsView
            mode="my-records"
            records={myRecords}
            loading={recordsLoading}
            onBackHome={() => setScreen('start')}
            onOpenRecord={handleOpenSavedRecord}
          />
        ) : null}

        {screen === 'teacher-view' && isTeacher ? (
          <RecordsView
            mode="teacher-view"
            records={teacherRecords}
            loading={recordsLoading}
            onBackHome={() => setScreen('start')}
          />
        ) : null}
      </AppShell>
    </ErrorBoundary>
  );
}
