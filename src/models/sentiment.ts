export type SentimentLabel = 'positive' | 'neutral' | 'negative';

export type SentimentResult = {
  sentiment: SentimentLabel;
  shortReason: string;
};

export const SENTIMENT_LABELS: Record<SentimentLabel, string> = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
};

export const DEFAULT_SENTIMENT_REASONS: Record<SentimentLabel, string> = {
  positive: 'The sentence sounds upbeat or supportive.',
  neutral: 'The sentence sounds balanced and factual.',
  negative: 'The sentence sounds critical or unhappy.',
};

export const SENTIMENT_EMOJIS: Record<SentimentLabel, string> = {
  positive: '😄',
  neutral: '😐',
  negative: '😢',
};
