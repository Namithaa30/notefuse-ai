import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import { GoogleGenerativeAI } from '@google/generative-ai';
import User from './models/User.js';
import NoteSession from './models/NoteSession.js';
import UserActivity from './models/UserActivity.js';
import { protect } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const upload = multer({ storage: multer.memoryStorage() });
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log(' MongoDB Connected'))
  .catch((err) => console.error(' MongoDB Error:', err));

// helpers
const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const todayStr = () => new Date().toISOString().slice(0, 10);

const computeStreak = async (userId) => {
  const activities = await UserActivity.find({ userId }).sort({ date: -1 }).lean();
  if (!activities.length) return 0;
  const dates = new Set(activities.map((a) => a.date));
  let streak = 0;
  const cursor = new Date();
  while (true) {
    const d = cursor.toISOString().slice(0, 10);
    if (!dates.has(d)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

// ── AUTH ──────────────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, error: 'All fields required' });
    if (await User.findOne({ email }))
      return res.status(400).json({ success: false, error: 'Email already in use' });
    const user = await User.create({ name, email, password });
    res.status(201).json({
      success: true,
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    res.json({
      success: true,
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/auth/me', protect, async (req, res) => {
  const streak = await computeStreak(req.user._id);
  res.json({
    success: true,
    user: { id: req.user._id, name: req.user.name, email: req.user.email, streak },
  });
});

// ── ACTIVITY ──────────────────────────────────────────────────────────────────
app.post('/api/activity/log', protect, async (req, res) => {
  try {
    const { quizCompleted, flashcardsReviewed } = req.body;
    const today = todayStr();
    const update = {};
    if (quizCompleted) update.quizCompleted = true;
    if (flashcardsReviewed) update.flashcardsReviewed = true;
    await UserActivity.findOneAndUpdate(
      { userId: req.user._id, date: today },
      { $set: update },
      { upsert: true, new: true }
    );
    const streak = await computeStreak(req.user._id);
    res.json({ success: true, streak });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/activity/history', protect, async (req, res) => {
  try {
    const activities = await UserActivity.find({ userId: req.user._id })
      .sort({ date: -1 }).limit(60).lean();
    const streak = await computeStreak(req.user._id);
    res.json({ success: true, streak, activities });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── STUDY PROMPT ──────────────────────────────────────────────────────────────
const STUDY_PROMPT = (topicName, notesText) =>
  `You are an expert academic tutor. Topic: "${topicName}".
Synthesise ALL source notes. Return ONLY valid JSON (no markdown fences) with this schema:
{"masterNote":"<Markdown study guide, 200+ words>",
"hardConflicts":[{"topic":"","description":"","sourceA":"","sourceB":""}],
"uniqueContributions":[{"source":"Note N","contribution":"fact/formula"}],
"flashcards":[{"front":"term","back":"definition"}],
"quizQuestions":[{"question":"","options":["A","B","C","D"],"answer":"correct option text"}]}
Generate at least 8 flashcards and 5 quiz questions.
Source Notes:\n${notesText}`;

// ── STUDY: GENERATE ───────────────────────────────────────────────────────────
app.post('/api/study/generate', protect, upload.array('files', 10), async (req, res) => {
  try {
    const { topicName, notes } = req.body;
    const topic = topicName || 'Study Session';
    const textNotes = notes ? (Array.isArray(notes) ? notes : [notes]).filter(Boolean) : [];
    const fileParts = (req.files || []).map((f) => ({
      inlineData: { mimeType: f.mimetype, data: f.buffer.toString('base64') },
    }));
    const notesText = textNotes.map((n, i) => `--- Note ${i + 1} ---\n${n}`).join('\n\n');
    const parts = [
      { text: STUDY_PROMPT(topic, notesText || '(see attached files)') },
      ...fileParts,
    ];
    const model = ai.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      generationConfig: { responseMimeType: 'application/json' }
    });
    const result = await model.generateContent({ contents: [{ parts }] });
    const response = await result.response;
    let raw = response.text().trim()
      .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(raw);
    const session = await NoteSession.create({
      userId: req.user._id,
      title: topic,
      masterNote: parsed.masterNote || 'Summary not available.',
      hardConflicts: Array.isArray(parsed.hardConflicts) ? parsed.hardConflicts : [],
      uniqueContributions: Array.isArray(parsed.uniqueContributions) ? parsed.uniqueContributions : [],
      flashcards: (Array.isArray(parsed.flashcards) ? parsed.flashcards : [])
        .map((c) => ({ front: c.front || c.question || 'Concept', back: c.back || c.answer || 'Definition' })),
      quizQuestions: (Array.isArray(parsed.quizQuestions) ? parsed.quizQuestions : [])
        .map((q) => ({
          question: q.question || 'Question',
          options: Array.isArray(q.options) ? q.options : ['A', 'B', 'C', 'D'],
          answer: q.answer || q.correctAnswer || q.options?.[0] || 'A',
        })),
    });
    res.status(201).json({ success: true, data: session });
  } catch (err) {
    console.error('Generate Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── STUDY: SESSIONS ───────────────────────────────────────────────────────────
app.get('/api/study/sessions', protect, async (req, res) => {
  try {
    const sessions = await NoteSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 }).select('title createdAt flashcards quizQuestions');
    res.json({ success: true, count: sessions.length, data: sessions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/study/sessions/:id', protect, async (req, res) => {
  try {
    const session = await NoteSession.findOne({ _id: req.params.id, userId: req.user._id });
    if (!session) return res.status(404).json({ success: false, error: 'Session not found' });
    res.json({ success: true, data: session });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/study/sessions/:id/practice', protect, async (req, res) => {
  try {
    const session = await NoteSession.findOne({ _id: req.params.id, userId: req.user._id });
    if (!session) return res.status(404).json({ success: false, error: 'Session not found' });
    const prompt = `Generate 5 NEW multiple-choice questions from these study notes.
Return ONLY valid JSON: {"quizQuestions":[{"question":"","options":["","","",""],"answer":""}]}
Notes: ${session.masterNote}`;
    const model = ai.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      generationConfig: { responseMimeType: 'application/json' }
    });
    const result = await model.generateContent({ contents: [{ parts: [{ text: prompt }] }] });
    const response = await result.response;
    let raw = response.text().trim()
      .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(raw);
    res.json({ success: true, data: { title: session.title, quizQuestions: parsed.quizQuestions || [] } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => console.log(` Server running on http://localhost:${PORT}`));
