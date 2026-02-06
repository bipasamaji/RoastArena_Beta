// components/Header/Logo.tsx
import React from 'react';
import './Logo.css';

const Logo: React.FC = () => {
  return (
    <div className="logo">
      <h1 className="logo-text">ROAST ARENA</h1>
      <div className="logo-underline"></div>
    </div>
  );
};

export default Logo;