import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [hospital, setHospital] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async () => {
    setLoading(true);
    setMessage('');

    if (isLogin) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setMessage(error.message);
      else onLogin(data.user);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }
        }
      });
      if (error) {
        setMessage(error.message);
      } else {
        // Save profile
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName,
          hospital,
          specialization,
        });
        setMessage('Account created! You can now log in.');
        setIsLogin(true);
      }
    }
    setLoading(false);
  };

  return (
    <div style={styles.bg}>
      <div style={styles.card}>
        <div style={styles.logoRow}>
          <span style={styles.logoIcon}>🩺</span>
          <h1 style={styles.logoText}>MediScan AI</h1>
        </div>
        <p style={styles.subtitle}>AI-Powered X-Ray Diagnosis Platform</p>

        <div style={styles.tabRow}>
          <button
            style={isLogin ? styles.tabActive : styles.tabInactive}
            onClick={() => setIsLogin(true)}
          >
            Login
          </button>
          <button
            style={!isLogin ? styles.tabActive : styles.tabInactive}
            onClick={() => setIsLogin(false)}
          >
            Sign Up
          </button>
        </div>

        {!isLogin && (
          <>
            <input
              style={styles.input}
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <input
              style={styles.input}
              placeholder="Hospital / Clinic Name"
              value={hospital}
              onChange={(e) => setHospital(e.target.value)}
            />
            <input
              style={styles.input}
              placeholder="Specialization (e.g. Radiologist)"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
          </>
        )}

        <input
          style={styles.input}
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          style={styles.input}
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {message && <p style={styles.message}>{message}</p>}

        <button
          style={styles.btn}
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  bg: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    background: 'rgba(255,255,255,0.07)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '20px',
    padding: '2.5rem',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
  },
  logoRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    marginBottom: '0.3rem',
  },
  logoIcon: { fontSize: '2rem' },
  logoText: {
    fontSize: '2rem',
    fontWeight: '800',
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    color: '#94a3b8',
    textAlign: 'center',
    fontSize: '0.9rem',
    marginBottom: '1.8rem',
  },
  tabRow: {
    display: 'flex',
    marginBottom: '1.5rem',
    borderRadius: '10px',
    overflow: 'hidden',
    border: '1px solid rgba(255,255,255,0.1)',
  },
  tabActive: {
    flex: 1,
    padding: '0.7rem',
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    color: 'white',
    border: 'none',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
  tabInactive: {
    flex: 1,
    padding: '0.7rem',
    background: 'transparent',
    color: '#94a3b8',
    border: 'none',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '0.95rem',
  },
  input: {
    width: '100%',
    padding: '0.8rem 1rem',
    marginBottom: '1rem',
    borderRadius: '10px',
    border: '1px solid rgba(255,255,255,0.15)',
    background: 'rgba(255,255,255,0.05)',
    color: 'white',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
  },
  message: {
    color: '#f87171',
    fontSize: '0.85rem',
    marginBottom: '0.8rem',
    textAlign: 'center',
  },
  btn: {
    width: '100%',
    padding: '0.9rem',
    borderRadius: '12px',
    border: 'none',
    background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
    color: 'white',
    fontWeight: '700',
    fontSize: '1rem',
    cursor: 'pointer',
    marginTop: '0.5rem',
  },
};

export default Auth;