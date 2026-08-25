import React from 'react';

// Aggregate multi-disease history into dashboard metrics.
function computeStats(history) {
  const total = history.length;
  let withFindings = 0;
  let confidenceSum = 0;
  let confidenceCount = 0;
  const conditionCounts = {};

  history.forEach((item) => {
    const data = item.data || {};
    const preds = Array.isArray(data.predictions) ? data.predictions : null;

    let flagged = [];
    if (preds) {
      flagged = preds.filter((p) => p.flagged);
    } else if (data.diagnosis && data.diagnosis !== 'NORMAL') {
      // legacy/binary fallback
      flagged = data.normal === false || data.diagnosis === 'PNEUMONIA'
        ? [{ label: data.diagnosis, confidence: data.confidence || 0 }]
        : [];
    }

    const isNormal = data.normal === true || flagged.length === 0;
    if (!isNormal) withFindings += 1;

    flagged.forEach((p) => {
      conditionCounts[p.label] = (conditionCounts[p.label] || 0) + 1;
    });

    // average confidence of the leading finding (or leading probability)
    const top = flagged.length
      ? flagged[0].confidence
      : (preds && preds[0] ? preds[0].confidence : data.confidence);
    if (typeof top === 'number') {
      confidenceSum += top;
      confidenceCount += 1;
    }
  });

  const normal = total - withFindings;
  const avgConfidence = confidenceCount ? (confidenceSum / confidenceCount) : 0;

  const distribution = Object.entries(conditionCounts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const maxCount = distribution.reduce((m, d) => Math.max(m, d.count), 0) || 1;

  return { total, withFindings, normal, avgConfidence, distribution, maxCount };
}

function Dashboard({ history }) {
  const { total, withFindings, normal, avgConfidence, distribution, maxCount } =
    computeStats(history);

  const stats = [
    {
      label: 'Total scans',
      value: total,
      icon: '📊',
      color: 'var(--accent)',
      soft: 'var(--accent-soft)',
    },
    {
      label: 'Scans with findings',
      value: withFindings,
      icon: '⚠️',
      color: 'var(--danger)',
      soft: 'var(--danger-soft)',
    },
    {
      label: 'No significant findings',
      value: normal,
      icon: '✅',
      color: 'var(--success)',
      soft: 'var(--success-soft)',
    },
    {
      label: 'Avg leading confidence',
      value: `${avgConfidence.toFixed(1)}%`,
      icon: '🎯',
      color: 'var(--primary)',
      soft: 'var(--primary-soft)',
    },
  ];

  return (
    <>
      <div className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">📈 Overview</h2>
            <p className="card-subtitle">Summary across your saved scans</p>
          </div>
        </div>

        {total === 0 ? (
          <div className="empty-state">
            <div className="es-emoji">🩻</div>
            <p className="es-title">No scans yet</p>
            <p className="es-sub">Head to “Analyze” to upload your first chest X-ray.</p>
          </div>
        ) : (
          <div className="stats-grid">
            {stats.map((s) => (
              <div className="stat-card" key={s.label}>
                <div className="stat-icon" style={{ background: s.soft, color: s.color }}>
                  {s.icon}
                </div>
                <div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {distribution.length > 0 && (
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">🧬 Most frequent findings</h2>
              <p className="card-subtitle">How often each condition was flagged</p>
            </div>
          </div>
          <div className="dist-list">
            {distribution.map((d) => (
              <div className="dist-row" key={d.label}>
                <span className="dist-name" title={d.label}>{d.label}</span>
                <div className="dist-track">
                  <div className="dist-fill" style={{ width: `${(d.count / maxCount) * 100}%` }} />
                </div>
                <span className="dist-count">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default Dashboard;
