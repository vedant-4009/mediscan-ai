import React from 'react';

function LandingPage({ onGetStarted }) {
  return (
    <div style={styles.bg}>
      <nav style={styles.nav}>
        <div style={styles.navLogo}>
          <span style={{ fontSize: '1.5rem' }}>🩺</span>
          <span style={styles.navLogoText}>MediScan AI</span>
        </div>
        <button style={styles.navBtn} onClick={onGetStarted}>
          Login / Sign Up
        </button>
      </nav>

      <div style={styles.hero}>
        <div style={styles.badge}>🔬 AI-Powered Medical Diagnosis</div>
        <h1 style={styles.heroTitle}>
          Detect Pneumonia<br />
          <span style={styles.heroGradient}>Instantly with AI</span>
        </h1>
        <p style={styles.heroSubtitle}>
          Upload a chest X-ray and get accurate diagnosis results in seconds.
          Built for doctors, radiologists, and medical professionals.
        </p>
        <div style={styles.btnRow}>
          <button style={styles.primaryBtn} onClick={onGetStarted}>
             Get Started Free
          </button>
          <a href="#features" style={styles.secondaryBtn}>
            Learn More ↓
          </a>
        </div>

        <div style={styles.statsRow}>
          <div style={styles.statItem}>
            <span style={styles.statNum}>95%+</span>
            <span style={styles.statLabel}>Accuracy</span>
          </div>
          <div style={styles.statDivider} />
          <div style={styles.statItem}>
            <span style={styles.statNum}>&lt;3s</span>
            <span style={styles.statLabel}>Diagnosis Time</span>
          </div>
          <div style={styles.statDivider} />
          <div style={styles.statItem}>
            <span style={styles.statNum}>100%</span>
            <span style={styles.statLabel}>Free to Use</span>
          </div>
        </div>
      </div>

      <div id="features" style={styles.featuresSection}>
        <h2 style={styles.sectionTitle}>Why MediScan AI?</h2>
        <div style={styles.featuresGrid}>
          {[
            { icon: '⚡', title: 'Instant Results', desc: 'AI analyzes chest X-rays in under 3 seconds with high accuracy.' },
            { icon: '🔒', title: 'Secure & Private', desc: 'Your patient data is protected with enterprise-grade security.' },
            { icon: '📄', title: 'PDF Reports', desc: 'Download professional diagnosis reports for your records.' },
            { icon: '📊', title: 'Dashboard Analytics', desc: 'Track scan history, statistics, and patient trends easily.' },
            { icon: '🩺', title: 'Doctor Notes', desc: 'Add clinical observations to every scan for better documentation.' },
            { icon: '🌐', title: 'Access Anywhere', desc: 'Web-based platform — works on any device, anytime.' },
          ].map((f) => (
            <div key={f.title} style={styles.featureCard}>
              <div style={styles.featureIcon}>{f.icon}</div>
              <h3 style={styles.featureTitle}>{f.title}</h3>
              <p style={styles.featureDesc}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={styles.ctaSection}>
        <h2 style={styles.ctaTitle}>Ready to revolutionize your diagnosis workflow ?</h2>
        <p style={styles.ctaSubtitle}>Join doctors and radiologists using MediScan AI today.</p>
        <button style={styles.primaryBtn} onClick={onGetStarted}>
           Get Started Now — It's Free
        </button>
      </div>

      <footer style={styles.footer}>
        <span>🩺 MediScan AI © 2026</span>
        <span style={{ color: '#64748b', fontSize: '0.8rem' }}>
          For educational purposes only. Not a substitute for professional medical advice.
        </span>
      </footer>
    </div>
  );
}

const styles = {
  bg: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
    color: 'white',
    fontFamily: "'Segoe UI', sans-serif",
  },
  nav: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.2rem 3rem',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    position: 'sticky',
    top: 0,
    background: 'rgba(15,12,41,0.85)',
    backdropFilter: 'blur(10px)',
    zIndex: 100,
  },
  navLogo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  navLogoText: {
    fontSize: '1.3rem',
    fontWeight: '800',
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  navBtn: {
    padding: '0.5rem 1.2rem',
    borderRadius: '10px',
    border: '1px solid rgba(167,139,250,0.4)',
    background: 'transparent',
    color: '#a78bfa',
    cursor: 'pointer',
    fontSize: '0.9rem',
    fontWeight: '600',
  },
  hero: {
    textAlign: 'center',
    padding: '5rem 2rem 4rem',
    maxWidth: '800px',
    margin: '0 auto',
  },
  badge: {
    display: 'inline-block',
    padding: '0.4rem 1rem',
    borderRadius: '20px',
    background: 'rgba(167,139,250,0.15)',
    border: '1px solid rgba(167,139,250,0.3)',
    color: '#a78bfa',
    fontSize: '0.85rem',
    fontWeight: '600',
    marginBottom: '1.5rem',
  },
  heroTitle: {
    fontSize: '3.5rem',
    fontWeight: '800',
    lineHeight: 1.2,
    margin: '0 0 1.2rem',
  },
  heroGradient: {
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroSubtitle: {
    color: '#94a3b8',
    fontSize: '1.1rem',
    lineHeight: 1.7,
    marginBottom: '2rem',
  },
  btnRow: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginBottom: '3rem',
  },
  primaryBtn: {
    padding: '0.9rem 2rem',
    borderRadius: '12px',
    border: 'none',
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    color: 'white',
    fontWeight: '700',
    fontSize: '1rem',
    cursor: 'pointer',
  },
  secondaryBtn: {
    padding: '0.9rem 2rem',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.2)',
    background: 'transparent',
    color: '#e2e8f0',
    fontWeight: '600',
    fontSize: '1rem',
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
  },
  statsRow: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '2rem',
    padding: '1.5rem',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.1)',
  },
  statItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.2rem',
  },
  statNum: {
    fontSize: '1.8rem',
    fontWeight: '800',
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: '0.85rem',
  },
  statDivider: {
    width: '1px',
    height: '40px',
    background: 'rgba(255,255,255,0.15)',
  },
  featuresSection: {
    padding: '4rem 2rem',
    maxWidth: '1100px',
    margin: '0 auto',
  },
  sectionTitle: {
    textAlign: 'center',
    fontSize: '2rem',
    fontWeight: '700',
    marginBottom: '2.5rem',
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '1.5rem',
  },
  featureCard: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '16px',
    padding: '1.8rem',
    transition: 'transform 0.2s',
  },
  featureIcon: {
    fontSize: '2rem',
    marginBottom: '0.8rem',
  },
  featureTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    marginBottom: '0.5rem',
    color: '#e2e8f0',
  },
  featureDesc: {
    color: '#94a3b8',
    fontSize: '0.9rem',
    lineHeight: 1.6,
    margin: 0,
  },
  ctaSection: {
    textAlign: 'center',
    padding: '4rem 2rem',
    background: 'rgba(167,139,250,0.08)',
    borderTop: '1px solid rgba(167,139,250,0.15)',
    borderBottom: '1px solid rgba(167,139,250,0.15)',
  },
  ctaTitle: {
    fontSize: '2rem',
    fontWeight: '700',
    marginBottom: '0.8rem',
  },
  ctaSubtitle: {
    color: '#94a3b8',
    marginBottom: '2rem',
  },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.5rem 3rem',
    color: '#64748b',
    fontSize: '0.85rem',
    flexWrap: 'wrap',
    gap: '0.5rem',
  },
};

export default LandingPage;