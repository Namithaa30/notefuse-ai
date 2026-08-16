import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import StreakWidget from '../components/StreakWidget';
import { BookOpen, Plus, Zap } from 'lucide-react';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [streak, setStreak] = useState(0);
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    api.get('/api/study/sessions').then((r) => setSessions(r.data.data));
    api.get('/api/activity/history').then((r) => {
      setStreak(r.data.streak);
      setActivities(r.data.activities);
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              NoteFuse AI
            </h1>
            <p className="text-slate-400 text-sm mt-1">Welcome back, {user?.name}</p>
          </div>
          <div className="flex gap-3">
            <Link to="/upload"
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-semibold rounded-xl transition text-sm">
              <Plus className="w-4 h-4" /> New Session
            </Link>
            <button onClick={() => { logout(); navigate('/login'); }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm transition">
              Logout
            </button>
          </div>
        </div>

        {/* Streak Widget */}
        <StreakWidget streak={streak} activities={activities} />

        {/* Sessions */}
        <section>
          <h2 className="text-xl font-bold text-slate-200 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" /> Study Sessions
          </h2>
          {sessions.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              No sessions yet.{' '}
              <Link to="/upload" className="text-cyan-400 hover:underline">Create your first one →</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sessions.map((s) => (
                <div key={s._id}
                  className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-5 space-y-3 transition cursor-pointer"
                  onClick={() => navigate(`/session/${s._id}`)}>
                  <h3 className="font-bold text-slate-100 truncate">{s.title}</h3>
                  <div className="flex gap-4 text-xs text-slate-500">
                    <span>{s.flashcards?.length || 0} flashcards</span>
                    <span>{s.quizQuestions?.length || 0} quiz questions</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">{new Date(s.createdAt).toLocaleDateString()}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/session/${s._id}?tab=quiz&practice=1`); }}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 rounded-lg transition">
                      <Zap className="w-3 h-3" /> Daily Practice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
