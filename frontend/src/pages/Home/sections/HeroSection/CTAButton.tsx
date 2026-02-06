// components/HeroSection/CTAButton.tsx
import React, { useState } from 'react';
import './CTAButton.css';

const CTAButton: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = () => {
    console.log('Starting a roast!');
    // Add your logic here
  };

  return (
    <button
      className="cta-button"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
    >
      <span className="cta-icon">🔥</span>
      <span className="cta-text">START A ROAST</span>
      {isHovered && <div className="cta-shine"></div>}
    </button>
  );
};

export default CTAButton;