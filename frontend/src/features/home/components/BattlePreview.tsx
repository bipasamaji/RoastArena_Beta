// src/features/home/components/BattlePreview.tsx
import React, { useState, useEffect } from 'react';
import './BattlePreview.css';

const BattlePreview: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="battle-preview">
      <div className="battle-header">
        <div className="battle-status">
          <span className="status-icon">⚔️</span>
          <span className="status-text">BATTLE IN PROGRESS</span>
        </div>
        <div className="battle-timer">
          <span className="timer-icon">⏱️</span>
          <span className="timer-text">{formatTime(timeLeft)}</span>
        </div>
      </div>

      <div className="battle-stats">
        <div className="stat-item">
          <div className="stat-value">125</div>
          <div className="stat-label">BATTLES NOW</div>
        </div>
        <div className="stat-divider"></div>
        <div className="stat-item">
          <div className="stat-value">4.8K</div>
          <div className="stat-label">WATCHING</div>
        </div>
      </div>

      <div className="battle-reveal">
        <button className="reveal-btn">
          <span className="reveal-icon">👆</span>
          <span className="reveal-text">CLICK TO REVEAL</span>
        </button>
        <div className="reveal-hint">↑</div>
      </div>

      <div className="battle-footer">
        <div className="footer-item">
          <div className="footer-label">SPECTATORS</div>
          <div className="footer-value">50</div>
        </div>
        <div className="footer-item">
          <div className="footer-label">ROUND</div>
          <div className="footer-value">3/5</div>
        </div>
      </div>
    </div>
  );
};

export default BattlePreview;