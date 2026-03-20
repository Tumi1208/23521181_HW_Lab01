// Homework/demo only: EXPO_PUBLIC_ values are bundled into the client app.
// Do not store production secrets in client-side React Native code.
// Local development expects a real `.env` file in the project root.
// `.env.example` is only a template and is not loaded by Expo.
const rawGeminiApiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() ?? '';

export const env = {
  geminiApiKey:
    rawGeminiApiKey &&
    rawGeminiApiKey !== 'YOUR_REAL_GEMINI_API_KEY' &&
    rawGeminiApiKey !== 'your_gemini_api_key_here' &&
    rawGeminiApiKey !== 'your_real_key_here'
      ? rawGeminiApiKey
      : '',
};
