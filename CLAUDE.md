# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend (root)
```bash
npm run dev       # Start backend with nodemon (auto-reload)
npm start         # Start backend with node
```

### Frontend (client/)
```bash
cd client
npm run dev       # Start Vite dev server
npm run build     # Production build
npm run lint      # ESLint
npm run preview   # Preview production build
```

Both servers must run concurrently during development. The frontend hard-codes `http://localhost:5000` as the backend URL in `client/src/App.jsx`.

## Environment

Create a `.env` file in the root with:
```
PORT=5000
MONGO_URI=<MongoDB Atlas connection string>
GEMINI_API_KEY=<Google Gemini API key>
```

## Architecture

This is a two-process full-stack app with no shared build tooling between root and `client/`.

**Backend** (`server.js`, root `package.json`) — Express 5, ESM (`"type": "module"`), connects to MongoDB Atlas on startup and initializes a `GoogleGenAI` client. All API routes live directly in `server.js` (no router files).

**Frontend** (`client/`) — React 19 + Vite 8 SPA. Tailwind CSS v4 is wired as a Vite plugin (no `tailwind.config.js` needed). Framer Motion handles 3D card flip animation. The entire UI is a single component: `client/src/App.jsx`.

**Data model** (`models/NoteSession.js`) — Mongoose schema stored in MongoDB. Key fields: `title`, `masterNote`, `conflicts[]`, `flashcards[{question, answer}]`, `quiz[{question, options, correctAnswer, explanation}]`.

**AI flow** — `POST /api/study/generate` accepts `{ notes: string[], topicName?: string }`, builds a prompt, calls Gemini (`gemini-3.6-flash`) requesting a JSON response with `masterSummary`, `flashcards`, and `quizzes`, then persists the result via `NoteSession.create()`.

### Known schema mismatch
The Mongoose schema stores flashcards as `{question, answer}` and the quiz array as `quiz`, but `server.js` creates documents with `{front, back}` flashcard fields and a `quizQuestions` key. The frontend reads `card.front`/`card.back` and `studyGuide.quizQuestions`. This inconsistency means data saved to MongoDB will not round-trip correctly if fetched via `GET /api/study/sessions/:id`.
