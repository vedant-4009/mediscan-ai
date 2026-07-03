import React, { useState, useEffect } from 'react';
import './App.css';
import { supabase } from './supabaseClient';
import toast, { Toaster } from 'react-hot-toast';
import Auth from './components/Auth';
import UploadCard from './components/UploadCard';
import ResultCard from './components/ResultCard';
import HeatmapView from './components/HeatmapView';
import HistoryPanel from './components/HistoryPanel';
import Dashboard from './components/Dashboard';
import LandingPage from './components/LandingPage';
import ProfilePage from './components/ProfilePage';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [history, setHistory] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const loadHistory = async () => {
      const { data, error } = await supabase
        .from('scans')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        toast.error('Failed to load scan history');
        return;
      }

      const formatted = data.map((scan) => ({
        id: scan.id,
        scanId: scan.id,
        notes: scan.notes || '',
        patientName: scan.patient_name || '',
        imageUrl: null,
        data: {
          diagnosis: scan.diagnosis,
          confidence: scan.confidence,
          recommendation: scan.recommendation,
          heatmap: scan.heatmap,
        },
      }));

      setHistory(formatted);
    };

    loadHistory();
  }, [user]);

  const handleResult = async (data, imageUrl, patientName) => {
    setResult(data);
    setOriginalImage(imageUrl);
    if (data && user) {
      const { data: inserted, error } = await supabase
        .from('scans')
        .insert({
          user_id: user.id,
          diagnosis: data.diagnosis,
          confidence: data.confidence,
          recommendation: data.recommendation,
          heatmap: data.heatmap,
          patient_name: patientName || null,
        })
        .select()
        .single();

      if (error) {
        toast.error('Failed to save scan to history');
      } else {
        toast.success('Scan saved to history!');
      }

      setHistory((prev) => [
        { id: inserted?.id, scanId: inserted?.id, data, imageUrl, notes: '', patientName: patientName || '' },
        ...prev,
      ]);
    }
  };

  const loadFromHistory = (item) => {
    setResult(item.data);
    setOriginalImage(item.imageUrl || null);
  };

  const deleteFromHistory = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setResult(null);
    setHistory([]);
    setShowAuth(false);
    toast.success('Logged out successfully');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '1rem',
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid rgba(167,139,250,0.3)',
          borderTop: '4px solid #a78bfa',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <span style={{ color: '#a78bfa', fontSize: '1rem' }}>Loading MediScan AI...</span>
      </div>
    );
  }

  if (!user && !showAuth) {
    return (
      <>
        <Toaster position="top-right" toastOptions={{
          style: {
            background: '#1e1b4b',
            color: '#fff',
            border: '1px solid rgba(167,139,250,0.3)',
          },
        }} />
        <LandingPage onGetStarted={() => setShowAuth(true)} />
      </>
    );
  }

  if (!user && showAuth) {
    return (
      <>
        <Toaster position="top-right" toastOptions={{
          style: {
            background: '#1e1b4b',
            color: '#fff',
            border: '1px solid rgba(167,139,250,0.3)',
          },
        }} />
        <Auth onLogin={setUser} />
      </>
    );
  }

  return (
    <div className="app-bg">
      <Toaster position="top-right" toastOptions={{
        style: {
          background: '#1e1b4b',
          color: '#fff',
          border: '1px solid rgba(167,139,250,0.3)',
        },
      }} />

      {showProfile && (
        <ProfilePage user={user} onClose={() => setShowProfile(false)} />
      )}

      <div className="app-container">
        <header className="app-header">
          <div className="logo-row">
            <span className="logo-icon">🩺</span>
            <h1>MediScan AI</h1>
          </div>
          <p className="subtitle">AI-Powered Medical X-Ray Diagnosis</p>
          <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
              {user.email}
            </span>
            <button
              onClick={() => setShowProfile(true)}
              style={{
                padding: '0.3rem 0.9rem',
                borderRadius: '8px',
                border: '1px solid rgba(167,139,250,0.4)',
                background: 'transparent',
                color: '#a78bfa',
                cursor: 'pointer',
                fontSize: '0.85rem',
              }}
            >
              👤 Profile
            </button>
            <button
              onClick={handleLogout}
              style={{
                padding: '0.3rem 0.9rem',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'transparent',
                color: '#f87171',
                cursor: 'pointer',
                fontSize: '0.85rem',
              }}
            >
              Logout
            </button>
          </div>
        </header>

        <Dashboard history={history} />

        <div className="main-grid">
          <div className="left-col">
            <UploadCard onResult={handleResult} />
            <ResultCard result={result} />
            <HeatmapView original={originalImage} heatmap={result?.heatmap} />
          </div>
          <div className="right-col">
            <HistoryPanel
              history={history}
              onSelect={loadFromHistory}
              onDelete={deleteFromHistory}
            />
          </div>
        </div>

        <footer className="app-footer">
          <p>This tool is for educational purposes only. Always consult a certified radiologist.</p>
        </footer>
      </div>
    </div>
  );
}

export default App;