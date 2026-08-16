import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import { CheckCircle, XCircle } from 'lucide-react';

export default function QuizRunner({ questions = [], sessionId, isPractice }) {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);

  if (!questions.length)
    return <p className="text-slate-400 text-center py-10">No quiz questions available.</p>;

  const q = questions[current];
  const isCorrect = selected === q.answer;
  const score = answers.filter((a) => a.correct).length;

  const pick = (opt) => { if (selected) return; setSelected(opt); };

  const next = async () => {
    const updated = [...answers, { correct: selected === q.answer }];
    setAnswers(updated);
    if (current + 1 >= questions.length) {
      setFinished(true);
      await api.post('/api/activity/log', { quizCompleted: true }).catch(() => {});
    } else {
      setCurrent((c) => c + 1);
      setSelected(null);
    }
  };

  const restart = () => { setCurrent(0); setSelected(null); setAnswers([]); setFinished(false); };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 text-center space-y-4">
        <div className="text-6xl">{pct >= 80 ? '🏆' : pct >= 50 ? '📚' : '💪'}</div>
        <h2 className="text-2xl font-extrabold text-slate-100">Quiz Complete!</h2>
        <p className="text-slate-400">You scored <span className="text-cyan-400 font-bold">{score}/{questions.length}</span> ({pct}%)</p>
        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 transition-all duration-700" style={{ width: `${pct}%` }} />
        </div>
        <button onClick={restart}
          className="mt-2 px-6 py-3 bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-bold rounded-xl transition">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>Question {current + 1} of {questions.length}</span>
        <span>{answers.filter((a) => a.correct).length} correct so far</span>
      </div>
      <div className="w-full bg-slate-800 rounded-full h-1.5">
        <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 transition-all duration-300"
          style={{ width: `${((current) / questions.length) * 100}%` }} />
      </div>
      <p className="text-lg font-bold text-slate-100">{q.question}</p>
      <div className="space-y-3">
        {q.options.map((opt) => {
          let cls = 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-cyan-500/60 hover:bg-slate-900/60';
          if (selected) {
            if (opt === q.answer) cls = 'border-emerald-500 bg-emerald-900/30 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)]';
            else if (opt === selected) cls = 'border-red-500 bg-red-900/30 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.2)]';
            else cls = 'border-slate-800 bg-slate-950/20 text-slate-500';
          }
          return (
            <button key={opt} onClick={() => pick(opt)}
              className={`w-full text-left px-5 py-4 rounded-xl border transition font-medium ${cls}`}>
              {opt}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className={`flex items-center gap-2 text-sm font-semibold ${isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
          {isCorrect ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          {isCorrect ? 'Correct!' : `Correct answer: ${q.answer}`}
        </div>
      )}
      {selected && (
        <button onClick={next}
          className="w-full py-3 bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-bold rounded-xl transition">
          {current + 1 >= questions.length ? 'See Results' : 'Next Question →'}
        </button>
      )}
    </div>
  );
}
