export interface PrivacyCheckResult {
  hasPrivacyRisk: boolean;
  reason: 'name_or_school' | 'contact_or_address' | null;
  message: string;
  detail: string;
}

const NAME_PATTERNS: RegExp[] = [
  /\bmy name is\s+[a-zA-Z가-힣]+/i,
  /\bi(?:'m| am)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/,
  /(?:내|제)\s*이름은\s*[가-힣a-zA-Z]+/,
  /이름\s*[:：]\s*[가-힣a-zA-Z]+/,
];

const SCHOOL_PATTERNS: RegExp[] = [
  /\b(?:[A-Z][a-zA-Z]*\s+){1,3}(?:Elementary|Middle|High)\s+School\b/i,
  /\b(?:at|in|from)\s+[A-Z][a-zA-Z]+\s+School\b/,
  /[가-힣a-zA-Z0-9]{1,12}(?:초등학교|중학교|고등학교)/,
];

const PHONE_PATTERNS: RegExp[] = [
  /\b01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}\b/,
  /\b\d{2,3}-\d{3,4}-\d{4}\b/,
];

const ADDRESS_PATTERNS: RegExp[] = [
  /\b\d{1,5}\s+[A-Z][a-zA-Z]+\s+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln)\b/i,
  /[가-힣]{1,10}(?:시|구|군)\s+[가-힣]{1,10}(?:동|읍|면|로|길)\s*\d*/,
  /\b(?:apt|apartment)\s*#?\d+/i,
];

export function detectPrivacyIssues(text: string, topic?: string): PrivacyCheckResult {
  const cleaned = text.trim();
  if (!cleaned) {
    return { hasPrivacyRisk: false, reason: null, message: '', detail: '' };
  }

  const hasName = NAME_PATTERNS.some((re) => re.test(cleaned));
  const hasSchool = SCHOOL_PATTERNS.some((re) => re.test(cleaned));
  const hasPhone = PHONE_PATTERNS.some((re) => re.test(cleaned));
  const hasAddress = ADDRESS_PATTERNS.some((re) => re.test(cleaned));

  if (hasName || hasSchool) {
    const safeTopic = topic?.trim() ? topic.trim() : 'your topic';
    return {
      hasPrivacyRisk: true,
      reason: 'name_or_school',
      message: `Please remove your name and school. You can still write about ${safeTopic}.`,
      detail: 'Edit your text above without personal names or school names, then try again.',
    };
  }

  if (hasPhone || hasAddress) {
    const safeTopic = topic?.trim() ? topic.trim() : 'your topic';
    return {
      hasPrivacyRisk: true,
      reason: 'contact_or_address',
      message: `Please remove personal contact or address details. You can still write about ${safeTopic}.`,
      detail: 'Remove phone numbers or street addresses, then try again.',
    };
  }

  return { hasPrivacyRisk: false, reason: null, message: '', detail: '' };
}

export interface DiffToken {
  text: string;
  kind: 'same' | 'added' | 'removed';
}

function tokenizeWords(input: string): string[] {
  return input
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

export function computeWordDiff(firstDraft: string, finalText: string): DiffToken[] {
  const a = tokenizeWords(firstDraft);
  const b = tokenizeWords(finalText);
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i].toLowerCase() === b[j].toLowerCase()) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i].toLowerCase() === b[j].toLowerCase()) {
      tokens.push({ text: b[j], kind: 'same' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ text: a[i], kind: 'removed' });
      i++;
    } else {
      tokens.push({ text: b[j], kind: 'added' });
      j++;
    }
  }
  while (i < m) {
    tokens.push({ text: a[i], kind: 'removed' });
    i++;
  }
  while (j < n) {
    tokens.push({ text: b[j], kind: 'added' });
    j++;
  }

  return tokens;
}

export function splitIntoSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const matches = trimmed.match(/[^.!?]+[.!?]*/g);
  if (!matches) return [trimmed];
  return matches.map((s) => s.trim()).filter((s) => s.length > 0);
}

export function isMostlyEnglish(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const hasHangul = /[가-힣]/.test(trimmed);
  const hasLatin = /[a-zA-Z]/.test(trimmed);
  return hasLatin && !hasHangul;
}
