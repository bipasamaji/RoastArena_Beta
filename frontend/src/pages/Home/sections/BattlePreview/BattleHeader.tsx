// components/BattleCard/BattleHeader.tsx
import React, { useState, useEffect } from 'react';
import './BattleHeader.css';

interface BattleHeaderProps {
  timeLeft: number;
}

const BattleHeader: React.FC<BattleHeaderProps> = ({ timeLeft: initialTime }) => {
  const [timeLeft, setTimeLeft] = useState(initialTime);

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
    <div className="battle-header">
      <div className="battle-status">
        <div className="battle-icon">⚔️</div>
        <span className="battle-status-text">BATTLE IN PROGRESS</span>
      </div>
      <div className="battle-timer">
        <div className="timer-icon">⏱️</div>
        <span className="timer-text">{formatTime(timeLeft)}</span>
      </div>
    </div>
  );
};

export default BattleHeader;