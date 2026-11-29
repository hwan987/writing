export type ScreenId =
  | 'start'
  | 'plan'
  | 'draft'
  | 'hint'
  | 'rewrite'
  | 'finish'
  | 'my-records'
  | 'teacher-view';

export type TopicCategory = '음식' | '운동' | '학교생활' | '직접 정하기';

export type SupportLevel = 1 | 2 | 3;

export type IssueCategory =
  | 'unclear'
  | 'missing_detail'
  | 'structure'
  | 'mechanics'
  | 'clear';

export interface CoachFeedback {
  praise: string;
  focus: string;
  question: string;
  quotedPhrase: string;
  issueCategory: IssueCategory;
  isResolved: boolean;
  isUncertain: boolean;
  checkSummary?: string;
  isFallback?: boolean;
}

export interface WritingSessionRecord {
  id: string;
  ownerId: string;
  displayName: string;
  date: string;
  topicCategory: TopicCategory;
  topic: string;
  isImagined: boolean;
  planFirst: string;
  planEvent: string;
  planNow: string;
  level: SupportLevel;
  nextLevel: SupportLevel;
  hintCount: number;
  hintStages: number[];
  firstDraft: string;
  finalText: string;
  reflection: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfileRecord {
  ownerId: string;
  displayName: string;
  currentLevel: SupportLevel;
  updatedAt?: unknown;
}
