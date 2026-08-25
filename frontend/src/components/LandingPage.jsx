import React from 'react';
import ThemeToggle from './ThemeToggle';

function LandingPage({ onGetStarted, onTryNow }) {
  return (
    <div className="app-bg" style={{ minHeight: '100vh' }}>
      <nav className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo">🩻</div>
            <div>
              <div className="brand-name">MediScan AI</div>
              <div className="brand-tag">Multi-disease chest X-ray analysis</div>
            </div>
          </div>
          <div className="top-actions">
            <ThemeToggle />
            <button className="btn btn-primary" onClick={onGetStarted}>Login / Sign up</button>
          </div>
        </div>
      </nav>

      <div className="container" style={{ maxWidth: 900, textAlign: 'center', paddingTop: '3.5rem' }}>
        <div className="badge badge-muted" style={{ fontSize: '0.82rem', padding: '0.4rem 0.9rem' }}>
          🔬 Powered by open research models
        </div>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1.15, margin: '1.2rem 0 1rem', letterSpacing: '-0.02em' }}>
          Screen chest X-rays for{' '}
          <span style={{
            background: 'var(--gradient-brand)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            18 conditions
          </span>
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.08rem', lineHeight: 1.7, maxWidth: 640, margin: '0 auto 2rem' }}>
          Upload a frontal chest radiograph and get per-condition probabilities, an explainable
          Grad-CAM heatmap, and a downloadable report. Built for learning and research — not for
          clinical diagnosis.
        </p>
        <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <button className="btn btn-primary" style={{ padding: '0.85rem 1.8rem', fontSize: '1rem' }} onClick={onTryNow}>
            Analyze an X-ray now
          </button>
          <button className="btn btn-ghost" style={{ padding: '0.85rem 1.8rem', fontSize: '1rem' }} onClick={onGetStarted}>
            Login / Sign up
          </button>
          <a className="btn btn-ghost" style={{ padding: '0.85rem 1.8rem', fontSize: '1rem' }} href="#features">
            Learn more ↓
          </a>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0 0 2.5rem' }}>
          No account needed to analyze — sign in only if you want your scan history saved.
        </p>

        <div className="stats-grid" style={{ maxWidth: 640, margin: '0 auto' }}>
          {[
            { icon: '🧬', value: '18', label: 'Findings screened', soft: 'var(--accent-soft)', color: 'var(--accent)' },
            { icon: '🔥', value: 'Grad-CAM', label: 'Explainable heatmaps', soft: 'var(--primary-soft)', color: 'var(--primary)' },
            { icon: '🧠', value: '2 models', label: 'Multi-disease + pneumonia', soft: 'var(--success-soft)', color: 'var(--success)' },
          ].map((s) => (
            <div className="stat-card" key={s.label}>
              <div className="stat-icon" style={{ background: s.soft, color: s.color }}>{s.icon}</div>
              <div>
                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div id="features" className="container" style={{ maxWidth: 1100 }}>
        <h2 style={{ textAlign: 'center', fontSize: '1.8rem', fontWeight: 800, margin: '1rem 0 2rem' }}>
          What MediScan AI does
        </h2>
        <div className="stats-grid">
          {[
            { icon: '🧬', title: 'Multi-disease screening', desc: 'A pretrained DenseNet-121 (TorchXRayVision) estimates the probability of 18 findings including effusion, cardiomegaly, edema, and nodules.' },
            { icon: '🫁', title: 'Dedicated pneumonia model', desc: 'A separate specialist model provides a focused second opinion on pneumonia for every scan.' },
            { icon: '🔥', title: 'Explainable results', desc: 'Grad-CAM heatmaps highlight the regions that most influenced each prediction.' },
            { icon: '📄', title: 'PDF reports', desc: 'Export a clean, shareable report of the findings and recommendation for your records.' },
            { icon: '📊', title: 'History & dashboard', desc: 'Track past scans, add clinical notes, and see which findings appear most often.' },
            { icon: '🌗', title: 'Light & dark modes', desc: 'A responsive interface that works across desktop, tablet, and mobile, day or night.' },
          ].map((f) => (
            <div className="card" key={f.title}>
              <div style={{ fontSize: '1.8rem', marginBottom: '0.6rem' }}>{f.icon}</div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 0.4rem' }}>{f.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="container" style={{ maxWidth: 760 }}>
        <div className="disclaimer-bar">
          <span style={{ fontSize: '1.1rem' }}>⚠️</span>
          <span>
            <strong>Important.</strong> This tool is for educational and research purposes only. It
            is not a medical device, has not been clinically validated, and must never be used as a
            substitute for diagnosis by a qualified healthcare professional.
          </span>
        </div>
      </div>

      <footer className="app-footer" style={{ paddingBottom: '2rem' }}>
        <p>🩻 MediScan AI © 2026 · For educational purposes only.</p>
      </footer>
    </div>
  );
}

export default LandingPage;
