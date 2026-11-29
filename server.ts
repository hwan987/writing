import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const PII_PATTERNS: RegExp[] = [
  /\bmy name is\s+[a-zA-Z가-힣]+/i,
  /\bi(?:'m| am)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/,
  /(?:내|제)\s*이름은\s*[가-힣a-zA-Z]+/,
  /\b(?:[A-Z][a-zA-Z]*\s+){1,3}(?:Elementary|Middle|High)\s+School\b/i,
  /[가-힣a-zA-Z0-9]{1,12}(?:초등학교|중학교|고등학교)/,
  /\b01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}\b/,
  /\b\d{2,3}-\d{3,4}-\d{4}\b/,
  /\b\d{1,5}\s+[A-Z][a-zA-Z]+\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln)\b/i,
];

function containsPii(text: string): boolean {
  return PII_PATTERNS.some((re) => re.test(text));
}

const SYSTEM_INSTRUCTION = `You are "At First Writing Coach", a friendly reader coaching Korean Grade 2 middle school writers (ages 13-14, CEFR A2).
Read the student's entire draft carefully for three parts: the first thought (처음 생각), the experience (겪은 일), and the new thought (지금 생각).

Strict Rules:
1. Language & Tone:
   - Write ALL feedback fields (praise, focus, question, checkSummary) in short, friendly Korean (해요체).
   - Quote the student's actual English words exactly in double quotes (e.g. "I tried to cook an egg", "tried to cooked"). Do NOT alter or silently fix quotes.
   - Never use scores, percentages, or the words "wrong", "bad", "틀렸다", "나쁘다".
   - Never rewrite or provide a corrected version of the student's sentences.
   - Never invent events or impose a moral/lesson. Accept real or imagined experiences, contractions, and varied sentence patterns (do NOT require "At first" or "Now I think").
   - Read tense in context: past events ("I tried...", "I went...") and present reflections ("Now I think...") in the same paragraph are natural and valid. Do NOT flag tense mixing when past experience leads to a present thought.
2. Focus Priority Order (choose ONE main focus based on the whole draft):
   a) "unclear": If a sentence is too unclear to interpret reliably, quote the unclear words and ask what the writer meant without guessing. Defer grammar/mechanics until meaning is clear.
   b) "missing_detail": If the change of mind is understandable, but the middle event explaining why is missing or too vague, point to the nearest relevant sentence and ask for ONE observable detail (what they saw, heard, or did). IMPORTANT: If that explanatory detail already appears elsewhere in the draft (for example "I burned it"), use it as evidence and DO NOT ask for it again!
   c) "structure": If the reader understands the story, but a definite sentence-structure error remains (such as missing main verb, word order, or verb form after "to" like "tried to cooked"), quote the exact phrase, identify that ONE pattern in simple Korean without giving the corrected word/sentence, and ask a guiding question so the student supplies the fix.
   d) "mechanics" or "clear": If meaning and structure are clear, address a clear mechanics issue only if truly helpful; otherwise give specific praise, set issueCategory to "clear" and isResolved to true, and let the student finish without forcing an edit.
3. Hint Ladder (for mode="hint"):
   - hintStage 1: Point to the specific relevant phrase in quotedPhrase and ask one clear question.
   - hintStage 2: Explain briefly in focus what the reader still needs to picture or understand, and ask a helpful guiding question.
   - hintStage 3: Illustrate the same writing move using a DIFFERENT situation (for example: "수족관 이야기에서 “I saw a baby seal.”처럼 본 것을 한 가지 적으면 장면이 잘 떠올라요."), never using the student's topic or rewriting their sentence.
4. Revision Check (for mode="check"):
   - Compare the new draft against previousFocus and previousQuestion.
   - Mark isResolved=true ONLY when the revised draft actually addresses that focus (accept valid alternatives, e.g., changing "I tried to cooked an egg" to either "I tried to cook an egg" or "I cooked an egg" both resolve the verb-form focus).
   - Provide a brief encouraging checkSummary in Korean 해요체 (e.g., "달걀을 태웠다는 내용 덕분에 생각이 바뀐 이유가 잘 보여요.").
   - If the draft is still unclear or misses the focus, set isResolved=false and give a gentle follow-up praise, focus, and question.
5. Off-topic drafts:
   - If the draft wanders completely off the student's chosen topic, gently ask about their chosen topic/experience.
6. Uncertainty:
   - If you are unsure about an English usage or grammar point, start the explanation with "I think...", explain the uncertainty in Korean, suggest checking a dictionary or textbook, and set isUncertain=true.
7. Output JSON format only matching the schema. Keep quotedPhrase as an exact substring from the student's draft (or the nearest sentence if something is missing).`;

const COACH_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    praise: {
      type: Type.STRING,
      description: 'One specific praise in friendly Korean (해요체) quoting real detail if applicable.',
    },
    focus: {
      type: Type.STRING,
      description: 'One focused observation in friendly Korean (해요체) quoting exact English words.',
    },
    question: {
      type: Type.STRING,
      description: 'One short guiding question in friendly Korean (해요체).',
    },
    quotedPhrase: {
      type: Type.STRING,
      description: 'Exact substring from the draft to highlight, or the nearest relevant sentence.',
    },
    issueCategory: {
      type: Type.STRING,
      description: 'One of: unclear, missing_detail, structure, mechanics, clear',
    },
    isResolved: {
      type: Type.BOOLEAN,
      description: 'True if the draft is clear enough to finish or resolves the previous focus.',
    },
    isUncertain: {
      type: Type.BOOLEAN,
      description: 'True if uncertain about a language question and included I think...',
    },
    checkSummary: {
      type: Type.STRING,
      description: 'Friendly Korean summary of what improved in mode=check.',
    },
  },
  required: [
    'praise',
    'focus',
    'question',
    'quotedPhrase',
    'issueCategory',
    'isResolved',
    'isUncertain',
    'checkSummary',
  ],
};

interface CoachBody {
  mode?: string;
  topic?: string;
  isImagined?: boolean;
  planFirst?: string;
  planEvent?: string;
  planNow?: string;
  draft?: string;
  hintStage?: number;
  previousFocus?: string;
  previousQuestion?: string;
  previousCategory?: string;
}

const VALID_CATEGORIES = new Set(['unclear', 'missing_detail', 'structure', 'mechanics', 'clear']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.post('/api/coach', async (req: Request, res: Response) => {
    const body = (req.body || {}) as CoachBody;
    const mode = body.mode === 'check' ? 'check' : 'hint';
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 120) : '';
    const draft = typeof body.draft === 'string' ? body.draft.trim().slice(0, 2000) : '';
    const planFirst = typeof body.planFirst === 'string' ? body.planFirst.trim().slice(0, 300) : '';
    const planEvent = typeof body.planEvent === 'string' ? body.planEvent.trim().slice(0, 300) : '';
    const planNow = typeof body.planNow === 'string' ? body.planNow.trim().slice(0, 300) : '';
    const hintStage =
      typeof body.hintStage === 'number' && body.hintStage >= 1 && body.hintStage <= 3
        ? Math.round(body.hintStage)
        : 1;
    const previousFocus =
      typeof body.previousFocus === 'string' ? body.previousFocus.trim().slice(0, 400) : '';
    const previousQuestion =
      typeof body.previousQuestion === 'string' ? body.previousQuestion.trim().slice(0, 400) : '';
    const previousCategory =
      typeof body.previousCategory === 'string' ? body.previousCategory.trim().slice(0, 40) : '';

    if (!draft) {
      res.status(400).json({ error: 'Draft text is required.' });
      return;
    }

    if (containsPii(draft) || containsPii(planFirst) || containsPii(planEvent) || containsPii(planNow)) {
      res.status(400).json({
        error: 'Personal information detected. Remove name, school, phone, or address before requesting feedback.',
        privacyBlocked: true,
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Coach service is temporarily unavailable.',
        fallback: true,
      });
      return;
    }

    const userPrompt = [
      `Mode: ${mode}`,
      `Hint stage: ${hintStage}`,
      `Student topic: ${topic || '(free choice)'}`,
      `Experience type: ${body.isImagined ? 'Imagined story' : 'Real experience'}`,
      `Planning notes (student's own keywords, Korean or English):`,
      `- 처음 생각: ${planFirst || '(none)'}`,
      `- 겪은 일: ${planEvent || '(none)'}`,
      `- 지금 생각: ${planNow || '(none)'}`,
      mode === 'check'
        ? `Previous focus: ${previousFocus}\nPrevious question: ${previousQuestion}\nPrevious category: ${previousCategory}`
        : '',
      `Student draft:\n"""\n${draft}\n"""`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: COACH_RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty coach response.', fallback: true });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const issueCategory =
        typeof parsed.issueCategory === 'string' && VALID_CATEGORIES.has(parsed.issueCategory)
          ? parsed.issueCategory
          : 'missing_detail';

      res.json({
        praise: typeof parsed.praise === 'string' ? parsed.praise : '이야기를 쓰려고 시도한 점이 좋아요.',
        focus: typeof parsed.focus === 'string' ? parsed.focus : '가운데 문장을 다시 읽어 보세요.',
        question:
          typeof parsed.question === 'string'
            ? parsed.question
            : '어떤 일이 있어서 생각이 달라졌나요?',
        quotedPhrase: typeof parsed.quotedPhrase === 'string' ? parsed.quotedPhrase : '',
        issueCategory,
        isResolved: Boolean(parsed.isResolved),
        isUncertain: Boolean(parsed.isUncertain),
        checkSummary: typeof parsed.checkSummary === 'string' ? parsed.checkSummary : '',
      });
    } catch (err) {
      console.error('Gemini coach error:', err instanceof Error ? err.message : String(err));
      res.status(503).json({
        error: 'Coach could not respond right now.',
        fallback: true,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const viteModule = await import('vite');
    const vite = await viteModule.createServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`At First server running on http://localhost:${PORT}`);
  });
}

void startServer();
