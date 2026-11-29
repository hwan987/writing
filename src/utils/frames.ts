import type { TopicCategory } from '../types';

export const TEACHER_EMAIL = 'choijunghwan0908@gmail.com';

export const TOPIC_CATEGORIES: { id: TopicCategory; label: string; hint: string }[] = [
  { id: '음식', label: 'Food', hint: 'e.g., spicy tteokbokki, cooking an egg, broccoli' },
  { id: '운동', label: 'Sports', hint: 'e.g., jump rope, being a goalkeeper, basketball free throws' },
  { id: '학교생활', label: 'School Life', hint: 'e.g., quiet library, class presentation, group project' },
  { id: '직접 정하기', label: 'My Own Topic', hint: 'e.g., walking in the rain, taking care of a puppy' },
];

export interface SentenceFrameRow {
  part: 'First Thought' | 'What Happened' | 'Now I Think';
  guidingQuestion: string;
  openings: string[];
  guideCue: string;
  wordForms?: string[];
}

export const SENTENCE_FRAMES: SentenceFrameRow[] = [
  {
    part: 'First Thought',
    guidingQuestion: 'What did you think at first?',
    openings: ['At first, I thought '],
    guideCue: 'Write a short sentence: subject + verb + your first idea.',
    wordForms: ['think → thought', 'feel → felt'],
  },
  {
    part: 'What Happened',
    guidingQuestion: 'What happened?',
    openings: ['I tried to ', 'I saw ', 'I heard '],
    guideCue:
      'Use a base verb after "to" (tried to cook), or add what you saw or heard. Any action works.',
    wordForms: ['try → tried', 'see → saw', 'hear → heard', 'go → went', 'find → found'],
  },
  {
    part: 'Now I Think',
    guidingQuestion: 'What do you think now?',
    openings: ['Now I think ', 'Now I feel '],
    guideCue: 'After "think", write your new idea. After "feel", write a feeling word.',
    wordForms: ['like → liked', 'want → wanted', 'need → needed'],
  },
];

export const SAMPLE_STORY =
  'At first, I thought being a goalkeeper was easy. I tried to stop a slow ball, but it went between my feet. Now I think goalkeepers need a lot of practice.';

export const FALLBACK_HINT_QUESTION =
  '가운데 문장을 다시 읽어 보세요. 어떤 일이 있어서 생각이 달라졌나요?';

export const STEP_LABELS = [
  { step: 1, screen: 'plan' as const, title: 'Plan' },
  { step: 2, screen: 'draft' as const, title: 'Draft' },
  { step: 3, screen: 'hint' as const, title: 'Hint' },
  { step: 4, screen: 'rewrite' as const, title: 'Rewrite' },
  { step: 5, screen: 'finish' as const, title: 'Finish' },
];
