// components/HeroSection/HeroTitle.tsx
import React from 'react';
import './HeroTitle.css';

const HeroTitle: React.FC = () => {
  return (
    <h2 className="hero-title">
      <span className="hero-title-line1">ENTER THE</span>
      <span className="hero-title-line2">ARENA</span>
    </h2>
  );
};

export default HeroTitle;