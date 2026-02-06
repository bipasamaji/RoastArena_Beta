// components/Header/Header.tsx
import React from 'react';
import Logo from './Logo';
import LiveIndicator from './LiveIndicator';
import WatcherCount from './WatcherCount';
import './Header.css';

const Header: React.FC = () => {
  return (
    <header className="header">
      <Logo />
      <div className="header-right">
        <LiveIndicator />
        <WatcherCount count={4799} />
      </div>
    </header>
  );
};

export default Header;