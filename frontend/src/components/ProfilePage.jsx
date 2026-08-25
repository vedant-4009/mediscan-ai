import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import toast from 'react-hot-toast';

function ProfilePage({ user, onClose }) {
  const [fullName, setFullName] = useState('');
  const [hospital, setHospital] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        setFullName(data.full_name || '');
        setHospital(data.hospital || '');
        setSpecialization(data.specialization || '');
      }
    };
    loadProfile();
  }, [user]);

  const handleSave = async () => {
    setLoading(true);
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, full_name: fullName, hospital, specialization });

    if (error) toast.error('Failed to save profile');
    else {
      toast.success('Profile updated');
      onClose();
    }
    setLoading(false);
  };

  const fields = [
    { label: 'Full name', value: fullName, setter: setFullName, placeholder: 'Dr. Jane Smith' },
    { label: 'Hospital / clinic', value: hospital, setter: setHospital, placeholder: 'City General Hospital' },
    { label: 'Specialization', value: specialization, setter: setSpecialization, placeholder: 'Radiologist' },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="card-head">
          <h2 className="card-title">👤 My profile</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '1.4rem' }}>
          <div className="brand-logo" style={{ margin: '0 auto 0.5rem', width: 60, height: 60, borderRadius: '50%', fontSize: '1.8rem' }}>
            🩺
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>{user.email}</p>
        </div>

        {fields.map((f) => (
          <div className="field" key={f.label}>
            <label className="label">{f.label}</label>
            <input
              className="input"
              type="text"
              placeholder={f.placeholder}
              value={f.value}
              onChange={(e) => f.setter(e.target.value)}
            />
          </div>
        ))}

        <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} onClick={handleSave} disabled={loading}>
          {loading ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </div>
  );
}

export default ProfilePage;
