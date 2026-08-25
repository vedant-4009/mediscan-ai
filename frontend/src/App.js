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
import ThemeToggle from './components/ThemeToggle';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'analyze', label: 'Analyze', icon: '🩻' },
  { id: 'history', label: 'History', icon: '🗂️' },
];

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [history, setHistory] = useState([]);
  const [showAuth, setShowAuth] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [view, setView] = useState('analyze');
  // Guest mode: use the app without logging in. Scan history then lives only
  // in memory for the session and is not persisted to Supabase.
  const [guest, setGuest] = useState(false);

  useEffect(() => {
    let active = true;
    // Never let an unreachable Supabase (paused project, offline, etc.) block
    // the whole app on the loading screen — time out after 6s and continue.
    const done = () => { if (active) setLoading(false); };
    const timer = setTimeout(done, 6000);

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        setUser(session?.user ?? null);
      })
      .catch(() => {
        // Auth service unreachable — fall through to the landing page.
      })
      .finally(() => {
        clearTimeout(timer);
        done();
      });

    let subscription;
    try {
      const res = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
      });
      subscription = res.data.subscription;
    } catch (_e) {
      // ignore — auth listener is best-effort
    }

    return () => {
      active = false;
      clearTimeout(timer);
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    const loadHistory = async () => {
      try {
        const { data, error } = await supabase
          .from('scans')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          toast.error('Failed to load scan history');
          return;
        }

      const formatted = data.map((scan) => {
        // The `predictions` column is optional; spread it back if present so
        // the multi-disease result card can fully reconstruct the analysis.
        const extra = scan.predictions && typeof scan.predictions === 'object'
          ? scan.predictions
          : {};
        return {
          id: scan.id,
          scanId: scan.id,
          notes: scan.notes || '',
          patientName: scan.patient_name || '',
          createdAt: scan.created_at,
          imageUrl: null,
          data: {
            diagnosis: scan.diagnosis,
            confidence: scan.confidence,
            recommendation: scan.recommendation,
            heatmap: scan.heatmap,
            ...extra,
          },
        };
      });

      setHistory(formatted);
      } catch (_e) {
        toast.error('Could not reach the history service.');
      }
    };

    loadHistory();
  }, [user]);

  const handleResult = async (data, imageUrl, patientName) => {
    setResult(data ? { ...data, patientName: patientName || '' } : null);
    setOriginalImage(imageUrl);

    if (!data) return;

    // Not logged in: keep the scan in memory so History/Dashboard still work
    // for this session, but don't try to persist it anywhere.
    if (!user) {
      setHistory((prev) => [
        {
          id: `local-${Date.now()}`,
          scanId: null,
          data,
          imageUrl,
          notes: '',
          patientName: patientName || '',
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      return;
    }

    // Compact multi-disease payload for the optional jsonb column.
    const predictionPayload = data.predictions
      ? {
          predictions: data.predictions,
          primary: data.primary,
          normal: data.normal,
          models: data.models,
        }
      : null;

    const baseRow = {
      user_id: user.id,
      diagnosis: data.diagnosis,
      confidence: data.confidence,
      recommendation: data.recommendation,
      heatmap: data.heatmap,
      patient_name: patientName || null,
    };

    // Try to persist with the predictions column; if the column doesn't exist
    // yet (migration not applied), retry without it so nothing breaks.
    let inserted = null;
    let insertError = null;
    try {
      if (predictionPayload) {
        const res = await supabase
          .from('scans')
          .insert({ ...baseRow, predictions: predictionPayload })
          .select()
          .single();
        inserted = res.data;
        insertError = res.error;

        if (insertError && /predictions|column|schema/i.test(insertError.message || '')) {
          const retry = await supabase.from('scans').insert(baseRow).select().single();
          inserted = retry.data;
          insertError = retry.error;
          if (!insertError) {
            toast('Saved. Tip: run the DB migration to store full multi-disease detail.', {
              icon: 'ℹ️',
            });
          }
        }
      } else {
        const res = await supabase.from('scans').insert(baseRow).select().single();
        inserted = res.data;
        insertError = res.error;
      }
    } catch (_e) {
      insertError = { message: 'network' };
    }

    if (insertError) {
      toast.error('Saved locally — could not sync to your account.');
    } else {
      toast.success('Scan saved to history');
    }

    setHistory((prev) => [
      {
        id: inserted?.id || `local-${Date.now()}`,
        scanId: inserted?.id || null,
        data,
        imageUrl,
        notes: '',
        patientName: patientName || '',
        createdAt: inserted?.created_at || new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const loadFromHistory = (item) => {
    setResult(item.data);
    setOriginalImage(item.imageUrl || null);
    setView('analyze');
  };

  const deleteFromHistory = (id) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (_e) {
      // ignore — clearing local state below is what matters
    }
    setUser(null);
    setGuest(false);
    setResult(null);
    setHistory([]);
    setShowAuth(false);
    toast.success('Logged out');
  };

  const toasterOptions = {
    style: {
      background: 'var(--surface)',
      color: 'var(--text)',
      border: '1px solid var(--border)',
      boxShadow: 'var(--shadow)',
    },
  };

  if (loading) {
    return (
      <div className="app-bg" style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner lg" style={{ margin: '0 auto 1rem' }} />
          <span style={{ color: 'var(--text-muted)' }}>Loading MediScan AI…</span>
        </div>
      </div>
    );
  }

  if (!user && !guest && !showAuth) {
    return (
      <>
        <Toaster position="top-right" toastOptions={toasterOptions} />
        <LandingPage
          onGetStarted={() => setShowAuth(true)}
          onTryNow={() => { setGuest(true); setView('analyze'); }}
        />
      </>
    );
  }

  if (!user && showAuth) {
    return (
      <>
        <Toaster position="top-right" toastOptions={toasterOptions} />
        <Auth
          onLogin={(u) => { setUser(u); setGuest(false); setShowAuth(false); }}
          onBack={() => setShowAuth(false)}
          onSkip={() => { setShowAuth(false); setGuest(true); setView('analyze'); }}
        />
      </>
    );
  }

  return (
    <div className="app-bg">
      <Toaster position="top-right" toastOptions={toasterOptions} />

      {showProfile && user && <ProfilePage user={user} onClose={() => setShowProfile(false)} />}

      {/* ---------- Top bar ---------- */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo">🩻</div>
            <div>
              <div className="brand-name">MediScan AI</div>
              <div className="brand-tag">Multi-disease chest X-ray analysis</div>
            </div>
          </div>

          <nav className="nav-tabs">
            {NAV.map((tab) => (
              <button
                key={tab.id}
                className={`nav-tab${view === tab.id ? ' active' : ''}`}
                onClick={() => setView(tab.id)}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="top-actions">
            <ThemeToggle />
            {user ? (
              <>
                <span className="user-chip">{user.email}</span>
                <button className="btn btn-ghost" onClick={() => setShowProfile(true)}>👤 Profile</button>
                <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <span className="user-chip">Guest — history not saved</span>
                <button className="btn btn-primary" onClick={() => setShowAuth(true)}>
                  Login to save
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        {/* ---------- Disclaimer ---------- */}
        <div className="disclaimer-bar">
          <span style={{ fontSize: '1.1rem' }}>⚠️</span>
          <span>
            <strong>Research &amp; educational use only.</strong> MediScan AI is not a medical
            device and does not provide a clinical diagnosis. Predictions are generated by open
            research models and can be wrong. Always consult a qualified radiologist or physician.
          </span>
        </div>

        {/* ---------- Views ---------- */}
        {view === 'dashboard' && (
          <>
            <div className="page-head">
              <h1 className="page-title">Dashboard</h1>
              <p className="page-sub">An overview of the chest X-rays you've analyzed.</p>
            </div>
            <Dashboard history={history} />
          </>
        )}

        {view === 'analyze' && (
          <>
            <div className="page-head">
              <h1 className="page-title">Analyze an X-ray</h1>
              <p className="page-sub">
                Upload a frontal chest radiograph to screen for 18 findings across the lungs, pleura, and heart.
              </p>
            </div>
            <div className="analyze-grid">
              <div>
                <UploadCard onResult={handleResult} onAnalyzingChange={setAnalyzing} />
              </div>
              <div>
                <ResultCard result={result} analyzing={analyzing} />
                {result?.heatmap && !analyzing && (
                  <HeatmapView
                    original={originalImage}
                    heatmap={result.heatmap}
                    label={result.primary?.label}
                  />
                )}
              </div>
            </div>
          </>
        )}

        {view === 'history' && (
          <>
            <div className="page-head">
              <h1 className="page-title">Scan history</h1>
              <p className="page-sub">Revisit past analyses, add clinical notes, or remove records.</p>
            </div>
            {!user && (
              <div className="disclaimer-bar" style={{ marginBottom: '1rem' }}>
                <span style={{ fontSize: '1.1rem' }}>💾</span>
                <span>
                  You're browsing as a guest, so these scans are kept only until you close the tab.{' '}
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '0.15rem 0.5rem', fontSize: '0.85rem' }}
                    onClick={() => setShowAuth(true)}
                  >
                    Log in to save them
                  </button>
                </span>
              </div>
            )}
            <HistoryPanel
              history={history}
              onSelect={loadFromHistory}
              onDelete={deleteFromHistory}
            />
          </>
        )}

        <footer className="app-footer">
          <p>
            🩻 MediScan AI · Multi-disease engine powered by TorchXRayVision (DenseNet-121) with a
            dedicated pneumonia model.
          </p>
          <p>For educational and research purposes only. Not a substitute for professional medical advice.</p>
        </footer>
      </main>
    </div>
  );
}

export default App;
