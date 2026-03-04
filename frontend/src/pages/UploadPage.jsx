import React, { useState, useRef } from 'react';
import axios from 'axios';

export default function UploadPage({ onSuccess }) {
  const [file, setFile] = useState(null);
  const [email, setEmail] = useState('');
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState('idle'); // idle | uploading | extracting | done
  const ref = useRef();

  const handleFile = f => { if (f?.type === 'application/pdf') { setFile(f); setError(''); } else setError('PDF only please!'); };

  const steps = [
    { id: 'uploading', label: 'Uploading resume...' },
    { id: 'extracting', label: 'AI extracting your profile...' },
    { id: 'done', label: 'Starting job search in background...' },
  ];

  const handleSubmit = async () => {
    if (!file || !email.trim()) return setError('Please fill in email and upload resume.');
    setLoading(true); setError(''); setStep('uploading');

    try {
      const form = new FormData();
      form.append('resume', file);
      form.append('email', email);

      setStep('extracting');
      const res = await axios.post('/api/profile/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setStep('done');
      setTimeout(() => onSuccess(email, res.data.profile), 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong.');
      setLoading(false); setStep('idle');
    }
  };

  const S = {
    page: { minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' },
    orb: (top, left, color) => ({ position: 'fixed', width: 500, height: 500, borderRadius: '50%', background: color, filter: 'blur(100px)', opacity: 0.07, top, left, pointerEvents: 'none' }),
    grid: { position: 'fixed', inset: 0, backgroundImage: 'linear-gradient(rgba(59,130,246,0.03) 1px, transparent 1px),linear-gradient(90deg,rgba(59,130,246,0.03) 1px, transparent 1px)', backgroundSize: '44px 44px', pointerEvents: 'none' },
    header: { padding: '20px 32px', borderBottom: '1px solid #1c2840', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 },
    logo: { display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'Syne,sans-serif', fontWeight: 800, fontSize: 18 },
    logoIcon: { width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 },
    main: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', position: 'relative', zIndex: 1 },
    hero: { textAlign: 'center', marginBottom: 36, maxWidth: 580 },
    h1: { fontFamily: 'Syne,sans-serif', fontSize: 'clamp(30px,5vw,52px)', fontWeight: 800, letterSpacing: -2, lineHeight: 1.1, marginBottom: 14 },
    grad: { background: 'linear-gradient(135deg,#3b82f6,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' },
    sub: { color: '#8899bb', fontSize: 16, lineHeight: 1.7, fontWeight: 300 },
    card: { width: '100%', maxWidth: 520, background: '#0e1526', border: '1px solid #1c2840', borderRadius: 20, padding: 32 },
    label: { display: 'block', fontSize: 11, fontWeight: 500, color: '#8899bb', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
    input: { width: '100%', background: '#151e30', border: '1px solid #1c2840', color: '#f0f4ff', padding: '12px 14px', borderRadius: 10, fontSize: 14, fontFamily: 'DM Sans,sans-serif', outline: 'none', marginBottom: 20 },
    dropZone: { border: `2px dashed ${drag ? '#3b82f6' : '#1c2840'}`, borderRadius: 14, padding: '32px 20px', textAlign: 'center', cursor: 'pointer', background: drag ? 'rgba(59,130,246,0.05)' : 'transparent', transition: 'all 0.2s', marginBottom: 16 },
    dropIcon: { width: 46, height: 46, background: 'rgba(59,130,246,0.1)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, margin: '0 auto 10px' },
    fileChip: { display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10, padding: '10px 14px', marginBottom: 16 },
    btn: disabled => ({ width: '100%', background: disabled ? '#1c2840' : 'linear-gradient(135deg,#3b82f6,#06b6d4)', color: disabled ? '#3d5070' : 'white', border: 'none', padding: '14px', borderRadius: 12, fontSize: 15, fontWeight: 600, fontFamily: 'Syne,sans-serif', cursor: disabled ? 'not-allowed' : 'pointer' }),
    loadWrap: { textAlign: 'center', position: 'relative', zIndex: 1, padding: '60px 24px' },
    spinner: { width: 52, height: 52, border: '3px solid #1c2840', borderTopColor: '#3b82f6', borderRadius: '50%', margin: '0 auto 24px', animation: 'spin 0.8s linear infinite' },
    stepList: { maxWidth: 300, margin: '0 auto' },
    stepItem: (active, done) => ({ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', color: done ? '#10b981' : active ? '#f0f4ff' : '#3d5070', fontSize: 14, transition: 'color 0.3s' }),
    stepDot: (active, done) => ({ width: 8, height: 8, borderRadius: '50%', background: done ? '#10b981' : active ? '#3b82f6' : '#3d5070', flexShrink: 0, transition: 'background 0.3s' }),
  };

  if (loading) return (
    <div style={S.page}>
      <div style={S.orb(-150, -150, '#3b82f6')} /><div style={S.orb('auto', 'auto', '#06b6d4')} /><div style={S.grid} />
      <div style={S.loadWrap}>
        <div style={S.spinner} />
        <div style={{ fontFamily: 'Syne,sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Processing your resume</div>
        <div style={{ color: '#8899bb', fontSize: 14, marginBottom: 28 }}>AI is analyzing your skills and matching with real jobs...</div>
        <div style={S.stepList}>
          {steps.map((s, i) => {
            const currentIdx = steps.findIndex(x => x.id === step);
            const done = i < currentIdx;
            const active = s.id === step;
            return <div key={s.id} style={S.stepItem(active, done)}><div style={S.stepDot(active, done)} />{done ? '✓ ' : ''}{s.label}</div>;
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div style={S.page}>
      <div style={S.orb(-150, -150, '#3b82f6')} /><div style={S.orb(400, 400, '#06b6d4')} /><div style={S.grid} />
      <header style={S.header}>
        <div style={S.logo}><div style={S.logoIcon}>🎯</div>JobMatch AI</div>
        <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981', padding: '4px 12px', borderRadius: 20, fontSize: 12 }}>Daily Auto-Match</div>
      </header>
      <main style={S.main}>
        <div style={S.hero}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', color: '#06b6d4', padding: '5px 14px', borderRadius: 20, fontSize: 12, marginBottom: 20 }}>
            ⚡ AI-Powered · Daily Email Digest · Smart Matching
          </div>
          <h1 style={S.h1}>Upload Resume.<br /><span style={S.grad}>Get Matched Jobs</span><br />Every Morning.</h1>
          <p style={S.sub}>AI reads your resume, finds matching jobs daily, scores them 0-100%, and emails you only the best matches — automatically.</p>
        </div>

        <div style={S.card}>
          <label style={S.label}>Your Email (for daily digest)</label>
          <input style={S.input} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" />

          <label style={S.label}>Upload Resume PDF</label>
          <div style={S.dropZone} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }} onClick={() => ref.current.click()}>
            <input ref={ref} type="file" accept=".pdf" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
            <div style={S.dropIcon}>📄</div>
            <div style={{ fontFamily: 'Syne,sans-serif', fontWeight: 600, marginBottom: 4 }}>Drop PDF here</div>
            <div style={{ color: '#8899bb', fontSize: 13 }}>or <span style={{ color: '#3b82f6' }}>browse</span> · max 5MB</div>
          </div>

          {file && <div style={S.fileChip}><span>✅</span><span style={{ flex: 1, fontSize: 13, color: '#10b981' }}>{file.name}</span><button onClick={e => { e.stopPropagation(); setFile(null); }} style={{ background: 'none', border: 'none', color: '#3d5070', cursor: 'pointer' }}>✕</button></div>}

          {error && <div style={{ color: '#ef4444', fontSize: 13, marginBottom: 14, padding: '10px 14px', background: 'rgba(239,68,68,0.08)', borderRadius: 8 }}>{error}</div>}

          <button style={S.btn(!file || !email.trim())} onClick={handleSubmit} disabled={!file || !email.trim()}>
            🚀 Start Auto Job Matching
          </button>

          <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
            {[['🤖', 'AI Scoring'], ['📧', 'Daily Email'], ['🎯', '60%+ Matches']].map(([icon, label]) => (
              <div key={label} style={{ background: '#151e30', borderRadius: 10, padding: '10px 8px' }}>
                <div style={{ fontSize: 18, marginBottom: 4 }}>{icon}</div>
                <div style={{ fontSize: 11, color: '#8899bb' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
