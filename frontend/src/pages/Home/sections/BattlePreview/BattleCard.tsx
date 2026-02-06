// components/BattleCard/BattleCard.tsx
import React, { useState, useEffect } from 'react';
import BattleHeader from './BattleHeader';
import BattleStats from './BattleStats';
import RevealButton from './RevealButton';
import BattleFooter from './BattleFooter';
import './BattleCard.css';

const BattleCard: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState(72); // seconds
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(prev => prev > 0 ? prev - 1 : 0);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="battle-card">
      <BattleHeader timeLeft={timeLeft} />
      <BattleStats battlesNow={125} watching={4799} />
      <RevealButton isRevealed={isRevealed} onReveal={() => setIsRevealed(!isRevealed)} />
      <BattleFooter spectators={50} round={3} totalRounds={5} />
    </div>
  );
};

export default BattleCard;