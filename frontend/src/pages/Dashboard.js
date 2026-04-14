import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { Plus, RefreshCw, Trash2, Edit2, ChevronDown, ChevronUp, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { workLogApi } from '../services/api';

export default function Dashboard() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [stats, setStats] = useState({ total: 0, thisWeek: 0, tags: [] });
  const [tagSearch, setTagSearch] = useState('');
  const navigate = useNavigate();

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await workLogApi.getAll();
      setLogs(res.data);
      computeStats(res.data);
    } catch {
      toast.error('Failed to load logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  useEffect(() => {
    if (selectedDate) {
      setFilteredLogs(logs.filter(l => l.logDate === selectedDate));
    } else {
      setFilteredLogs(logs);
    }
  }, [selectedDate, logs]);

  function computeStats(allLogs) {
    const now = new Date();
    const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
    const thisWeek = allLogs.filter(l => new Date(l.logDate) >= weekAgo).length;
    const tagCount = {};
    allLogs.forEach(l => (l.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
    setStats({ total: allLogs.length, thisWeek, tags: topTags });
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this log entry?')) return;
    try {
      await workLogApi.delete(id);
      toast.success('Entry deleted');
      fetchLogs();
    } catch { toast.error('Failed to delete'); }
  }

  // Group by date
  const grouped = filteredLogs.reduce((acc, log) => {
    const d = log.logDate;
    if (!acc[d]) acc[d] = [];
    acc[d].push(log);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  // Mini calendar - unique log dates
  const logDates = new Set(logs.map(l => l.logDate));

  // Filter tags based on search
  const filteredTags = stats.tags.filter(tag =>
    tag.toLowerCase().includes(tagSearch.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <h1>📓 Work Diary</h1>
        <p>Your personal IT work log — powered by AI</p>
      </div>

      {/* Stats Row */}
      <div className="grid-3" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Entries</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.thisWeek}</div>
          <div className="stat-label">This Week</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.tags.length}</div>
          <div className="stat-label">Unique Tags</div>
        </div>
      </div>


      {/* Date filter bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label className="form-label" style={{ margin: 0 }}>Filter by date:</label>
          <input
            type="date"
            className="form-input"
            style={{ width: 'auto' }}
            value={selectedDate || ''}
            onChange={e => setSelectedDate(e.target.value || null)}
          />
          {selectedDate && (
            <button className="btn btn-ghost btn-sm" onClick={() => setSelectedDate(null)}>
              Clear
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={fetchLogs}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/new')}>
            <Plus size={14} /> New Entry
          </button>
        </div>
      </div>

      {/* Log dates indicator */}
      {logDates.size > 0 && (
        <div className="card card-sm" style={{ marginBottom: 20 }}>
          <div className="form-label" style={{ marginBottom: 8 }}>📅 Days with entries</div>
          <div className="tags-row">
            {Array.from(logDates).sort((a,b) => b.localeCompare(a)).slice(0, 14).map(d => (
              <span
                key={d}
                className="tag"
                style={selectedDate === d ? { background: 'var(--accent)', color: '#fff' } : {}}
                onClick={() => setSelectedDate(selectedDate === d ? null : d)}
              >
                {format(parseISO(d), 'MMM dd')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Logs */}
      {loading ? (
        <div className="spinner"><div className="spin" /> Loading entries...</div>
      ) : sortedDates.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <h3>No entries yet</h3>
          <p>Start logging your daily work to see AI-powered summaries here.</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/new')}>
            <Plus size={15} /> Add First Entry
          </button>
        </div>
      ) : (
        sortedDates.map(date => (
          <div key={date} className="date-section">
            <div className="date-section-header">
              {format(parseISO(date), 'EEEE, MMMM dd yyyy')}
              <span style={{ marginLeft: 8, fontWeight: 400, fontSize: 12 }}>
                ({grouped[date].length} {grouped[date].length === 1 ? 'entry' : 'entries'})
              </span>
            </div>
            <div className="logs-list">
              {grouped[date].map(log => (
                <LogCard key={log.id} log={log} onDelete={handleDelete} onEdit={() => navigate(`/new?edit=${log.id}`)} />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function LogCard({ log, onDelete, onEdit }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="log-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div className="log-card-date">
            🕐 {log.createdAt ? format(new Date(log.createdAt), 'hh:mm a') : ''}
            {log.mood && (
              <span className={`mood-badge mood-${log.mood}`}>{log.mood}</span>
            )}
          </div>

          {/* Raw content (collapsible) */}
          <details>
            <summary>Raw notes</summary>
            <div className="log-card-raw">
              {log.rawContent.replace(/\)/g, '').trim()}
            </div>
          </details>

          
        </div>

        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button className="btn btn-ghost btn-sm" onClick={onEdit} title="Edit">
            <Edit2 size={14} />
          </button>
          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => onDelete(log.id)} title="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
