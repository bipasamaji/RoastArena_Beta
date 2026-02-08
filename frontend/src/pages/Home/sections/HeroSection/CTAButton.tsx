// components/HeroSection/CTAButton.tsx
import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";

import './CTAButton.css';

const CTAButton: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();

  const handleClick = () => {
    navigate("/login");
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