// components/Header/WatcherCount.tsx
import React, { useState, useEffect } from 'react';
import './WatcherCount.css';

interface WatcherCountProps {
  count: number;
}

const WatcherCount: React.FC<WatcherCountProps> = ({ count }) => {
  const [displayCount, setDisplayCount] = useState(count);

  useEffect(() => {
    // Simulate live count fluctuation
    const interval = setInterval(() => {
      const variation = Math.floor(Math.random() * 20) - 10;
      setDisplayCount(prev => Math.max(0, prev + variation));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="watcher-count">
      <div className="watcher-icon">👁️</div>
      <div className="watcher-info">
        <span className="watcher-number">{displayCount.toLocaleString()}</span>
        <span className="watcher-label">WATCHING</span>
      </div>
    </div>
  );
};

export default WatcherCount;