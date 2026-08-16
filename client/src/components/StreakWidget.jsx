import { Flame } from 'lucide-react';

export default function StreakWidget({ streak = 0, activities = [] }) {
  const today = new Date();
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (29 - i));
    return d.toISOString().slice(0, 10);
  });
  const active = new Set(activities.map((a) => a.date));

  return (
    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-xl bg-orange-500/20 flex items-center justify-center">
          <Flame className="w-7 h-7 text-orange-400" />
        </div>
        <div>
          <p className="text-3xl font-extrabold text-orange-400">{streak}</p>
          <p className="text-slate-400 text-sm">day streak</p>
        </div>
      </div>
      <div className="flex-1">
        <p className="text-xs text-slate-500 mb-2">Last 30 days</p>
        <div className="flex gap-1 flex-wrap">
          {days.map((d) => (
            <div key={d} title={d}
              className={`w-4 h-4 rounded-sm transition ${active.has(d) ? 'bg-cyan-500' : 'bg-slate-800'}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
