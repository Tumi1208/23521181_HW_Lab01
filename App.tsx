import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ResultCard } from './src/components/ResultCard';
import { analyzeSentiment } from './src/services/sentimentService';
import type { SentimentResult } from './src/models/sentiment';

export default function App() {
  const [sentence, setSentence] = useState('');
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAnalyze = async () => {
    const trimmedSentence = sentence.trim();

    if (!trimmedSentence) {
      setErrorMessage('Please enter a sentence before analyzing.');
      setResult(null);
      return;
    }

    if (isLoading) {
      return;
    }

    Keyboard.dismiss();
    setIsLoading(true);
    setErrorMessage('');

    try {
      const analysisResult = await analyzeSentiment(trimmedSentence);
      setResult(analysisResult);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong while analyzing the sentence.';

      setResult(null);
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    if (isLoading) {
      return;
    }

    setSentence('');
    setResult(null);
    setErrorMessage('');
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.backgroundGlowTop} />
      <View style={styles.backgroundGlowBottom} />

      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        style={styles.keyboardContainer}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heroCard}>
            <Text style={styles.badge}>Gemini REST Demo</Text>
            <Text style={styles.title}>Sentiment Analysis</Text>
            <Text style={styles.subtitle}>
              Type one sentence and classify it as positive, neutral, or
              negative with a short reason.
            </Text>
          </View>

          <View style={styles.panel}>
            <Text style={styles.sectionTitle}>Sentence</Text>
            <Text style={styles.sectionHint}>
              Keep it short and natural for the clearest result.
            </Text>

            <TextInput
              autoCapitalize="sentences"
              editable={!isLoading}
              multiline
              onChangeText={setSentence}
              placeholder="Example: I love how simple and fast this app feels."
              placeholderTextColor="#8f9bad"
              style={styles.input}
              textAlignVertical="top"
              value={sentence}
            />

            <View style={styles.buttonRow}>
              <Pressable
                accessibilityRole="button"
                disabled={isLoading}
                onPress={handleAnalyze}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && !isLoading ? styles.buttonPressed : null,
                  isLoading ? styles.buttonDisabled : null,
                ]}
              >
                {isLoading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color="#ffffff" size="small" />
                    <Text style={styles.primaryButtonText}>Analyzing...</Text>
                  </View>
                ) : (
                  <Text style={styles.primaryButtonText}>Analyze</Text>
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={isLoading}
                onPress={handleClear}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && !isLoading ? styles.secondaryButtonPressed : null,
                  isLoading ? styles.secondaryButtonDisabled : null,
                ]}
              >
                <Text style={styles.secondaryButtonText}>Clear</Text>
              </Pressable>
            </View>

            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.panel}>
            <Text style={styles.sectionTitle}>Result</Text>
            <Text style={styles.sectionHint}>
              The result area changes color based on the sentiment label.
            </Text>
            <ResultCard isLoading={isLoading} result={result} />
          </View>

          <View style={styles.noteCard}>
            <Text style={styles.noteTitle}>Homework note</Text>
            <Text style={styles.noteText}>
              This demo reads the Gemini API key from an Expo environment
              variable. That is acceptable for class demos, but client-side keys
              are not secure for production apps.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#eef4f7',
  },
  keyboardContainer: {
    flex: 1,
  },
  backgroundGlowTop: {
    position: 'absolute',
    top: -80,
    left: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#d8f4d4',
  },
  backgroundGlowBottom: {
    position: 'absolute',
    right: -50,
    bottom: 40,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#fde6c6',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 72,
    paddingBottom: 32,
    gap: 18,
  },
  heroCard: {
    borderRadius: 28,
    backgroundColor: '#12324a',
    paddingHorizontal: 22,
    paddingVertical: 24,
    shadowColor: '#0f2334',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#d8f4d4',
    color: '#1f5130',
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 16,
    color: '#ffffff',
    fontSize: 31,
    lineHeight: 37,
    fontWeight: '800',
    fontFamily: Platform.select({
      ios: 'AvenirNext-Bold',
      android: 'sans-serif-medium',
      default: 'System',
    }),
  },
  subtitle: {
    marginTop: 12,
    color: '#d2dee8',
    fontSize: 15,
    lineHeight: 22,
  },
  panel: {
    borderRadius: 24,
    backgroundColor: '#ffffff',
    padding: 20,
    shadowColor: '#27445c',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  sectionTitle: {
    color: '#102334',
    fontSize: 20,
    fontWeight: '800',
    fontFamily: Platform.select({
      ios: 'AvenirNext-DemiBold',
      android: 'sans-serif-medium',
      default: 'System',
    }),
  },
  sectionHint: {
    marginTop: 6,
    color: '#607285',
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    minHeight: 150,
    marginTop: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#d5dee8',
    backgroundColor: '#f8fbfd',
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: '#102334',
    fontSize: 16,
    lineHeight: 24,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  primaryButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: '#12324a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minWidth: 110,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d5dee8',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: '#12324a',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  secondaryButtonPressed: {
    backgroundColor: '#f4f8fb',
  },
  buttonDisabled: {
    opacity: 0.75,
  },
  secondaryButtonDisabled: {
    opacity: 0.55,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorBanner: {
    marginTop: 16,
    borderRadius: 16,
    backgroundColor: '#fff0ef',
    borderWidth: 1,
    borderColor: '#f4c8c4',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: {
    color: '#b13a32',
    fontSize: 14,
    lineHeight: 20,
  },
  noteCard: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    padding: 18,
    borderWidth: 1,
    borderColor: '#dde6ed',
  },
  noteTitle: {
    color: '#102334',
    fontSize: 15,
    fontWeight: '800',
  },
  noteText: {
    marginTop: 8,
    color: '#5e7083',
    fontSize: 13,
    lineHeight: 19,
  },
});
