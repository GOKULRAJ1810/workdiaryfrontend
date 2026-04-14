import React, { useState } from 'react';
import { format } from 'date-fns';
import { Download, FileText, Table, Loader2, CalendarRange } from 'lucide-react';
import toast from 'react-hot-toast';
import { workLogApi, downloadBlob } from '../services/api';

export default function ExportPage() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd');

  const [range, setRange] = useState({ start: monthStart, end: today });
  const [useRange, setUseRange] = useState(true);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [loadingCsv, setLoadingCsv] = useState(false);

  async function handleExportPdf() {
    setLoadingPdf(true);
    const toastId = toast.loading('Generating PDF...');
    try {
      const res = await workLogApi.exportPdf(
        useRange ? range.start : null,
        useRange ? range.end : null
      );
      downloadBlob(res.data, `workdiary_${today}.pdf`);
      toast.success('PDF downloaded!', { id: toastId });
    } catch {
      toast.error('Failed to generate PDF', { id: toastId });
    } finally {
      setLoadingPdf(false);
    }
  }

  async function handleExportCsv() {
    setLoadingCsv(true);
    const toastId = toast.loading('Generating CSV...');
    try {
      const res = await workLogApi.exportCsv(
        useRange ? range.start : null,
        useRange ? range.end : null
      );
      downloadBlob(res.data, `workdiary_${today}.csv`);
      toast.success('CSV downloaded!', { id: toastId });
    } catch {
      toast.error('Failed to generate CSV', { id: toastId });
    } finally {
      setLoadingCsv(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>📥 Export</h1>
        <p>Download your work diary as PDF or CSV</p>
      </div>

      {/* Date Range Picker */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="form-label" style={{ marginBottom: 12 }}>
          <CalendarRange size={13} style={{ display: 'inline', marginRight: 6 }} />
          Export Range
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
            <input type="radio" checked={useRange} onChange={() => setUseRange(true)} />
            Date range
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
            <input type="radio" checked={!useRange} onChange={() => setUseRange(false)} />
            All entries
          </label>
        </div>

        {useRange && (
          <div className="grid-2" style={{ gap: 16 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">From</label>
              <input
                type="date"
                className="form-input"
                value={range.start}
                onChange={e => setRange(r => ({ ...r, start: e.target.value }))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">To</label>
              <input
                type="date"
                className="form-input"
                value={range.end}
                onChange={e => setRange(r => ({ ...r, end: e.target.value }))}
              />
            </div>
          </div>
        )}

        {/* Quick Range Presets */}
        <div style={{ marginTop: 14 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 8 }}>Quick select:</span>
          {[
            { label: 'This week', days: 7 },
            { label: 'This month', days: 30 },
            { label: 'Last 3 months', days: 90 },
          ].map(p => (
            <button
              key={p.label}
              className="btn btn-ghost btn-sm"
              style={{ marginRight: 6 }}
              onClick={() => {
                const end = format(new Date(), 'yyyy-MM-dd');
                const start = format(new Date(Date.now() - p.days * 86400000), 'yyyy-MM-dd');
                setRange({ start, end });
                setUseRange(true);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Export Cards */}
      <div className="export-grid">
        {/* PDF Export */}
        <div className="export-card">
          <div className="export-icon">📄</div>
          <h3>PDF Export</h3>
          <p>Beautiful formatted document with AI summaries, raw notes, and tags. Great for sharing or archiving.</p>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
            <div>✅ Includes AI summaries</div>
            <div>✅ Formatted date sections</div>
            <div>✅ Tags and mood indicators</div>
            <div>✅ Professional layout</div>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleExportPdf} disabled={loadingPdf}>
            {loadingPdf
              ? <><Loader2 size={15} style={{ animation: 'spin 0.7s linear infinite' }} /> Generating...</>
              : <><FileText size={15} /> Download PDF</>}
          </button>
        </div>

        {/* CSV Export */}
        <div className="export-card">
          <div className="export-icon">📊</div>
          <h3>CSV Export</h3>
          <p>Spreadsheet-ready data with all fields. Import into Excel, Google Sheets, or any data tool.</p>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
            <div>✅ Date, summary, raw content</div>
            <div>✅ Tags and mood columns</div>
            <div>✅ Excel / Sheets compatible</div>
            <div>✅ Easy to analyze or filter</div>
          </div>
          <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}
            onClick={handleExportCsv} disabled={loadingCsv}>
            {loadingCsv
              ? <><Loader2 size={15} style={{ animation: 'spin 0.7s linear infinite' }} /> Generating...</>
              : <><Table size={15} /> Download CSV</>}
          </button>
        </div>
      </div>

      {/* Email Weekly Summary Card */}
      <div className="card" style={{ marginTop: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 28 }}>📧</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Weekly Email Summary</div>
            <div style={{ fontSize: 13, color: 'var(--text-soft)' }}>
              Auto-sends every <strong>Monday at 8AM</strong> with last week's AI-generated summary.
              Configure your email in <code style={{ background: 'var(--bg-input)', padding: '1px 6px', borderRadius: 4 }}>application.properties</code>.
            </div>
          </div>
          <div style={{
            padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
            background: 'var(--accent-soft)', color: 'var(--accent-text)'
          }}>
            Auto-Scheduled
          </div>
        </div>

        <div style={{ marginTop: 16, padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 8, fontFamily: "'Space Mono', monospace", fontSize: 12, color: 'var(--text-soft)', lineHeight: 1.8 }}>
          <div># Set these env variables to enable email:</div>
          <div>MAIL_USERNAME=your@gmail.com</div>
          <div>MAIL_PASSWORD=your-app-password</div>
          <div>EMAIL_TO=your@email.com</div>
        </div>
      </div>
    </div>
  );
}
