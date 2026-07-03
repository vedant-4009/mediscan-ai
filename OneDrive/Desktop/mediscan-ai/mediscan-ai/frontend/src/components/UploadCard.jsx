import React, { useState, useRef } from 'react';

function UploadCard({ onResult }) {
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [patientName, setPatientName] = useState('');
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;

    const imageUrl = URL.createObjectURL(file);
    setPreview(imageUrl);
    setAnalyzing(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('https://mediscan-ai-backend-xmyf.onrender.com/predict', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      onResult(data, imageUrl, patientName);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleInputChange = (e) => {
    handleFile(e.target.files[0]);
  };

  return (
    <div className="glass-card">
      <h2 className="card-title">Upload X-Ray Image</h2>

      <input
        type="text"
        placeholder="Patient Name (optional)"
        value={patientName}
        onChange={(e) => setPatientName(e.target.value)}
        style={{
          width: '100%',
          padding: '0.7rem 1rem',
          marginBottom: '1rem',
          borderRadius: '10px',
          border: '1px solid rgba(255,255,255,0.15)',
          background: 'rgba(255,255,255,0.05)',
          color: 'white',
          fontSize: '0.9rem',
          outline: 'none',
          boxSizing: 'border-box',
        }}
      />

      <div
        onClick={() => fileInputRef.current.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          border: `2px dashed ${dragging ? '#a78bfa' : 'rgba(255,255,255,0.2)'}`,
          borderRadius: '16px',
          padding: '2.5rem 1rem',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? 'rgba(167,139,250,0.08)' : 'rgba(255,255,255,0.03)',
          transition: 'all 0.2s ease',
          marginBottom: '1rem',
        }}
      >
        {preview ? (
          <img
            src={preview}
            alt="X-Ray Preview"
            style={{
              maxHeight: '220px',
              maxWidth: '100%',
              borderRadius: '10px',
              objectFit: 'contain',
            }}
          />
        ) : (
          <>
            <div style={{ fontSize: '3rem', marginBottom: '0.8rem' }}>🫁</div>
            <p style={{ color: '#a78bfa', fontWeight: '700', fontSize: '1rem', margin: 0 }}>
              Drag & Drop your X-Ray here
            </p>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0.4rem 0 0' }}>
              or click to browse — PNG, JPG supported
            </p>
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

      {analyzing && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.8rem',
          marginTop: '0.5rem',
        }}>
          <div style={{
            width: '22px',
            height: '22px',
            border: '3px solid rgba(167,139,250,0.3)',
            borderTop: '3px solid #a78bfa',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }} />
          <span style={{ color: '#a78bfa', fontWeight: '600' }}>Analyzing X-Ray...</span>
        </div>
      )}

      {preview && !analyzing && (
        <button
          onClick={() => {
            setPreview(null);
            setPatientName('');
          }}
          style={{
            width: '100%',
            marginTop: '0.8rem',
            padding: '0.6rem',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.15)',
            background: 'transparent',
            color: '#94a3b8',
            cursor: 'pointer',
            fontSize: '0.85rem',
          }}
        >
          🔄 Upload New X-Ray
        </button>
      )}
    </div>
  );
}

export default UploadCard;
