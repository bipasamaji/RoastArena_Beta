// components/HeroSection/HeroSection.tsx
import React from 'react';
import HeroTitle from './HeroTitle';
import CTAButton from './CTAButton';
import WatchLink from './WatchLink';
import './HeroSection.css';

const HeroSection: React.FC = () => {
  return (
    <section className="hero-section">
      <HeroTitle />
      <p className="hero-subtitle">
        WORDS ONLY. NO CONSEQUENCES.
      </p>
      <CTAButton />
      <p className="hero-info">ANONYMOUS. LIVE. NO ACCOUNTS.</p>
      <WatchLink />
    </section>
  );
};

export default HeroSection;