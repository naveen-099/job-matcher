import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const STATUS_CONFIG = {
  matched:   { label: 'New Match',  color: '#3b82f6', bg: 'rgba(59,130,246,0.1)'  },
  viewed:    { label: 'Viewed',     color: '#8899bb', bg: 'rgba(136,153,187,0.1)' },
  applied:   { label: 'Applied',    color: '#06b6d4', bg: 'rgba(6,182,212,0.1)'   },
  interview: { label: 'Interview',  color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'  },
  rejected:  { label: 'Rejected',   color: '#ef4444', bg: 'rgba(239,68,68,0.1)'   },
  offer:     { label: '🎉 Offer!',  color: '#10b981', bg: 'rgba(16,185,129,0.1)'  },
};

function scoreColor(s) {
  if (s >= 85) return '#10b981';
  if (s >= 70) return '#3b82f6';
  if (s >= 55) return '#f59e0b';
  return '#ef4444';
}

function ScoreBadge({ score }) {
  const color = scoreColor(score);
  return (
    <div style={{ textAlign: 'center', background: `${color}18`, border: `1px solid ${color}44`, borderRadius: 12, padding: '8px 14px', minWidth: 70 }}>
      <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{score}</div>
      <div style={{ fontSize: 10, color, opacity: 0.8 }}>% match</div>
    </div>
  );
}

function JobCard({ app, onStatusChange }) {
  const [updating, setUpdating] = useState(false);
  const st = STATUS_CONFIG[app.status] || STATUS_CONFIG.matched;
  const missing = (() => { try { return JSON.parse(app.missing_skills || '[]'); } catch { return []; } })();

  const updateStatus = async (status) => {
    setUpdating(true);
    try { await axios.patch(`/api/profile/${encodeURIComponent(app.email)}/matches/${app.id}/status`, { status }); onStatusChange(app.id, status); }
    catch {}
    setUpdating(false);
  };

  return (
    <div style={{ background: '#0e1526', border: '1px solid #1c2840', borderRadius: 16, padding: 20, marginBottom: 14, animation: 'fadeUp 0.4s ease' }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 12 }}>
        <ScoreBadge score={app.match_score} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: 16, marginBottom: 3 }}>{app.title}</div>
          <div style={{ color: '#8899bb', fontSize: 13 }}>🏢 {app.company} · 📍 {app.location} · 💰 {app.salary || 'Not disclosed'}</div>
          <div style={{ color: '#8899bb', fontSize: 12, marginTop: 4 }}>🔗 {app.source}</div>
        </div>
        <span style={{ background: st.bg, color: st.color, padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}>{st.label}</span>
      </div>

      {app.match_reason && <div style={{ color: '#8899bb', fontSize: 13, lineHeight: 1.6, marginBottom: 10, padding: '10px 12px', background: '#151e30', borderRadius: 8 }}>💡 {app.match_reason}</div>}

      {missing.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <span style={{ fontSize: 11, color: '#8899bb' }}>Missing skills: </span>
          {missing.slice(0, 4).map(s => <span key={s} style={{ display: 'inline-block', background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '2px 8px', borderRadius: 10, fontSize: 11, margin: '0 4px 4px 0' }}>{s}</span>)}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <a href={app.apply_url} target="_blank" rel="noreferrer" style={{ background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', color: 'white', padding: '8px 18px', borderRadius: 20, fontSize: 13, fontWeight: 600, textDecoration: 'none' }} onClick={() => updateStatus('viewed')}>
          🔗 View Job
        </a>
        {['applied', 'interview', 'offer', 'rejected'].map(s => (
          <button key={s} onClick={() => updateStatus(s)} disabled={updating || app.status === s}
            style={{ background: app.status === s ? STATUS_CONFIG[s].bg : '#151e30', color: app.status === s ? STATUS_CONFIG[s].color : '#8899bb', border: `1px solid ${app.status === s ? STATUS_CONFIG[s].color + '44' : '#1c2840'}`, padding: '7px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer', fontFamily: 'DM Sans,sans-serif' }}>
            {STATUS_CONFIG[s].label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage({ email, profile, onBack }) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState('');

  const loadMatches = useCallback(async () => {
    try {
      const res = await axios.get(`/api/profile/${encodeURIComponent(email)}/matches`);
      setMatches(res.data.matches.map(m => ({ ...m, email })));
    } catch {}
    setLoading(false);
  }, [email]);

  useEffect(() => { loadMatches(); }, [loadMatches]);

  const runNow = async () => {
    setRunning(true);
    try {
      await axios.post(`/api/profile/${encodeURIComponent(email)}/run-now`);
      showToast('🚀 Job matching started! Check your email in ~2 minutes.');
      setTimeout(loadMatches, 30000);
    } catch {}
    setRunning(false);
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 4000); };

  const onStatusChange = (id, status) => setMatches(prev => prev.map(m => m.id === id ? { ...m, status } : m));

  const filtered = filter === 'all' ? matches : matches.filter(m => m.status === filter);
  const stats = {
    total: matches.length,
    strong: matches.filter(m => m.match_score >= 80).length,
    applied: matches.filter(m => m.status === 'applied').length,
    interview: matches.filter(m => m.status === 'interview').length,
    offer: matches.filter(m => m.status === 'offer').length,
  };

  const S = {
    page: { minHeight: '100vh', position: 'relative' },
    orb: (t, l, c) => ({ position: 'fixed', width: 400, height: 400, borderRadius: '50%', background: c, filter: 'blur(100px)', opacity: 0.05, top: t, left: l, pointerEvents: 'none' }),
    grid: { position: 'fixed', inset: 0, backgroundImage: 'linear-gradient(rgba(59,130,246,0.025) 1px, transparent 1px),linear-gradient(90deg,rgba(59,130,246,0.025) 1px, transparent 1px)', backgroundSize: '44px 44px', pointerEvents: 'none' },
    header: { borderBottom: '1px solid #1c2840', padding: '16px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, background: 'rgba(8,13,26,0.92)', backdropFilter: 'blur(12px)' },
    content: { maxWidth: 860, margin: '0 auto', padding: '28px 20px', position: 'relative', zIndex: 1 },
    statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 24 },
    statCard: (color) => ({ background: '#0e1526', border: `1px solid ${color}33`, borderRadius: 14, padding: '16px', textAlign: 'center' }),
    statVal: (color) => ({ fontFamily: 'Syne,sans-serif', fontSize: 26, fontWeight: 800, color, marginBottom: 4 }),
    filterBar: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
    filterBtn: (active) => ({ padding: '7px 16px', borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: 'pointer', border: active ? '1px solid rgba(59,130,246,0.4)' : '1px solid #1c2840', background: active ? 'rgba(59,130,246,0.12)' : 'transparent', color: active ? '#3b82f6' : '#8899bb', fontFamily: 'DM Sans,sans-serif' }),
  };

  return (
    <div style={S.page}>
      <div style={S.orb(-100, -100, '#3b82f6')} /><div style={S.orb(400, 600, '#06b6d4')} /><div style={S.grid} />

      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, background: '#0e1526', border: '1px solid #3b82f6', color: '#f0f4ff', padding: '12px 20px', borderRadius: 12, fontSize: 14, zIndex: 100, boxShadow: '0 4px 20px rgba(0,0,0,0.4)', animation: 'fadeUp 0.3s ease' }}>{toast}</div>}

      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🎯</div>
          <div>
            <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 800, fontSize: 16 }}>JobMatch AI</div>
            <div style={{ color: '#8899bb', fontSize: 12 }}>{profile?.name || email}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={runNow} disabled={running} style={{ background: running ? '#1c2840' : 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: running ? '#3d5070' : '#10b981', padding: '7px 16px', borderRadius: 20, fontSize: 13, cursor: running ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans,sans-serif' }}>
            {running ? '⏳ Running...' : '⚡ Run Now'}
          </button>
          <button onClick={onBack} style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', color: '#3b82f6', padding: '7px 16px', borderRadius: 20, fontSize: 13, cursor: 'pointer', fontFamily: 'DM Sans,sans-serif' }}>+ New Resume</button>
        </div>
      </header>

      <div style={S.content}>
        {/* Profile summary */}
        {profile && (
          <div style={{ background: '#0e1526', border: '1px solid #1c2840', borderRadius: 16, padding: 20, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: 'linear-gradient(135deg,rgba(59,130,246,0.2),rgba(6,182,212,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>👤</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 700, fontSize: 17, marginBottom: 3 }}>{profile.name}</div>
              <div style={{ color: '#8899bb', fontSize: 13 }}>{profile.current_role} · {profile.experience_years}+ years · {profile.location}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(profile.skills || []).slice(0, 5).map(s => <span key={s} style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', padding: '3px 10px', borderRadius: 20, fontSize: 12 }}>{s}</span>)}
            </div>
          </div>
        )}

        {/* Stats */}
        <div style={S.statsGrid}>
          {[
            ['Total Matched', stats.total, '#3b82f6'],
            ['Strong (80%+)', stats.strong, '#10b981'],
            ['Applied', stats.applied, '#06b6d4'],
            ['Interview', stats.interview, '#f59e0b'],
            ['Offer', stats.offer, '#10b981'],
          ].map(([label, val, color]) => (
            <div key={label} style={S.statCard(color)}>
              <div style={S.statVal(color)}>{val}</div>
              <div style={{ fontSize: 11, color: '#8899bb' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={S.filterBar}>
          {['all', 'matched', 'applied', 'interview', 'offer', 'rejected'].map(f => (
            <button key={f} style={S.filterBtn(filter === f)} onClick={() => setFilter(f)}>
              {f === 'all' ? `All (${matches.length})` : `${STATUS_CONFIG[f]?.label} (${matches.filter(m => m.status === f).length})`}
            </button>
          ))}
        </div>

        {/* Job list */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60 }}>
            <div style={{ width: 40, height: 40, border: '3px solid #1c2840', borderTopColor: '#3b82f6', borderRadius: '50%', margin: '0 auto 16px', animation: 'spin 0.8s linear infinite' }} />
            <div style={{ color: '#8899bb' }}>Loading your matches...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: '#0e1526', border: '1px solid #1c2840', borderRadius: 16, padding: 48, textAlign: 'center' }}>
            <div style={{ fontSize: 40, marginBottom: 14 }}>🔍</div>
            <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No matches yet</div>
            <div style={{ color: '#8899bb', fontSize: 14, marginBottom: 20 }}>Click "Run Now" to start finding jobs, or wait for the daily digest at 8AM.</div>
            <button onClick={runNow} style={{ background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', color: 'white', border: 'none', padding: '12px 24px', borderRadius: 20, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'Syne,sans-serif' }}>
              ⚡ Run Now
            </button>
          </div>
        ) : (
          filtered.map(app => <JobCard key={app.id} app={app} onStatusChange={onStatusChange} />)
        )}
      </div>
    </div>
  );
}
