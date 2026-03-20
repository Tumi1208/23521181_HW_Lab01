# Sentiment Analysis

A simple Expo + React Native + TypeScript homework app that sends a sentence to the Google Gemini API and classifies it as `positive`, `neutral`, or `negative`.

## What the app does

- Lets the user type a sentence.
- Sends it directly to Gemini with a REST request.
- Asks for structured JSON with `sentiment`, `shortReason`, and `emoji`.
- Shows the result in a color-coded result card.
- Handles empty input, API failures, and invalid model output.

## Install

```bash
npm install
```

## Gemini API key setup

Create your Gemini API key in Google AI Studio:

- https://ai.google.dev/aistudio

Then create a local `.env` file in the project root:

```bash
cp .env.example .env
```

Open `.env` and replace the example value with your real key:

```env
EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
```

Expo reads `EXPO_PUBLIC_*` values from the root `.env` file and exposes them to the client app at build/runtime through `process.env.EXPO_PUBLIC_GEMINI_API_KEY`.

Important: `.env.example` is only a template. Expo does not load `.env.example`. For local development, create the real file at the project root: `/Users/tom/23521181_HW_Lab01/.env`

Note: `EXPO_PUBLIC_*` variables are exposed to the client app. That is acceptable for homework/demo use, but not secure for production.

## Run on Android emulator

1. Start an Android emulator from Android Studio.
2. Start the Expo app on Android:

```bash
npm run android
```

If you change the API key and the app does not pick it up immediately, restart Expo with:

```bash
npx expo start --clear
```

## Project structure

```text
.
├── App.tsx
├── src
│   ├── components
│   │   └── ResultCard.tsx
│   ├── config
│   │   └── env.ts
│   ├── models
│   │   └── sentiment.ts
│   └── services
│       └── sentimentService.ts
├── .env.example
└── README.md
```

## Helpful commands

```bash
npm run typecheck
npm run android
```
