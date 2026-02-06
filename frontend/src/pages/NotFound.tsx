// src/pages/NotFound.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      gap: '2rem',
      textAlign: 'center',
      padding: '2rem'
    }}>
      <h1 style={{
        fontSize: '6rem',
        fontWeight: 900,
        background: 'linear-gradient(135deg, #ef4444 0%, #ec4899 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent'
      }}>
        404
      </h1>
      <p style={{
        fontSize: '1.5rem',
        color: 'rgba(255, 255, 255, 0.7)'
      }}>
        Page Not Found
      </p>
      <button
        onClick={() => navigate('/')}
        style={{
          padding: '1rem 2rem',
          background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
          border: 'none',
          borderRadius: '8px',
          color: '#000',
          fontSize: '1rem',
          fontWeight: 700,
          cursor: 'pointer'
        }}
      >
        Go Home
      </button>
    </div>
  );
};

export default NotFound;