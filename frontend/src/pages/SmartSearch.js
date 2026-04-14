import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { Search, Sparkles, Clock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { workLogApi } from '../services/api';

const EXAMPLE_QUERIES = [
  'What did I do last week?',
  'Show all Jenkins related tasks',
  'What deployments did I do this month?',
  'Tasks from last Thursday',
  'All code reviews I did',
  'Past 7 days',
  'Docker and Kubernetes work',
  'What was I blocked on?',
];

export default function SmartSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('wd-search-history') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    const q = searchParams.get('q');
    if (q && q !== query) {
      setQuery(q);
      runQuery(q);
    }
  }, [searchParams]);

  async function runQuery(q) {
    const queryText = q || query;
    if (!queryText.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await workLogApi.query(queryText.trim());
      setResult(res.data);

      // Save to history
      const newHistory = [queryText, ...history.filter(h => h !== queryText)].slice(0, 10);
      setHistory(newHistory);
      localStorage.setItem('wd-search-history', JSON.stringify(newHistory));
    } catch {
      toast.error('Search failed. Check backend connection.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runQuery(query);
  }

  // Group result logs by date
  const grouped = (result?.logs || []).reduce((acc, log) => {
    const d = log.logDate;
    if (!acc[d]) acc[d] = [];
    acc[d].push(log);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div>
      <div className="page-header">
        <h1>🔍 Smart Search</h1>
        <p>Ask anything about your work history — Agent will find and summarize it</p>
      </div>

      {/* Search Box */}
      <form onSubmit={handleSubmit}>
        <div className="search-box">
          <input
            type="text"
            className="form-input"
            placeholder="e.g. 'What Jenkins tasks did I do last week?' or 'Show all deployments'"
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{ fontSize: 15 }}
            autoFocus
          />
          <button className="btn btn-primary" type="submit" disabled={loading || !query.trim()}>
            {loading ? <Loader2 size={16} style={{ animation: 'spin 0.7s linear infinite' }} /> : <Search size={16} />}
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>

      {/* Example Queries */}
      {!result && !loading && (
        <>
          <div className="form-label" style={{ marginBottom: 10 }}>💡 Try these:</div>
          <div className="tags-row" style={{ marginBottom: 24 }}>
            {EXAMPLE_QUERIES.map(q => (
              <span key={q} className="tag" style={{ cursor: 'pointer', padding: '6px 12px', fontSize: 13 }}
                onClick={() => { setQuery(q); runQuery(q); }}>
                {q}
              </span>
            ))}
          </div>

          {/* Recent searches */}
          {history.length > 0 && (
            <div className="card card-sm">
              <div className="form-label" style={{ marginBottom: 10 }}>
                <Clock size={12} style={{ display: 'inline', marginRight: 5 }} />
                Recent Searches
              </div>
              <div className="tags-row">
                {history.map(h => (
                  <span key={h} className="tag" style={{ cursor: 'pointer', background: 'var(--bg-input)', color: 'var(--text-soft)' }}
                    onClick={() => { setQuery(h); runQuery(h); }}>
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Loading */}
      {loading && (
        <div className="spinner" style={{ flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="spin" />
            <span>Agent is searching your logs...</span>
          </div>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Analyzing your work history with AI</span>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <>
          {/* Matched Logs */}
          {sortedDates.length > 0 ? (
            sortedDates.map(date => (
              <div key={date} className="date-section">
                <div className="date-section-header">
                  {format(parseISO(date), 'EEEE, MMMM dd yyyy')}
                </div>
                <div className="logs-list">
                  {grouped[date].map(log => (
                    <SearchResultCard key={log.id} log={log} query={query} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🔎</div>
              <h3>No matching entries found</h3>
              <p>Try different keywords or a broader date range</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SearchResultCard({ log, query }) {
  function highlight(text) {
    if (!text || !query) return text;
    const words = query.split(/\s+/).filter(w => w.length > 2);
    let result = text;
    words.forEach(word => {
      const regex = new RegExp(`(${word})`, 'gi');
      result = result.replace(regex, '<mark>$1</mark>');
    });
    return result;
  }

  return (
    <div className="log-card">
      <div className="log-card-date">
        📅 {format(parseISO(log.logDate), 'MMMM dd, yyyy')}
        {log.mood && <span className={`mood-badge mood-${log.mood}`}>{log.mood}</span>}
      </div>


      {log.tags?.length > 0 && (
        <div className="tags-row">
          {log.tags.map(tag => <span key={tag} className="tag">#{tag}</span>)}
        </div>
      )}

      <style>{`mark { background: rgba(120,100,255,0.25); color: inherit; border-radius: 2px; padding: 0 2px; }`}</style>
    </div>
  );
}
