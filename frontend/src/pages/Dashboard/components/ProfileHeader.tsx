import React from 'react';

interface ProfileHeaderProps {
  alias: string;
  title: string;
  verified: boolean;
  joinDate: string;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ alias, title, verified, joinDate }) => {
  return (
    <div className="flex flex-col md:flex-row items-center gap-6 p-8 bg-gray-900/80 rounded-3xl border border-gray-800 shadow-xl mb-8">
      {/* Avatar Placeholder */}
      <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center text-4xl font-bold text-white shadow-lg border-4 border-gray-800">
        {alias.charAt(0).toUpperCase()}
      </div>

      <div className="flex flex-col items-center md:items-start flex-1">
        <div className="flex items-center gap-2">
          <h1 className="text-4xl text-white font-bold tracking-tight">{alias}</h1>
          {verified && (
            <span className="text-blue-400" title="Verified User">
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-3 mt-2 text-gray-400">
          <span className="px-3 py-1 bg-gray-800 rounded-full text-sm font-medium border border-gray-700">
            🏆 {title || "Newcomer"}
          </span>
          <span className="text-sm">Member since {new Date(joinDate).toLocaleDateString()}</span>
        </div>
      </div>
      
      {/* Quick Action */}
      <div className="mt-4 md:mt-0">
        <button className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition duration-200 shadow-lg shadow-blue-500/20">
          Find Match
        </button>
      </div>
    </div>
  );
};