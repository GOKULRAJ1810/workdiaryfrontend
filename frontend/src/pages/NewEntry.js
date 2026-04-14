import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { Save, Loader2, ArrowLeft, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { workLogApi } from '../services/api';

const MOODS = [
  { value: 'productive', label: '🚀 Productive', desc: 'Got a lot done!' },
  { value: 'normal', label: '😐 Normal', desc: 'Steady day' },
  { value: 'blocked', label: '🚧 Blocked', desc: 'Facing obstacles' },
];

const QUICK_TEMPLATES = [
  { label: '🐛 Bug Fix', text: 'Investigated and fixed bug in [component]. Root cause: [cause]. Solution: [solution]. Tested and deployed.' },
  { label: '🚀 Deployment', text: 'Deployed [service/app] to [environment]. Changes included: [list]. Verified post-deployment. No issues.' },
  { label: '🔍 Code Review', text: 'Reviewed PRs for [team/project]. Provided feedback on [count] PRs. Key topics: [topics].' },
  { label: '📋 Meeting', text: 'Attended [meeting name]. Discussed: [topics]. Action items for me: [actions]. Next steps: [next].' },
  { label: '⚙️ Jenkins/CI', text: 'Worked on Jenkins pipeline for [project]. Updated stages: [stages]. Fixed: [issues]. Pipeline now [status].' },
  { label: '🐳 Docker/K8s', text: 'Worked on containerization for [service]. Updated Dockerfile/Helm charts. Deployed to [env]. Status: [status].' },
];

export default function NewEntry() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const navigate = useNavigate();

  const [form, setForm] = useState({
    logDate: format(new Date(), 'yyyy-MM-dd'),
    rawContent: '',
    mood: 'normal',
  });
  const [loading, setLoading] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    if (editId) {
      setLoadingEdit(true);
      workLogApi.getAll().then(res => {
        const log = res.data.find(l => String(l.id) === editId);
        if (log) {
          setForm({
            logDate: log.logDate,
            rawContent: log.rawContent,
            mood: log.mood || 'normal',
          });
          setCharCount(log.rawContent.length);
        }
      }).catch(() => toast.error('Could not load entry')).finally(() => setLoadingEdit(false));
    }
  }, [editId]);

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
    if (field === 'rawContent') setCharCount(value.length);
  }

  function applyTemplate(text) {
    setForm(prev => ({ ...prev, rawContent: prev.rawContent ? prev.rawContent + '\n\n' + text : text }));
    setCharCount(prev => prev + text.length);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.rawContent.trim()) { toast.error('Please enter your work notes'); return; }

    setLoading(true);
    const toastId = toast.loading(editId ? 'Updating entry...' : '✨ AI is summarizing your work...');
    try {
      if (editId) {
        await workLogApi.update(editId, { rawContent: form.rawContent, mood: form.mood });
        toast.success('Entry updated with new AI summary!', { id: toastId });
      } else {
        await workLogApi.create(form);
        toast.success('Entry saved with AI summary + tags!', { id: toastId });
      }
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save entry', { id: toastId });
    } finally {
      setLoading(false);
    }
  }

  if (loadingEdit) return <div className="spinner"><div className="spin" />Loading entry...</div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>
            <ArrowLeft size={14} /> Back
          </button>
        </div>
        <h1>{editId ? '✏️ Edit Entry' : '📝 New Work Entry'}</h1>
        <p>Write your work notes — Agent will auto-summarize and tag them</p>
      </div>

      <div className="grid-2" style={{ gap: 24, alignItems: 'start' }}>
        {/* Main Form */}
        <div>
          <form onSubmit={handleSubmit}>
            <div className="card">
              <div className="form-group">
                <label className="form-label">📅 Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.logDate}
                  onChange={e => handleChange('logDate', e.target.value)}
                  disabled={!!editId}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  📝 Work Notes
                  <span style={{ marginLeft: 8, fontWeight: 400, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>
                    ({charCount} chars)
                  </span>
                </label>
                <textarea
                  className="form-textarea"
                  placeholder="Describe what you did today... e.g.
- Fixed Jenkins pipeline issue causing build failures
- Reviewed 3 PRs for the auth service 
- Attended sprint planning, picked up 2 stories
- Deployed hotfix to production for login bug
- Investigated memory leak in Docker container"
                  value={form.rawContent}
                  onChange={e => handleChange('rawContent', e.target.value)}
                  style={{ minHeight: 200 }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">😊 Mood / Productivity</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {MOODS.map(m => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => handleChange('mood', m.value)}
                      className="btn btn-sm"
                      style={{
                        flex: 1,
                        background: form.mood === m.value ? 'var(--accent)' : 'var(--bg-input)',
                        color: form.mood === m.value ? '#fff' : 'var(--text-soft)',
                        border: `1.5px solid ${form.mood === m.value ? 'var(--accent)' : 'var(--border)'}`,
                        flexDirection: 'column', gap: 2, padding: '10px 6px', height: 'auto'
                      }}
                    >
                      <span style={{ fontSize: 13 }}>{m.label}</span>
                      <span style={{ fontSize: 10, opacity: 0.75, fontWeight: 400 }}>{m.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Info Banner */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px',
                background: 'var(--accent-soft)', borderRadius: 8, marginBottom: 18
              }}>
                <Sparkles size={16} style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'var(--accent-text)' }}>
                  Agent will <strong>auto-summarize</strong> your notes and <strong>extract tags</strong> when you save.
                </span>
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                {loading ? <><Loader2 size={15} style={{ animation: 'spin 0.7s linear infinite' }} /> Processing with AI...</> : <><Save size={15} /> {editId ? 'Update Entry' : 'Save Entry'}</>}
              </button>
            </div>
          </form>
        </div>

        {/* Quick Templates */}
        <div>
          <div className="card">
            <div className="form-label" style={{ marginBottom: 14 }}>⚡ Quick Templates — click to insert</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {QUICK_TEMPLATES.map(t => (
                <button
                  key={t.label}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                  onClick={() => applyTemplate(t.text)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="form-label" style={{ marginBottom: 10 }}>💡 Writing Tips</div>
            <ul style={{ fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.7, paddingLeft: 16 }}>
              <li>Mention tools used (Jenkins, Docker, K8s)</li>
              <li>Note blockers or issues faced</li>
              <li>Include deployment environments</li>
              <li>List meetings & action items</li>
              <li>Reference ticket/PR numbers</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
