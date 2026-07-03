import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import toast from 'react-hot-toast';

function HistoryPanel({ history, onSelect, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [noteText, setNoteText] = useState('');

  const handleDelete = async (item, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this scan?')) return;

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
    <div className="glass-card history-panel">
      <h2 className="card-title">Scan History</h2>
      {history.length === 0 ? (
        <p className="history-empty">No scans yet. Upload an X-ray to begin.</p>
      ) : (
        <div className="history-list">
          {history.map((item) => {
            const isPneumonia = item.data?.diagnosis === 'PNEUMONIA';
            return (
              <div key={item.id} className="history-item-wrapper">
                <div className="history-item" onClick={() => onSelect(item)}>

                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="scan" className="history-thumb" />
                  ) : (
                    <div style={{
                      width: '45px',
                      height: '45px',
                      borderRadius: '8px',
                      background: 'rgba(167,139,250,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.4rem',
                      flexShrink: 0,
                    }}>
                      🫁
                    </div>
                  )}

                  <div className="history-info" style={{ flex: 1 }}>
                    <span className={`history-badge ${isPneumonia ? 'badge-danger' : 'badge-safe'}`}>
                      {isPneumonia ? 'Pneumonia' : 'Normal'}
                    </span>
                    <span className="history-confidence">{item.data?.confidence}%</span>
                     {item.patientName && (
                      <span style={{ color: '#a78bfa', fontSize: '0.75rem' }}>
                      👤 {item.patientName}
                    </span>
                  )}
                  </div>

                  <button
                    onClick={(e) => startEditingNote(item, e)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      marginRight: '0.3rem',
                    }}
                    title="Add note"
                  >
                    📝
                  </button>
                  <button
                    onClick={(e) => handleDelete(item, e)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      color: '#f87171',
                    }}
                    title="Delete scan"
                  >
                    🗑️
                  </button>
                </div>

                {item.notes && editingId !== item.id && (
                  <p style={{
                    color: '#94a3b8',
                    fontSize: '0.8rem',
                    margin: '0.3rem 0 0 0.5rem',
                    fontStyle: 'italic',
                  }}>
                    📝 {item.notes}
                  </p>
                )}

                {editingId === item.id && (
                  <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
                    <input
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Doctor note..."
                      style={{
                        flex: 1,
                        padding: '0.4rem 0.6rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.15)',
                        background: 'rgba(255,255,255,0.05)',
                        color: 'white',
                        fontSize: '0.8rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      onClick={(e) => saveNote(item, e)}
                      style={{
                        padding: '0.4rem 0.8rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
                        color: 'white',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}
                    >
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