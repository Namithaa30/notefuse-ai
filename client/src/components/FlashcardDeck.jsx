import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';

export default function FlashcardDeck({ cards = [], sessionId }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const prev = () => { setFlipped(false); setTimeout(() => setIndex((i) => Math.max(i - 1, 0)), 150); };
  const next = () => {
    setFlipped(false);
    setTimeout(() => setIndex((i) => Math.min(i + 1, cards.length - 1)), 150);
  };

  const handleDone = async () => {
    await api.post('/api/activity/log', { flashcardsReviewed: true }).catch(() => {});
  };

  if (!cards.length)
    return <p className="text-slate-400 text-center py-10">No flashcards available.</p>;

  const card = cards[index];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>Card {index + 1} of {cards.length}</span>
        <button onClick={() => setFlipped(false)} className="flex items-center gap-1 hover:text-slate-200 transition">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* 3-D card */}
      <div className="perspective-1000 h-56 cursor-pointer" onClick={() => setFlipped((f) => !f)}>
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.55, type: 'spring', stiffness: 80 }}
          className="relative w-full h-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Front */}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/70 backdrop-blur-xl border border-cyan-500/30 rounded-2xl p-8 shadow-[0_0_30px_rgba(6,182,212,0.15)]"
            style={{ backfaceVisibility: 'hidden' }}>
            <p className="text-xl font-bold text-slate-100 text-center">{card.front}</p>
            <p className="mt-4 text-xs text-slate-500">Click to reveal answer</p>
          </div>
          {/* Back */}
          <div className="absolute inset-0 flex items-center justify-center bg-purple-950/50 backdrop-blur-xl border border-purple-500/40 rounded-2xl p-8 shadow-[0_0_30px_rgba(168,85,247,0.2)]"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <p className="text-lg font-medium text-purple-200 text-center">{card.back}</p>
          </div>
        </motion.div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button onClick={prev} disabled={index === 0}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 text-sm transition disabled:opacity-30">
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        {index === cards.length - 1 ? (
          <button onClick={handleDone}
            className="px-6 py-2 bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-bold rounded-xl text-sm transition">
            ✓ Done — Log Streak
          </button>
        ) : (
          <div className="flex gap-1">
            {cards.map((_, i) => (
              <div key={i} className={`w-1.5 h-1.5 rounded-full transition ${i === index ? 'bg-cyan-400' : 'bg-slate-700'}`} />
            ))}
          </div>
        )}
        <button onClick={next} disabled={index === cards.length - 1}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 text-sm transition disabled:opacity-30">
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
