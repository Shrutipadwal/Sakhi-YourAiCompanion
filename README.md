# Sakhi

Sakhi is an AI companion for supportive, personalized conversations. It can remember useful details shared in chat and use them as context in future replies.

**Live demo:** https://sakhi-youraicompanion.netlify.app/

## Features

- **Google sign-in:** Firebase Authentication protects the chat from signed-out visitors.
- **AI conversations:** Chat with Sakhi for emotional support, study motivation, career guidance, wellness check-ins, or general conversation.
- **Voice input:** Speak a message using browser speech recognition in English (India) where supported.
- **Spoken replies:** Sakhi prefers Google Hindi, then Microsoft Heera, then other recognized female browser voices. If no recognized female voice is available, Sakhi stays silent rather than using an unknown default voice.
- **Conversation history:** Create chats, switch between saved conversations, and delete conversations.
- **Resume recent chat:** When returning, continue the most recently updated conversation or start a new chat from a dismissible prompt.
- **Chat titles:** Sakhi creates a title locally from the first message in a new chat; users can rename chats from the sidebar.
- **Daily check-ins:** Share a quick mood check-in once per local day to start a supportive conversation.
- **Reply actions:** Copy Sakhi's replies, play or stop spoken playback, retry the latest reply, and mark replies helpful, too generic, or repetitive.
- **Personalized memory:** Sakhi can extract longer-term details, such as goals, interests, study habits, preferences, and important people. It stores these in the user's Firestore profile and uses them as relevant context in later chats.

Memory extraction is only requested for messages that appear to share lasting personal details; greetings and temporary check-ins do not trigger the extra Gemini call. Chat titles are generated locally. Run `npm test` for conversation-style prompt checks and memory/title behavior tests. The style test cases define a small manual review set; actual model replies can vary and are not generated during tests.

Voice input and spoken replies use browser speech APIs and depend on browser support and voices installed or available on each device. Voice names differ between desktop and mobile, and browsers do not reliably expose voice gender; Sakhi prioritizes Google Hindi and Heera, then checks several common female voice names. It does not use an unidentified device-default voice. If a browser provides no recognized female voice, spoken replies will be unavailable there; users can still read or type messages.

- **Memory controls:** View, edit, or delete details Sakhi has automatically saved in My Journey. Sakhi continues to identify and add useful long-term memories from conversation.
- **My Journey:** Manage your personal growth profile at `/journey` from the chat history sidebar. This page is available to signed-in users.

## Tech Stack

- React 19 and Vite 7
- React Router for page routing
- Firebase Authentication and Cloud Firestore
- Netlify Functions and the Gemini API for AI responses and memory extraction
- Browser Web Speech API for English (India) voice input
- Browser Web Speech API for spoken replies

## Run Locally

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- A Firebase project with Google sign-in enabled and Cloud Firestore set up
- A Gemini API key from Google AI Studio

### Setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone <repository-url>
   cd sakhi
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root and add your configuration:

   ```env
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   FIREBASE_WEB_API_KEY=copy_the_value_of_VITE_FIREBASE_API_KEY
   GEMINI_API_KEY=your_google_ai_studio_api_key
   GEMINI_MODEL=gemini-3.8-flash
   ```

   `FIREBASE_WEB_API_KEY` is used by the server function to verify Firebase sign-in tokens; copy its value from `VITE_FIREBASE_API_KEY`. `GEMINI_API_KEY` is a private server-side key. Do not prefix it with `VITE_`.

   Run `npm run dev` to start the Vite app with local Netlify Function support. The Gemini key is read by the server function and is not included in the browser build.

   For Netlify, add `GEMINI_API_KEY` and `FIREBASE_WEB_API_KEY` as environment variables available to **Functions**, then redeploy. `GEMINI_MODEL` is optional; the default is `gemini-3.8-flash`. Gemini quotas and pricing depend on your Google AI Studio account. `VITE_FIREBASE_MEASUREMENT_ID` is optional and is not used by the current app functionality.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite, usually `http://localhost:5173`.

### Other Commands

```bash
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build locally
```

## How It Works

1. Sign in with Google.
2. Start a conversation by typing or using voice input.
3. Sakhi sends the message, recent conversation history, and saved memory context to a Netlify Function, which calls Gemini.
4. The reply and conversation messages, including optional feedback, are saved to the signed-in user's Firestore data. Sakhi replies in English by default and uses English (India) for voice input.
5. Sakhi asks the AI to extract useful long-term details only when a message appears to contain them; users can manage saved memories on `/journey`.

Memory extraction is best-effort: it depends on the AI response and may not identify every detail. It is designed for stable personal context, not temporary moods.

## Project Structure

```text
src/
  components/   Authentication and route protection
  contexts/     Shared authentication state
  pages/        Landing, chat, and personal growth screens
  services/     Chat, conversation, message, prompt, and memory logic
  api.js        Client request handling for the Gemini Netlify Function
  firebase.js   Firebase Authentication and Firestore setup
  App.jsx       Application routes
netlify/
  functions/    Server-side Gemini API integration
```

## Configuration and Security

- Configure Firebase Authentication to allow Google sign-in, and configure Firestore security rules so each user can access only their own data.
- Do not commit `.env` or real credentials.
- Variables prefixed with `VITE_` are included in the browser app and are visible to users. Keep `GEMINI_API_KEY` in server-side Netlify environment variables; never expose it with a `VITE_` prefix.
- The app's data protection depends on your Firebase security rules and project configuration; the client code alone does not guarantee that stored data is private.

## Current Routes

- `/` and `/login`: landing page and Google sign-in
- `/chat`: signed-in chat experience
- `/journey`: signed-in personal growth profile and memory controls
- `/signup`: redirects to `/login`

Unknown routes redirect to the landing page.
