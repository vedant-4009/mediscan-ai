import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import ThemeToggle from './ThemeToggle';

function Auth({ onLogin, onBack, onSkip }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [hospital, setHospital] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  const NETWORK_HINT =
    "Can't reach the authentication server. If this project is on Supabase's free " +
    'plan it may have been paused for inactivity — open your Supabase dashboard and ' +
    'restore the project. You can also continue without an account.';

  const isNetworkError = (msg) =>
    /failed to fetch|networkerror|load failed|fetch failed|timeout/i.test(msg || '');

  const handleSubmit = async () => {
    setLoading(true);
    setMessage('');
    setError(false);

    try {
      if (isLogin) {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
          setMessage(isNetworkError(err.message) ? NETWORK_HINT : err.message);
          setError(true);
        } else {
          onLogin(data.user);
        }
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (err) {
          setMessage(isNetworkError(err.message) ? NETWORK_HINT : err.message);
          setError(true);
        } else {
          if (data.user) {
            try {
              await supabase.from('profiles').upsert({
                id: data.user.id,
                full_name: fullName,
                hospital,
                specialization,
              });
            } catch (_e) {
              // Profile row is a nice-to-have; the account itself was created.
            }
          }
          setMessage('Account created! You can now log in.');
          setIsLogin(true);
        }
      }
    } catch (e) {
      setMessage(isNetworkError(e?.message) ? NETWORK_HINT : (e?.message || 'Something went wrong.'));
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="app-bg"
      style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1rem' }}
    >
      <div style={{ position: 'fixed', top: '1rem', right: '1rem' }}>
        <ThemeToggle />
      </div>

      <div className="card" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: '1.4rem' }}>
          <div className="brand-logo" style={{ margin: '0 auto 0.6rem', width: 48, height: 48, fontSize: '1.5rem' }}>
            🩻
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>MediScan AI</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0.3rem 0 0' }}>
            Multi-disease chest X-ray analysis
          </p>
        </div>

        <div className="nav-tabs" style={{ width: '100%', marginBottom: '1.25rem' }}>
          <button
            className={`nav-tab${isLogin ? ' active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => { setIsLogin(true); setMessage(''); }}
          >
            Login
          </button>
          <button
            className={`nav-tab${!isLogin ? ' active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => { setIsLogin(false); setMessage(''); }}
          >
            Sign up
          </button>
        </div>

        {!isLogin && (
          <>
            <div className="field">
              <label className="label">Full name</label>
              <input className="input" placeholder="Dr. Jane Smith" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="field">
              <label className="label">Hospital / clinic</label>
              <input className="input" placeholder="City General Hospital" value={hospital} onChange={(e) => setHospital(e.target.value)} />
            </div>
            <div className="field">
              <label className="label">Specialization</label>
              <input className="input" placeholder="Radiologist" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
            </div>
          </>
        )}

        <div className="field">
          <label className="label">Email</label>
          <input className="input" type="email" placeholder="you@hospital.org" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label className="label">Password</label>
          <input className="input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        {message && (
          <div className={error ? 'error-text' : 'recommendation'} style={{ marginTop: 0, marginBottom: '0.9rem' }}>
            {message}
          </div>
        )}

        <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleSubmit} disabled={loading}>
          {loading ? 'Please wait…' : isLogin ? 'Login' : 'Create account'}
        </button>

        {onSkip && (
          <button className="btn btn-ghost" style={{ width: '100%', marginTop: '0.6rem' }} onClick={onSkip}>
            Continue without an account →
          </button>
        )}

        {onBack && (
          <button className="btn btn-ghost" style={{ width: '100%', marginTop: '0.6rem' }} onClick={onBack}>
            ← Back to home
          </button>
        )}
      </div>
    </div>
  );
}

export default Auth;
