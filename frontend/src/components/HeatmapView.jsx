import React from 'react';

function HeatmapView({ original, heatmap, label }) {
  if (!heatmap) return null;
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">🔥 Explainability — Grad-CAM</h2>
          <p className="card-subtitle">
            {label
              ? `Regions that most influenced the "${label}" prediction`
              : 'Regions that most influenced the model'}
          </p>
        </div>
      </div>

      <div className="heatmap-grid">
        {original && (
          <div className="heatmap-box">
            <p className="heatmap-cap">Original X-ray</p>
            <img src={original} alt="Original X-ray" className="heatmap-img" />
          </div>
        )}
        <div className="heatmap-box">
          <p className="heatmap-cap">Model attention</p>
          <img
            src={`data:image/jpeg;base64,${heatmap}`}
            alt="Grad-CAM heatmap"
            className="heatmap-img"
          />
        </div>
      </div>

      <div className="heatmap-legend">
        <span>low</span>
        <span className="legend-bar" />
        <span>high</span>
        <span style={{ marginLeft: '0.5rem' }}>influence on the prediction</span>
      </div>
    </div>
  );
}

export default HeatmapView;
