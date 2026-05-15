import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  highlight?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, icon, highlight }) => {
  return (
    <div className={`p-6 rounded-2xl shadow-lg border ${highlight ? 'border-blue-500 bg-blue-900/20' : 'border-gray-800 bg-gray-900/50'} flex flex-col items-center justify-center transition-all hover:bg-gray-800`}>
      <div className="flex items-center gap-2 mb-2 text-gray-400 font-medium">
        {icon && <span className="text-xl">{icon}</span>}
        <span className="uppercase text-sm tracking-wider">{label}</span>
      </div>
      <div className={`text-4xl font-bold ${highlight ? 'text-blue-400' : 'text-white'}`}>
        {value}
      </div>
    </div>
  );
};