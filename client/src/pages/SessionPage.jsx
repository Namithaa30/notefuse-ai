import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import ReactMarkdown from 'react-markdown';
import FlashcardDeck from '../components/FlashcardDeck';
import QuizRunner from '../components/QuizRunner';
import { BookOpen, Layers, HelpCircle, ArrowLeft, Zap } from 'lucide-react';

const TABS = [
  { id: 'summary', label: 'Master Note', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'quiz', label: 'Quiz', icon: HelpCircle },
];

export default function SessionPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState(params.get('tab') || 'summary');
  const [practiceQuiz, setPracticeQuiz] = useState(null);
  const [loadingPractice, setLoadingPractice] = useState(false);

  useEffect(() => {
    api.get(`/api/study/sessions/${id}`).then((r) => {
      setSession(r.data.data);
      if (params.get('practice') === '1') generatePractice(r.data.data._id);
    });
  }, [id]);

  const generatePractice = async (sid) => {
    setLoadingPractice(true);
    try {
      const { data } = await api.post(`/api/study/sessions/${sid}/practice`);
      setPracticeQuiz(data.data.quizQuestions);
      setActiveTab('quiz');
    } finally {
      setLoadingPractice(false);
    }
  };

  if (!session)
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">Loading…</div>;

  const quizData = practiceQuiz || session.quizQuestions;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')}
            className="p-2 text-slate-400 hover:text-slate-200 transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold text-slate-100">{session.title}</h1>
            <p className="text-slate-500 text-sm">{session.flashcards?.length} flashcards · {session.quizQuestions?.length} quiz questions</p>
          </div>
          <button onClick={() => generatePractice(id)} disabled={loadingPractice}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 rounded-xl text-sm transition disabled:opacity-50">
            <Zap className="w-4 h-4" /> {loadingPractice ? 'Generating…' : 'Daily Practice'}
          </button>
        </div>

        <div className="flex border-b border-slate-800 gap-6">
          {TABS.map(({ id: tid, label, icon: Icon }) => (
            <button key={tid} onClick={() => setActiveTab(tid)}
              className={`flex items-center gap-2 pb-3 font-medium transition border-b-2 text-sm ${
                activeTab === tid ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>

        {activeTab === 'summary' && (
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 md:p-8 space-y-6">
            <article className="prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed">
              <ReactMarkdown>{session.masterNote}</ReactMarkdown>
            </article>
            {session.hardConflicts?.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-bold text-amber-400">⚠ Conflicts Detected</h3>
                {session.hardConflicts.map((c, i) => (
                  <div key={i} className="bg-amber-900/20 border border-amber-500/30 rounded-xl p-4 text-sm text-slate-300 space-y-1">
                    <p className="font-semibold text-amber-300">{c.topic}</p>
                    <p>{c.description}</p>
                    <p className="text-slate-400 text-xs">Source A: {c.sourceA} · Source B: {c.sourceB}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'flashcards' && (
          <FlashcardDeck cards={session.flashcards} sessionId={id} />
        )}

        {activeTab === 'quiz' && (
          <QuizRunner questions={quizData} sessionId={id} isPractice={!!practiceQuiz} />
        )}
      </div>
    </div>
  );
}
