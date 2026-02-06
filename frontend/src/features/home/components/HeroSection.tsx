// src/features/home/components/HeroSection.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import './HeroSection.css';

const HeroSection: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className="hero-section">
      <h1 className="hero-title">
        <span className="hero-title-white">ENTER THE</span>
        <span className="hero-title-gradient">ARENA</span>
      </h1>

      <p className="hero-tagline">WORDS ONLY. NO CONSEQUENCES.</p>

      <button className="hero-cta" onClick={() => navigate('/roast')}>
        <span className="cta-icon">🔥</span>
        <span>START A ROAST</span>
      </button>

      <p className="hero-info">ANONYMOUS. LIVE. NO ACCOUNTS.</p>

      <a href="/live" className="hero-link">
        <span className="link-arrow">→</span>
        <span>WATCH LIVE ROASTS</span>
      </a>
    </section>
  );
};

export default HeroSection;