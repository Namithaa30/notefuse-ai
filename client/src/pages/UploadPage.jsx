import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Sparkles, Plus, Trash2, Upload, Loader2 } from 'lucide-react';

export default function UploadPage() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState(['']);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const updateNote = (i, v) => { const a = [...notes]; a[i] = v; setNotes(a); };
  const removeNote = (i) => setNotes(notes.filter((_, idx) => idx !== i));
  const removeFile = (i) => setFiles(files.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const activeNotes = notes.filter((n) => n.trim());
    if (activeNotes.length === 0 && files.length === 0)
      return setError('Add at least one note or file.');
    setLoading(true);
    try {
      const form = new FormData();
      form.append('topicName', topic || 'Study Session');
      activeNotes.forEach((n) => form.append('notes', n));
      files.forEach((f) => form.append('files', f));
      const { data } = await api.post('/api/study/generate', form);
      navigate(`/session/${data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            New Study Session
          </h1>
          <p className="text-slate-400 text-sm mt-1">Add text notes, PDFs, or photos of handwritten notes.</p>
        </div>
        {error && <p className="text-red-400 text-sm bg-red-900/20 border border-red-500/30 rounded-lg px-4 py-3">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-6">
          <input type="text" placeholder="Topic Title (e.g. OS Memory Management)"
            value={topic} onChange={(e) => setTopic(e.target.value)}
            className="w-full bg-slate-900/60 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-cyan-500 transition" />

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-300">Text Notes</label>
            {notes.map((n, i) => (
              <div key={i} className="flex gap-2">
                <textarea rows={3} placeholder={`Source Note #${i + 1}`} value={n}
                  onChange={(e) => updateNote(i, e.target.value)}
                  className="flex-1 bg-slate-900/60 border border-slate-700 rounded-xl p-4 text-slate-200 focus:outline-none focus:border-cyan-500 transition resize-none" />
                {notes.length > 1 && (
                  <button type="button" onClick={() => removeNote(i)}
                    className="self-start mt-1 p-2 text-slate-500 hover:text-red-400 transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => setNotes([...notes, ''])}
              className="flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 transition">
              <Plus className="w-4 h-4" /> Add Note Source
            </button>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-300">Files (PDF / Images)</label>
            <button type="button" onClick={() => fileRef.current.click()}
              className="flex items-center gap-2 px-4 py-3 w-full border border-dashed border-slate-600 hover:border-cyan-500 rounded-xl text-slate-400 hover:text-cyan-400 transition text-sm justify-center">
              <Upload className="w-4 h-4" /> Click to attach files
            </button>
            <input ref={fileRef} type="file" multiple accept="image/*,.pdf" className="hidden"
              onChange={(e) => setFiles([...files, ...Array.from(e.target.files)])} />
            {files.map((f, i) => (
              <div key={i} className="flex items-center justify-between bg-slate-900/40 border border-slate-800 rounded-lg px-4 py-2 text-sm text-slate-300">
                <span className="truncate">{f.name}</span>
                <button type="button" onClick={() => removeFile(i)} className="text-slate-500 hover:text-red-400 ml-2">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 text-lg">
            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Synthesizing with AI…</> : <><Sparkles className="w-5 h-5" /> Fuse Notes</>}
          </button>
        </form>
      </div>
    </div>
  );
}
