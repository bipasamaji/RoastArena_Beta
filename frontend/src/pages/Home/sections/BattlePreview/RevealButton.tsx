// components/BattleCard/RevealButton.tsx
import React, { useState } from 'react';
import './RevealButton.css';

interface RevealButtonProps {
  isRevealed: boolean;
  onReveal: () => void;
}

const RevealButton: React.FC<RevealButtonProps> = ({ isRevealed, onReveal }) => {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  const handleClick = (e: React.MouseEvent) => {
    onReveal();
    
    // Create particle effect
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const newParticles = Array.from({ length: 12 }, (_, i) => ({
      id: Date.now() + i,
      x,
      y,
    }));
    
    setParticles(newParticles);
    setTimeout(() => setParticles([]), 1000);
  };

  return (
    <div className="reveal-button-container">
      <button
        className={`reveal-button ${isRevealed ? 'revealed' : ''}`}
        onClick={handleClick}
      >
        <span className="reveal-icon">👆</span>
        <span className="reveal-text">
          {isRevealed ? 'REVEALED!' : 'CLICK TO REVEAL'}
        </span>
        {!isRevealed && <div className="reveal-pulse"></div>}
        {particles.map((particle, index) => (
          <div
            key={particle.id}
            className="reveal-particle"
            style={{
              left: particle.x,
              top: particle.y,
              '--angle': `${(index / 12) * 360}deg`,
            } as React.CSSProperties}
          />
        ))}
      </button>
      {!isRevealed && <div className="reveal-hint">↑</div>}
    </div>
  );
};

export default RevealButton;