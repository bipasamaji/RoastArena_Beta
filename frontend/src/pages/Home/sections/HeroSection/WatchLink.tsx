// components/HeroSection/WatchLink.tsx
import React from 'react';
import './WatchLink.css';

const WatchLink: React.FC = () => {
  return (
    <a href="#watch" className="watch-link">
      <span className="watch-arrow">→</span>
      <span className="watch-text">WATCH LIVE ROASTS</span>
    </a>
  );
};

export default WatchLink;