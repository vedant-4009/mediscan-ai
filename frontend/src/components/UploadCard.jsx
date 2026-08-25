import React, { useState, useRef, useEffect } from 'react';
import { predictImage, getHealth } from '../api/mediscan';

const MAX_MB = 15;
// After this long, warn that the backend is probably cold-starting rather
// than broken. Free hosting tiers sleep when idle and take a while to wake.
const SLOW_AFTER_MS = 12000;

function UploadCard({ onResult, onAnalyzingChange }) {
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');
  const [patientName, setPatientName] = useState('');
  const fileInputRef = useRef(null);
  const slowTimerRef = useRef(null);

  // Wake the backend as soon as the page loads. On a free host the server may
  // be asleep, and this buys us the seconds the user spends choosing a file.
  // Deliberately fire-and-forget: a failure here must never surface as an error.
  useEffect(() => {
    getHealth().catch(() => {});
    return () => {
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
    };
  }, []);

  const validate = (file) => {
    if (!file) return 'No file was selected.';
    if (!file.type || !file.type.startsWith('image/')) {
      return 'Unsupported file type. Please upload a PNG or JPG image.';
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return `Image is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is ${MAX_MB} MB.`;
    }
    if (file.size < 1024) {
      return 'This image looks too small to be a valid X-ray.';
    }
    return '';
  };

  const setAnalyzingState = (val) => {
    setAnalyzing(val);
    if (onAnalyzingChange) onAnalyzingChange(val);
  };

  const handleFile = async (file) => {
    setError('');
    const validationError = validate(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const imageUrl = URL.createObjectURL(file);
    setPreview(imageUrl);
    setFileName(file.name);
    setAnalyzingState(true);
    setSlow(false);
    slowTimerRef.current = setTimeout(() => setSlow(true), SLOW_AFTER_MS);

    try {
      const data = await predictImage(file);
      onResult(data, imageUrl, patientName);
    } catch (e) {
      setError(e.message || 'Analysis failed. Please try again.');
      onResult(null, null, null);
    } finally {
      clearTimeout(slowTimerRef.current);
      setSlow(false);
      setAnalyzingState(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
  };

  const reset = () => {
    setPreview(null);
    setFileName('');
    setError('');
    setPatientName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">🩻 Upload Chest X-Ray</h2>
          <p className="card-subtitle">PNG or JPG · frontal chest radiograph works best</p>
        </div>
      </div>

      <div className="field">
        <label className="label" htmlFor="patient-name">Patient reference (optional)</label>
        <input
          id="patient-name"
          className="input"
          type="text"
          placeholder="e.g. Patient #1042 or initials"
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          disabled={analyzing}
        />
      </div>

      <div
        className={`dropzone${dragging ? ' dragging' : ''}${error && !preview ? ' has-error' : ''}`}
        onClick={() => !analyzing && fileInputRef.current && fileInputRef.current.click()}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); if (!analyzing) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        role="button"
        tabIndex={0}
        aria-label="Upload X-ray image"
      >
        {preview ? (
          <img src={preview} alt="X-ray preview" className="preview-img" />
        ) : (
          <>
            <div className="dropzone-emoji">🫁</div>
            <p className="dropzone-title">Drag &amp; drop your X-ray here</p>
            <p className="dropzone-hint">or click to browse — PNG, JPG up to {MAX_MB} MB</p>
          </>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        style={{ display: 'none' }}
      />

      {preview && fileName && (
        <p className="hint" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          📎 <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fileName}</span>
        </p>
      )}

      {analyzing && (
        <>
          <div className="analyzing-row">
            <div className="spinner" />
            <span>Analyzing X-ray across 18 conditions…</span>
          </div>
          <div className="progress"><div className="progress-bar" /></div>
          <p className="hint">
            {slow
              ? '⏳ Still working — the analysis server sleeps when idle on free hosting, ' +
                'so the first request of the day can take up to a minute to wake it and ' +
                'load both models. Later scans are much faster.'
              : 'First analysis after starting the server can take longer while the models load.'}
          </p>
        </>
      )}

      {error && (
        <div className="error-text">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {preview && !analyzing && (
        <button className="btn btn-ghost" style={{ width: '100%', marginTop: '0.85rem' }} onClick={reset}>
          🔄 Upload another X-ray
        </button>
      )}
    </div>
  );
}

export default UploadCard;
