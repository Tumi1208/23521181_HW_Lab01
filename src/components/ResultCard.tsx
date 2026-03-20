import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import {
  SENTIMENT_EMOJIS,
  SENTIMENT_LABELS,
  type SentimentResult,
} from '../models/sentiment';

type ResultCardProps = {
  isLoading: boolean;
  result: SentimentResult | null;
};

const CARD_STYLES = {
  positive: {
    backgroundColor: '#ecf9ef',
    borderColor: '#9fd8ac',
    accentColor: '#20643a',
  },
  neutral: {
    backgroundColor: '#fff7df',
    borderColor: '#e4c56b',
    accentColor: '#8d6400',
  },
  negative: {
    backgroundColor: '#ffefed',
    borderColor: '#e5aaa2',
    accentColor: '#9b352a',
  },
} as const;

export function ResultCard({ isLoading, result }: ResultCardProps) {
  if (isLoading) {
    return (
      <View style={[styles.card, styles.placeholderCard]}>
        <ActivityIndicator color="#12324a" size="large" />
        <Text style={styles.placeholderTitle}>Analyzing with Gemini...</Text>
        <Text style={styles.placeholderText}>
          Waiting for the classification response.
        </Text>
      </View>
    );
  }

  if (!result) {
    return (
      <View style={[styles.card, styles.placeholderCard]}>
        <Text style={styles.placeholderEmoji}>...</Text>
        <Text style={styles.placeholderTitle}>No result yet</Text>
        <Text style={styles.placeholderText}>
          Enter a sentence and tap Analyze to see the sentiment.
        </Text>
      </View>
    );
  }

  const tone = CARD_STYLES[result.sentiment];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tone.backgroundColor,
          borderColor: tone.borderColor,
        },
      ]}
    >
      <Text style={styles.emoji}>{SENTIMENT_EMOJIS[result.sentiment]}</Text>
      <Text style={[styles.sentimentLabel, { color: tone.accentColor }]}>
        {SENTIMENT_LABELS[result.sentiment]}
      </Text>
      <Text style={styles.reason}>{result.shortReason}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 18,
    minHeight: 220,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderCard: {
    backgroundColor: '#f8fbfd',
    borderColor: '#d5dee8',
  },
  placeholderEmoji: {
    fontSize: 34,
    color: '#7f8c9f',
    letterSpacing: 4,
  },
  placeholderTitle: {
    marginTop: 14,
    color: '#102334',
    fontSize: 22,
    fontWeight: '800',
    fontFamily: Platform.select({
      ios: 'AvenirNext-DemiBold',
      android: 'sans-serif-medium',
      default: 'System',
    }),
  },
  placeholderText: {
    marginTop: 10,
    color: '#607285',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  emoji: {
    fontSize: 54,
  },
  sentimentLabel: {
    marginTop: 14,
    fontSize: 28,
    fontWeight: '800',
    fontFamily: Platform.select({
      ios: 'AvenirNext-Bold',
      android: 'sans-serif-medium',
      default: 'System',
    }),
    textTransform: 'capitalize',
  },
  reason: {
    marginTop: 10,
    color: '#21384d',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
});
