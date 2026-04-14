import React, { useState } from 'react';
import { format, parseISO, startOfWeek, addDays, subWeeks } from 'date-fns';
import { BarChart2, ChevronLeft, ChevronRight, Loader2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { workLogApi } from '../services/api';

export default function WeeklySummary() {
  const [weekStart, setWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(true);
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  async function loadSummary(ws) {
    setLoading(true);
    setData(null);
    try {
      const dateStr = format(ws, 'yyyy-MM-dd');
      const res = await workLogApi.weeklySummary(dateStr);
      setData(res.data);
      setLoaded(true);
      
      // Check if AI is available by looking for error messages in the summary
      const hasAiError = res.data.overallSummary && 
        (res.data.overallSummary.includes('Summary generated from local processing') || 
         res.data.overallSummary.startsWith('#'));
      setAiAvailable(!hasAiError);
    } catch {
      toast.error('Failed to load weekly summary');
      setAiAvailable(false);
    } finally {
      setLoading(false);
    }
  }

  function prevWeek() {
    const w = subWeeks(weekStart, 1);
    setWeekStart(w);
    loadSummary(w);
  }

  function nextWeek() {
    const w = addDays(weekStart, 7);
    setWeekStart(w);
    loadSummary(w);
  }

  const weekEnd = addDays(weekStart, 6);
  const weekLabel = `${format(weekStart, 'MMM dd')} – ${format(weekEnd, 'MMM dd, yyyy')}`;

  // Group logs by date
  const grouped = (data?.dailyLogs || []).reduce((acc, log) => {
    const d = log.logDate;
    if (!acc[d]) acc[d] = [];
    acc[d].push(log);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

  // Weekday activity map
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    const dateStr = format(d, 'yyyy-MM-dd');
    return { date: d, dateStr, label: format(d, 'EEE'), day: format(d, 'dd'), hasLog: !!grouped[dateStr] };
  });

  return (
    <div>
      <div className="page-header">
        <h1>📊 Weekly Summary</h1>
        <p>AI-generated overview of your weekly work — browse any week</p>
      </div>

      {/* Week Navigator */}
      <div className="card card-sm" style={{ marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost btn-sm" onClick={prevWeek} disabled={loading}>
          <ChevronLeft size={16} /> Prev Week
        </button>
        <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>
          📅 {weekLabel}
        </span>
        <button className="btn btn-ghost btn-sm" onClick={nextWeek} disabled={loading}>
          Next Week <ChevronRight size={16} />
        </button>
      </div>

      {/* Load Summary Button */}
      {!loaded && !loading && (
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <button className="btn btn-primary" onClick={() => loadSummary(weekStart)} style={{ padding: '12px 28px' }}>
            <Sparkles size={15} /> Generate AI Summary for This Week
          </button>
        </div>
      )}

      {/* Weekday Activity Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, marginBottom: 24 }}>
        {weekDays.map(d => (
          <div key={d.dateStr} style={{
            textAlign: 'center',
            padding: '12px 6px',
            borderRadius: 10,
            background: d.hasLog ? 'var(--accent)' : 'var(--bg-card)',
            border: `1.5px solid ${d.hasLog ? 'var(--accent)' : 'var(--border)'}`,
            color: d.hasLog ? '#fff' : 'var(--text-muted)',
          }}>
            <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{d.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{d.day}</div>
            <div style={{ fontSize: 11, marginTop: 4 }}>{d.hasLog ? `${grouped[d.dateStr]?.length || 0} log${grouped[d.dateStr]?.length > 1 ? 's' : ''}` : '—'}</div>
          </div>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="spinner" style={{ flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="spin" />
            <span>Agent is generating your weekly summary...</span>
          </div>
        </div>
      )}

      {/* Summary Content */}
      {data && !loading && (
        <>
          {/* Stats Row */}
          <div className="grid-3" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div className="stat-value">{data.dailyLogs?.length || 0}</div>
              <div className="stat-label">Total Entries</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{sortedDates.length}</div>
              <div className="stat-label">Days Logged</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.topTags?.length || 0}</div>
              <div className="stat-label">Unique Tags</div>
            </div>
          </div>

          {/* AI Summary */}
          <div style={{ marginBottom: 24 }}>
            {aiAvailable && data.overallSummary ? (
              <div className="card" style={{ border: '1px solid var(--accent)', background: 'var(--accent-soft)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div className="form-label" style={{ margin: 0 }}>
                    <Sparkles size={16} style={{ display: 'inline', marginRight: 8, color: 'var(--accent)' }} />
                    AI-Generated Weekly Overview
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSummaryExpanded(!summaryExpanded)}
                    style={{ fontSize: 12, padding: '4px 8px' }}
                  >
                    {summaryExpanded ? (
                      <>Show Less <ChevronUp size={12} /></>
                    ) : (
                      <>Show More <ChevronDown size={12} /></>
                    )}
                  </button>
                </div>
                
                <div style={{ 
                  maxHeight: summaryExpanded ? 'none' : '120px',
                  overflow: 'hidden',
                  position: 'relative'
                }}>
                  {(() => {
                    const summary = data.overallSummary;
                    const weeklySummaryMatch = summary.match(/\*\*Weekly summary:\*\*(.*?)(?=\*\*Key Points:\*\*|$)/s);
                    const keyPointsMatch = summary.match(/\*\*Key Points:\*\*(.*)/s);
                    
                    return (
                      <div style={{ lineHeight: 1.6, color: 'var(--text)', fontSize: 14 }}>
                        {/* Weekly Summary Section */}
                        {weeklySummaryMatch && (
                          <div style={{ marginBottom: 20 }}>
                            <div style={{ 
                              fontSize: 16, 
                              fontWeight: 600, 
                              color: 'var(--accent)', 
                              marginBottom: 12,
                              borderBottom: '2px solid var(--accent)',
                              paddingBottom: 4
                            }}>
                              📝 Weekly Summary
                            </div>
                            <div style={{ 
                              fontSize: 14, 
                              lineHeight: 1.7,
                              color: 'var(--text)',
                              background: 'var(--bg-card)',
                              padding: '12px 16px',
                              borderRadius: 8,
                              border: '1px solid var(--border)'
                            }}>
                              {weeklySummaryMatch[1].trim().split(/(?=On \w+, \w+ \d+, \d{4},)/).map((day, index) => (
                                <div key={index} style={{ marginBottom: index < weeklySummaryMatch[1].trim().split(/(?=On \w+, \w+ \d+, \d{4},)/).length - 1 ? 12 : 0 }}>
                                  {day.trim() && (
                                    <div style={{ 
                                      padding: '8px 12px',
                                      background: index % 2 === 0 ? 'var(--bg-input)' : 'transparent',
                                      borderRadius: 6,
                                      marginBottom: 4
                                    }}>
                                      {day.trim()}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Key Points Section */}
                        {keyPointsMatch && (
                          <div>
                            <div style={{ 
                              fontSize: 16, 
                              fontWeight: 600, 
                              color: 'var(--accent)', 
                              marginBottom: 12,
                              borderBottom: '2px solid var(--accent)',
                              paddingBottom: 4
                            }}>
                              🎯 Key Points
                            </div>
                            <div style={{ 
                              background: 'var(--bg-card)',
                              padding: '12px 16px',
                              borderRadius: 8,
                              border: '1px solid var(--border)'
                            }}>
                              {keyPointsMatch[1].trim().split(/(?=- )/g).map((point, index) => (
                                <div key={index} style={{ marginBottom: index < keyPointsMatch[1].trim().split(/(?=- )/g).length - 1 ? 8 : 0 }}>
                                  {point.trim() && point.trim() !== '-' && (
                                    <div style={{ 
                                      display: 'flex',
                                      alignItems: 'flex-start',
                                      padding: '6px 8px',
                                      background: index % 2 === 0 ? 'var(--bg-input)' : 'transparent',
                                      borderRadius: 4,
                                      fontSize: 13,
                                      lineHeight: 1.5
                                    }}>
                                      <span style={{ 
                                        color: 'var(--accent)', 
                                        fontWeight: 600, 
                                        marginRight: 8,
                                        fontSize: 14,
                                        minWidth: '12px'
                                      }}>
                                        •
                                      </span>
                                      <span>{point.replace(/^-\s*/, '').trim()}</span>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  
                  {!summaryExpanded && data.overallSummary.length > 300 && (
                    <div style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: '40px',
                      background: 'linear-gradient(transparent, var(--accent-soft))',
                      pointerEvents: 'none'
                    }} />
                  )}
                </div>
                
                {data.overallSummary.length > 300 && (
                  <div style={{ textAlign: 'center', marginTop: 12 }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSummaryExpanded(!summaryExpanded)}
                      style={{ fontSize: 12, color: 'var(--accent)' }}
                    >
                      {summaryExpanded ? 'Show Less' : 'Read Full Summary'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="card card-sm" style={{ textAlign: 'center', padding: '24px', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <Sparkles size={28} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
                <div style={{ fontSize: 16, color: 'var(--text-muted)', fontWeight: 500, marginBottom: 4 }}>
                  AI Summary Unavailable
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-soft)' }}>
                  The AI service is temporarily unavailable. Basic statistics are shown below.
                </div>
              </div>
            )}
          </div>

          {/* Daily Breakdown */}
          {sortedDates.length > 0 ? (
            <>
              <div className="form-label" style={{ marginBottom: 14 }}>📅 Daily Breakdown</div>
              {sortedDates.map(date => (
                <div key={date} className="date-section">
                  <div className="date-section-header">
                    {format(parseISO(date), 'EEEE, MMMM dd')}
                    <span style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>
                      ({grouped[date].length} {grouped[date].length === 1 ? 'entry' : 'entries'})
                    </span>
                  </div>
                  <div className="logs-list">
                    {grouped[date].map(log => (
                      <div key={log.id} className="log-card">
                        {log.mood && <span className={`mood-badge mood-${log.mood}`} style={{ marginBottom: 8, display: 'inline-block' }}>{log.mood}</span>}
                        <details>
                          <summary>Raw notes</summary>
                          <div className="log-card-raw">
{log.rawContent}</div>
                        </details>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <h3>No entries this week</h3>
              <p>Navigate to a different week or add entries for this period.</p>
            </div>
          )}
        </>
      )}

      {/* Refresh button when loaded */}
      {loaded && !loading && (
        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => loadSummary(weekStart)}>
            <Sparkles size={13} /> Regenerate Summary
          </button>
        </div>
      )}
    </div>
  );
}
