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
      .upsert({
        id: user.id,
        full_name: fullName,
        hospital,
        specialization,
      });

    if (error) {
      toast.error('Failed to save profile');
    } else {
      toast.success('Profile updated!');
      onClose();
    }
    setLoading(false);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #1e1b4b, #312e81)',
        border: '1px solid rgba(167,139,250,0.3)',
        borderRadius: '20px',
        padding: '2rem',
        width: '100%',
        maxWidth: '420px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ color: 'white', margin: 0, fontSize: '1.3rem' }}>👤 My Profile</h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              fontSize: '1.5rem',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{
          textAlign: 'center',
          marginBottom: '1.5rem',
        }}>
          <div style={{
            width: '70px',
            height: '70px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #a78bfa, #60a5fa)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2rem',
            margin: '0 auto 0.5rem',
          }}>
            🩺
          </div>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: 0 }}>{user.email}</p>
        </div>

        {[
          { label: 'Full Name', value: fullName, setter: setFullName, placeholder: 'Dr. John Smith' },
          { label: 'Hospital / Clinic', value: hospital, setter: setHospital, placeholder: 'City General Hospital' },
          { label: 'Specialization', value: specialization, setter: setSpecialization, placeholder: 'Radiologist' },
        ].map((field) => (
          <div key={field.label} style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#94a3b8', fontSize: '0.8rem', display: 'block', marginBottom: '0.3rem' }}>
              {field.label}
            </label>
            <input
              type="text"
              placeholder={field.placeholder}
              value={field.value}
              onChange={(e) => field.setter(e.target.value)}
              style={{
                width: '100%',
                padding: '0.7rem 1rem',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.15)',
                background: 'rgba(255,255,255,0.05)',
                color: 'white',
                fontSize: '0.9rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        ))}

        <button
          onClick={handleSave}
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.85rem',
            borderRadius: '12px',
            border: 'none',
            background: 'linear-gradient(90deg, #a78bfa, #60a5fa)',
            color: 'white',
            fontWeight: '700',
            fontSize: '1rem',
            cursor: 'pointer',
            marginTop: '0.5rem',
          }}
        >
          {loading ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </div>
  );
}

export default ProfilePage;