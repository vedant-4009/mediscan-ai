import React from 'react';

function Dashboard({ history }) {
  const total = history.length;
  const pneumoniaCount = history.filter((item) => item.data?.diagnosis === 'PNEUMONIA').length;
  const normalCount = total - pneumoniaCount;
  const pneumoniaPercent = total > 0 ? ((pneumoniaCount / total) * 100).toFixed(1) : 0;
  const normalPercent = total > 0 ? ((normalCount / total) * 100).toFixed(1) : 0;
  const avgConfidence = total > 0
    ? (history.reduce((sum, item) => sum + (item.data?.confidence || 0), 0) / total).toFixed(1)
    : 0;

  const stats = [
    { label: 'Total Scans', value: total, color: '#a78bfa', icon: '📊' },
    { label: 'Pneumonia Detected', value: `${pneumoniaCount} (${pneumoniaPercent}%)`, color: '#f87171', icon: '⚠️' },
    { label: 'Normal Scans', value: `${normalCount} (${normalPercent}%)`, color: '#4ade80', icon: '✅' },
    { label: 'Avg Confidence', value: `${avgConfidence}%`, color: '#60a5fa', icon: '🎯' },
  ];

  return (
    <div className="glass-card">
      <h2 className="card-title">Dashboard Overview</h2>
      <div className="dashboard-grid">
        {stats.map((stat) => (
          <div key={stat.label} className="dashboard-stat" style={{ borderLeft: `3px solid ${stat.color}` }}>
            <div className="dashboard-stat-icon">{stat.icon}</div>
            <div>
              <div className="dashboard-stat-value" style={{ color: stat.color }}>{stat.value}</div>
              <div className="dashboard-stat-label">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Dashboard;