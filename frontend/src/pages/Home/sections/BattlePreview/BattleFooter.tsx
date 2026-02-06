// components/BattleCard/BattleFooter.tsx
import React from 'react';
import './BattleFooter.css';

interface BattleFooterProps {
  spectators: number;
  round: number;
  totalRounds: number;
}

const BattleFooter: React.FC<BattleFooterProps> = ({ spectators, round, totalRounds }) => {
  return (
    <div className="battle-footer">
      <div className="footer-item">
        <div className="footer-label">SPECTATORS</div>
        <div className="footer-value">{spectators}</div>
      </div>
      <div className="footer-item">
        <div className="footer-label">ROUND</div>
        <div className="footer-value">{round}/{totalRounds}</div>
      </div>
    </div>
  );
};

export default BattleFooter;