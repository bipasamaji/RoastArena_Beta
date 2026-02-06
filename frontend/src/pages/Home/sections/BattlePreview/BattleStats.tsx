// components/BattleCard/BattleStats.tsx
import React from 'react';
import './BattleStats.css';

interface BattleStatsProps {
  battlesNow: number;
  watching: number;
}

const BattleStats: React.FC<BattleStatsProps> = ({ battlesNow, watching }) => {
  return (
    <div className="battle-stats">
      <div className="stat-item">
        <div className="stat-value">{battlesNow}</div>
        <div className="stat-label">BATTLES NOW</div>
      </div>
      <div className="stat-divider"></div>
      <div className="stat-item">
        <div className="stat-value">{(watching / 1000).toFixed(1)}K</div>
        <div className="stat-label">WATCHING</div>
      </div>
    </div>
  );
};

export default BattleStats;