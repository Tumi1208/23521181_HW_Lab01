import { env } from '../config/env';
import {
  DEFAULT_SENTIMENT_REASONS,
  type SentimentLabel,
  type SentimentResult,
} from '../models/sentiment';

const MODEL_NAME = 'gemini-2.5-flash';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`;

const SENTIMENT_SCHEMA = {
  type: 'object',
  properties: {
    sentiment: {
      type: 'string',
      enum: ['positive', 'neutral', 'negative'],
      description: 'The overall sentiment label for the sentence.',
    },
    shortReason: {
      type: 'string',
      description: 'A very short explanation of the sentiment in plain language.',
    },
  },
  required: ['sentiment', 'shortReason'],
} as const;

type GeminiTextPart = {
  text?: string;
};

type GeminiCandidate = {
  content?: {
    parts?: GeminiTextPart[];
  };
};

type GeminiResponse = {
  candidates?: GeminiCandidate[];
  promptFeedback?: {
    blockReason?: string;
  };
  error?: {
    message?: string;
  };
};

export async function analyzeSentiment(
  sentence: string,
): Promise<SentimentResult> {
  if (!sentence.trim()) {
    throw new Error('Please enter a sentence before analyzing.');
  }

  if (!env.geminiApiKey) {
    throw new Error(
      'Missing Gemini API key. Create / update the .env file at the project root, set EXPO_PUBLIC_GEMINI_API_KEY to your real key, then restart Expo.',
    );
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.geminiApiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: buildPrompt(sentence),
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        topK: 1,
        topP: 0.1,
        maxOutputTokens: 120,
        responseMimeType: 'application/json',
        responseJsonSchema: SENTIMENT_SCHEMA,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await buildApiErrorMessage(response));
  }

  const payload = (await response.json()) as GeminiResponse | SentimentResult;
  const directResult = normalizeSentimentResult(payload);

  if (directResult) {
    return directResult;
  }

  const rawText = extractResponseText(payload as GeminiResponse);
  const parsedResult = parseModelText(rawText);

  if (!parsedResult) {
    throw new Error(
      'The model response was invalid. Please try a different sentence.',
    );
  }

  return parsedResult;
}

function buildPrompt(sentence: string) {
  return [
    'You are a sentiment classifier.',
    'Analyze the user sentence only.',
    'Return strict JSON only.',
    'Do not add markdown, code fences, labels, or extra text.',
    'Use exactly this shape:',
    '{"sentiment":"positive","shortReason":"Very short explanation."}',
    'Rules:',
    '- sentiment must be exactly one of: "positive", "neutral", "negative".',
    '- shortReason must be short and easy to understand.',
    '- Do not include an emoji field.',
    `Sentence: """${sentence}"""`,
  ].join('\n');
}

async function buildApiErrorMessage(response: Response) {
  const fallbackMessage = `Gemini API request failed with status ${response.status}.`;
  const responseText = await response.text();

  if (!responseText) {
    return fallbackMessage;
  }

  try {
    const payload = JSON.parse(responseText) as GeminiResponse;
    const apiMessage = payload.error?.message?.trim();

    return apiMessage || fallbackMessage;
  } catch {
    return fallbackMessage;
  }
}

function extractResponseText(payload: GeminiResponse) {
  const responseText =
    payload.candidates
      ?.flatMap((candidate) => candidate.content?.parts ?? [])
      .map((part) => part.text ?? '')
      .join('\n')
      .trim() ?? '';

  if (responseText) {
    return responseText;
  }

  if (payload.promptFeedback?.blockReason) {
    throw new Error(
      `Gemini blocked the request: ${payload.promptFeedback.blockReason}.`,
    );
  }

  throw new Error('Gemini returned an empty response. Please try again.');
}

function parseModelText(rawText: string): SentimentResult | null {
  const cleanedText = stripCodeFences(rawText);
  const directJson = tryParseJsonLikeText(cleanedText);

  if (directJson) {
    return directJson;
  }

  const jsonObject = extractFirstJsonObject(cleanedText);

  if (jsonObject) {
    const extractedJson = tryParseJsonLikeText(jsonObject);

    if (extractedJson) {
      return extractedJson;
    }
  }

  return parseFallbackText(cleanedText);
}

function tryParseJsonLikeText(rawText: string) {
  const candidates = buildJsonCandidates(rawText);

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      const normalizedResult = normalizeSentimentResult(parsed);

      if (normalizedResult) {
        return normalizedResult;
      }
    } catch {
      continue;
    }
  }

  return null;
}

function parseFallbackText(rawText: string): SentimentResult | null {
  const sentiment =
    normalizeSentimentLabel(extractFieldValue(rawText, 'sentiment')) ||
    findSentimentLabelInText(rawText);

  if (!sentiment) {
    return null;
  }

  const shortReason =
    extractFieldValue(rawText, 'shortReason') ||
    extractFieldValue(rawText, 'short_reason') ||
    extractFieldValue(rawText, 'short reason') ||
    extractFieldValue(rawText, 'reason') ||
    extractFieldValue(rawText, 'explanation') ||
    DEFAULT_SENTIMENT_REASONS[sentiment];

  return normalizeSentimentResult({
    sentiment,
    shortReason,
  });
}

function extractFieldValue(rawText: string, fieldName: string) {
  const quotedFieldPattern = new RegExp(
    `${escapeRegExp(fieldName)}\\s*[:=-]\\s*["']([^"']+)["']`,
    'i',
  );
  const plainFieldPattern = new RegExp(
    `${escapeRegExp(fieldName)}\\s*[:=-]\\s*([^\\n,}]+)`,
    'i',
  );

  const quotedMatch = rawText.match(quotedFieldPattern);

  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim();
  }

  const plainMatch = rawText.match(plainFieldPattern);

  if (plainMatch?.[1]) {
    return plainMatch[1].trim();
  }

  return '';
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripCodeFences(value: string) {
  return value
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
}

function normalizeSentimentResult(value: unknown): SentimentResult | null {
  if (!isObject(value)) {
    return null;
  }

  const sentiment = normalizeSentimentLabel(getObjectValue(value, ['sentiment']));

  if (!sentiment) {
    return null;
  }

  const shortReason = sanitizeShortReason(
    getObjectValue(value, ['shortReason', 'short_reason', 'reason', 'explanation']),
    sentiment,
  );

  return {
    sentiment,
    shortReason,
  };
}

function normalizeSentimentLabel(value: unknown): SentimentLabel | null {
  if (typeof value !== 'string') {
    return null;
  }

  return findSentimentLabelInText(value);
}

function sanitizeShortReason(value: unknown, sentiment: SentimentLabel) {
  if (typeof value !== 'string') {
    return DEFAULT_SENTIMENT_REASONS[sentiment];
  }

  const normalized = value.trim().replace(/\s+/g, ' ');

  if (!normalized) {
    return DEFAULT_SENTIMENT_REASONS[sentiment];
  }

  return normalized.slice(0, 120);
}

function buildJsonCandidates(rawText: string) {
  const cleanedText = rawText.trim();
  const repairedText = repairJsonLikeText(cleanedText);
  const uniqueCandidates = new Set<string>();

  if (cleanedText) {
    uniqueCandidates.add(cleanedText);
  }

  if (repairedText) {
    uniqueCandidates.add(repairedText);
  }

  return [...uniqueCandidates];
}

function repairJsonLikeText(value: string) {
  return value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*:)/g, '$1"$2"$3')
    .replace(/:\s*(positive|neutral|negative)\b/gi, ': "$1"')
    .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, content: string) => {
      const escapedContent = content.replace(/"/g, '\\"');

      return `"${escapedContent}"`;
    })
    .replace(/,\s*([}\]])/g, '$1')
    .trim();
}

function extractFirstJsonObject(value: string) {
  const startIndex = value.indexOf('{');

  if (startIndex === -1) {
    return '';
  }

  let depth = 0;
  let inString = false;
  let stringQuote = '';
  let isEscaped = false;

  for (let index = startIndex; index < value.length; index += 1) {
    const character = value[index];

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
        continue;
      }

      if (character === '\\') {
        isEscaped = true;
        continue;
      }

      if (character === stringQuote) {
        inString = false;
        stringQuote = '';
      }

      continue;
    }

    if (character === '"' || character === "'") {
      inString = true;
      stringQuote = character;
      continue;
    }

    if (character === '{') {
      depth += 1;
    }

    if (character === '}') {
      depth -= 1;

      if (depth === 0) {
        return value.slice(startIndex, index + 1);
      }
    }
  }

  return '';
}

function findSentimentLabelInText(value: string): SentimentLabel | null {
  const normalizedText = normalizePlainText(value);

  if (!normalizedText) {
    return null;
  }

  const sentimentMatchers: Array<{
    label: SentimentLabel;
    keywords: string[];
  }> = [
    { label: 'positive', keywords: ['positive', 'happy', 'good'] },
    { label: 'neutral', keywords: ['neutral', 'okay', 'balanced', 'mixed'] },
    { label: 'negative', keywords: ['negative', 'sad', 'bad'] },
  ];

  for (const matcher of sentimentMatchers) {
    for (const keyword of matcher.keywords) {
      const keywordPattern = new RegExp(`\\b${escapeRegExp(keyword)}\\b`, 'i');

      if (keywordPattern.test(normalizedText)) {
        return matcher.label;
      }
    }
  }

  return null;
}

function normalizePlainText(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ');
}

function getObjectValue(
  value: Record<string, unknown>,
  keys: string[],
): unknown {
  const normalizedEntries = Object.entries(value).map(([entryKey, entryValue]) => [
    normalizeKey(entryKey),
    entryValue,
  ]);

  for (const key of keys) {
    const normalizedKey = normalizeKey(key);
    const matchedEntry = normalizedEntries.find(
      ([entryKey]) => entryKey === normalizedKey,
    );

    if (matchedEntry) {
      return matchedEntry[1];
    }
  }

  return undefined;
}

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
