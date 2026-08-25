import React, { useState } from 'react';
import jsPDF from 'jspdf';
import toast from 'react-hot-toast';

function confClass(pct) {
  if (pct >= 70) return 'f-high';
  if (pct >= 40) return 'f-mid';
  return 'f-low';
}

function ResultCard({ result, analyzing }) {
  const [showAll, setShowAll] = useState(false);

  if (analyzing) {
    return (
      <div className="card">
        <h2 className="card-title">🔬 Analysis</h2>
        <div className="empty-state">
          <div className="spinner lg" style={{ margin: '0 auto 1rem' }} />
          <p className="es-title">Running multi-disease analysis…</p>
          <p className="es-sub">Comparing the image against 18 chest conditions.</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="card">
        <h2 className="card-title">🔬 Analysis</h2>
        <div className="empty-state">
          <div className="es-emoji">📋</div>
          <p className="es-title">No analysis yet</p>
          <p className="es-sub">Upload a chest X-ray to see detected conditions and confidence scores here.</p>
        </div>
      </div>
    );
  }

  // ---- normalise result (works for live results and reconstructed history) ----
  const predictions = Array.isArray(result.predictions) && result.predictions.length
    ? result.predictions
    : [{
        id: result.diagnosis,
        label: result.diagnosis || 'Result',
        confidence: result.confidence || 0,
        flagged: result.normal === false,
        description: '',
      }];

  const flagged = predictions.filter((p) => p.flagged);
  const isNormal = result.normal === true || flagged.length === 0;
  const topConf = flagged.length ? flagged[0].confidence : (predictions[0]?.confidence || 0);

  let severity = 'sev-normal';
  let bannerEmoji = '✅';
  let bannerTitle = 'No significant findings';
  let bannerSub = 'No conditions crossed the detection threshold.';
  if (!isNormal) {
    if (topConf >= 70) {
      severity = 'sev-high';
      bannerEmoji = '⚠️';
      bannerTitle = 'Findings detected';
    } else {
      severity = 'sev-low';
      bannerEmoji = '🔎';
      bannerTitle = 'Possible findings';
    }
    const primaryLabel = (result.primary && result.primary.label) || flagged[0].label;
    bannerSub = `${flagged.length} condition${flagged.length > 1 ? 's' : ''} flagged · primary: ${primaryLabel}`;
  }

  const pneumonia = result.models && result.models.pneumoniaSpecialist;
  const qualityWarnings = (result.quality && result.quality.warnings) || [];

  const collapsedCount = flagged.length ? flagged.length : Math.min(5, predictions.length);
  const shown = showAll ? predictions : (flagged.length ? flagged : predictions.slice(0, 5));
  const canToggle = predictions.length > collapsedCount;

  const downloadPDF = () => {
    try {
      toast.loading('Generating PDF…', { id: 'pdf' });
      const doc = new jsPDF('p', 'mm', 'a4');
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      let y = 18;

      doc.setFontSize(18);
      doc.setTextColor(13, 148, 136);
      doc.text('MediScan AI — Analysis Report', 14, y);
      y += 7;
      doc.setFontSize(9);
      doc.setTextColor(120, 120, 120);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, y);
      if (result.patientName) {
        doc.text(`Patient: ${result.patientName}`, pageW - 14, y, { align: 'right' });
      }
      y += 8;
      doc.setDrawColor(225, 230, 236);
      doc.line(14, y, pageW - 14, y);
      y += 9;

      doc.setFontSize(13);
      doc.setTextColor(30, 30, 30);
      doc.text(`Summary: ${bannerTitle}`, 14, y);
      y += 6;
      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      doc.splitTextToSize(bannerSub, pageW - 28).forEach((line) => {
        doc.text(line, 14, y);
        y += 5;
      });
      y += 4;

      doc.setFontSize(12);
      doc.setTextColor(30, 30, 30);
      doc.text('Detected conditions (probability)', 14, y);
      y += 6;
      doc.setFontSize(10);
      const rows = predictions.slice(0, 18);
      rows.forEach((p) => {
        if (y > pageH - 30) { doc.addPage(); y = 20; }
        const mark = p.flagged ? '[FLAGGED]' : '';
        doc.setTextColor(p.flagged ? 200 : 110, p.flagged ? 40 : 110, p.flagged ? 40 : 110);
        doc.text(`${p.label}`, 16, y);
        doc.text(`${Number(p.confidence).toFixed(1)}%  ${mark}`, pageW - 16, y, { align: 'right' });
        y += 5.5;
      });
      y += 3;

      if (pneumonia && pneumonia.label) {
        if (y > pageH - 40) { doc.addPage(); y = 20; }
        doc.setTextColor(30, 30, 30);
        doc.setFontSize(11);
        doc.text('Dedicated pneumonia model', 14, y);
        y += 5.5;
        doc.setFontSize(10);
        doc.setTextColor(90, 90, 90);
        doc.text(`${pneumonia.label} (${pneumonia.confidence}% confidence)`, 16, y);
        y += 8;
      }

      if (result.recommendation) {
        if (y > pageH - 40) { doc.addPage(); y = 20; }
        doc.setFontSize(11);
        doc.setTextColor(30, 30, 30);
        doc.text('Recommendation', 14, y);
        y += 5.5;
        doc.setFontSize(10);
        doc.setTextColor(90, 90, 90);
        doc.splitTextToSize(result.recommendation, pageW - 28).forEach((line) => {
          if (y > pageH - 25) { doc.addPage(); y = 20; }
          doc.text(line, 14, y);
          y += 5;
        });
      }

      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      const disclaimer = 'This AI-generated report is for educational and research purposes only. ' +
        'It is not a medical device and must not be used as a substitute for diagnosis by a qualified clinician.';
      doc.splitTextToSize(disclaimer, pageW - 28).forEach((line, i) => {
        doc.text(line, 14, pageH - 14 + i * 4);
      });

      doc.save(`MediScan_Report_${Date.now()}.pdf`);
      toast.success('Report downloaded!', { id: 'pdf' });
    } catch (err) {
      toast.error('Failed to generate PDF', { id: 'pdf' });
    }
  };

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">🔬 Analysis Result</h2>
          {typeof result.elapsedMs === 'number' && (
            <p className="card-subtitle">Completed in {(result.elapsedMs / 1000).toFixed(1)}s</p>
          )}
        </div>
      </div>

      <div className={`finding-banner ${severity}`}>
        <span className="fb-emoji">{bannerEmoji}</span>
        <div>
          <div className="fb-title">{bannerTitle}</div>
          <div className="fb-sub">{bannerSub}</div>
        </div>
      </div>

      {qualityWarnings.length > 0 && (
        <div className="error-text" style={{ marginTop: 0, marginBottom: '1rem' }}>
          <span>🩹</span>
          <span>{qualityWarnings.join(' ')}</span>
        </div>
      )}

      <div className="section-label" style={{ marginBottom: '0.6rem', display: 'block' }}>
        {flagged.length ? 'Flagged conditions' : 'Top considered conditions'}
      </div>
      <div className="conf-list">
        {shown.map((p) => (
          <div className="conf-row" key={p.id || p.label}>
            <div className="conf-top">
              <span className="conf-name">
                {p.label}
                {p.flagged && <span className="badge badge-danger" style={{ marginLeft: '0.5rem' }}>flagged</span>}
                {p.description && <span className="conf-desc">{p.description}</span>}
              </span>
              <span className="conf-pct">{Number(p.confidence).toFixed(1)}%</span>
            </div>
            <div className="conf-track">
              <div
                className={`conf-fill ${confClass(p.confidence)}`}
                style={{ width: `${Math.max(2, Math.min(100, p.confidence))}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {canToggle && (
        <button className="show-all-btn" onClick={() => setShowAll((s) => !s)}>
          {showAll ? 'Show fewer' : `Show all ${predictions.length} conditions`}
        </button>
      )}

      {pneumonia && pneumonia.label && (
        <div className="secondary-opinion">
          <div className="section-label" style={{ display: 'block', marginBottom: '0.35rem' }}>
            Second opinion — dedicated pneumonia model
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span className={`badge ${pneumonia.label === 'PNEUMONIA' ? 'badge-danger' : 'badge-safe'}`}>
              {pneumonia.label === 'PNEUMONIA' ? '⚠️ Pneumonia' : '✅ Normal'}
            </span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {pneumonia.confidence}% confidence
            </span>
          </div>
        </div>
      )}
      {pneumonia && pneumonia.error && (
        <p className="model-note">Pneumonia specialist unavailable ({pneumonia.error}).</p>
      )}

      {result.recommendation && (
        <div className="recommendation">
          <strong style={{ color: 'var(--text)' }}>Recommendation. </strong>
          {result.recommendation}
        </div>
      )}

      {result.models && result.models.multiDisease && (
        <p className="model-note">
          Multi-disease engine: {result.models.multiDisease.name}.
        </p>
      )}

      <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} onClick={downloadPDF}>
        📄 Download PDF report
      </button>
    </div>
  );
}

export default ResultCard;
