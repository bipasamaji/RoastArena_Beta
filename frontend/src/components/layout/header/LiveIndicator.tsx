// components/Header/LiveIndicator.tsx
import React from 'react';
import './LiveIndicator.css';

const LiveIndicator: React.FC = () => {
  return (
    <div className="live-indicator">
      <div className="live-dot"></div>
      <span className="live-text">LIVE</span>
    </div>
  );
};

export default LiveIndicator;