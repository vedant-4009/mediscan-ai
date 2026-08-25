import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import toast from 'react-hot-toast';

// Derive a concise headline for a saved scan across old/new result shapes.
function summarize(data) {
  if (!data) return { label: 'Unknown', findings: false, confidence: null };
  const preds = Array.isArray(data.predictions) ? data.predictions : null;

  if (preds) {
    const flagged = preds.filter((p) => p.flagged);
    if (data.normal === true || flagged.length === 0) {
      return { label: 'No significant findings', findings: false, confidence: null };
    }
    const primary = data.primary || flagged[0];
    const extra = flagged.length > 1 ? ` +${flagged.length - 1}` : '';
    return {
      label: `${primary.label}${extra}`,
      findings: true,
      confidence: primary.confidence,
    };
  }

  // legacy binary shape
  const isPneumonia = data.diagnosis === 'PNEUMONIA';
  return {
    label: isPneumonia ? 'Pneumonia' : 'Normal',
    findings: isPneumonia,
    confidence: data.confidence,
  };
}

function formatDate(item) {
  const raw = item.createdAt || item.created_at;
  if (!raw) return null;
  try {
    return new Date(raw).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch (e) {
    return null;
  }
}

function HistoryPanel({ history, onSelect, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [noteText, setNoteText] = useState('');

  const handleDelete = async (item, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this scan from your history?')) return;

    if (item.scanId) {
      const { error } = await supabase.from('scans').delete().eq('id', item.scanId);
      if (error) {
        toast.error('Delete failed');
        return;
      }
    }
    onDelete(item.id);
    toast.success('Scan deleted');
  };

  const startEditingNote = (item, e) => {
    e.stopPropagation();
    setEditingId(item.id);
    setNoteText(item.notes || '');
  };

  const saveNote = async (item, e) => {
    e.stopPropagation();
    if (item.scanId) {
      const { error } = await supabase
        .from('scans')
        .update({ notes: noteText })
        .eq('id', item.scanId);
      if (error) {
        toast.error('Failed to save note');
        return;
      }
    }
    item.notes = noteText;
    setEditingId(null);
    toast.success('Note saved');
  };

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">🗂️ Scan History</h2>
          <p className="card-subtitle">{history.length} saved scan{history.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="empty-state">
          <div className="es-emoji">📭</div>
          <p className="es-title">No scans saved yet</p>
          <p className="es-sub">Analyzed X-rays will appear here for quick review.</p>
        </div>
      ) : (
        <div className="history-list">
          {history.map((item) => {
            const summary = summarize(item.data);
            const date = formatDate(item);
            return (
              <div key={item.id}>
                <div className="history-item" onClick={() => onSelect(item)}>
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="scan thumbnail" className="history-thumb" />
                  ) : (
                    <div className="history-thumb-ph">🫁</div>
                  )}

                  <div className="history-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className={`badge ${summary.findings ? 'badge-danger' : 'badge-safe'}`}>
                        {summary.findings ? '⚠️' : '✅'} {summary.label}
                      </span>
                      {typeof summary.confidence === 'number' && (
                        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)' }}>
                          {Number(summary.confidence).toFixed(0)}%
                        </span>
                      )}
                    </div>
                    <span className="history-meta">
                      {item.patientName ? `👤 ${item.patientName}` : 'No reference'}
                      {date ? ` · ${date}` : ''}
                    </span>
                  </div>

                  <button
                    className="icon-btn"
                    onClick={(e) => startEditingNote(item, e)}
                    title="Add or edit note"
                  >
                    📝
                  </button>
                  <button
                    className="icon-btn"
                    onClick={(e) => handleDelete(item, e)}
                    title="Delete scan"
                    style={{ color: 'var(--danger)' }}
                  >
                    🗑️
                  </button>
                </div>

                {item.notes && editingId !== item.id && (
                  <p className="history-note">📝 {item.notes}</p>
                )}

                {editingId === item.id && (
                  <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
                    <input
                      className="input"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      placeholder="Clinical note…"
                      style={{ flex: 1, padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}
                    />
                    <button className="btn btn-primary" onClick={(e) => saveNote(item, e)}>
                      Save
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default HistoryPanel;
