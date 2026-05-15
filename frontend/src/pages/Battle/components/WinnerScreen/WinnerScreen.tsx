import React from 'react';

interface WinnerScreenProps {
  winnerName: string;
  winnerAvatar?: string;
  isDraw?: boolean;
  onRematch?: () => void;
  onGoHome?: () => void;
}

export const WinnerScreen: React.FC<WinnerScreenProps> = ({
  winnerName,
  winnerAvatar,
  isDraw = false,
  onRematch,
  onGoHome,
}) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-6 inset-0 absolute z-50">
      <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl text-center max-w-md w-full border border-gray-700">
        
        {isDraw ? (
          <h1 className="text-4xl font-bold text-yellow-400 mb-6">It's a Draw!</h1>
        ) : (
          <>
            <h1 className="text-4xl font-bold text-green-400 mb-2">Winner!</h1>
            
            {winnerAvatar && (
              <img 
                src={winnerAvatar} 
                alt={winnerName} 
                className="w-24 h-24 rounded-full mx-auto my-6 border-4 border-green-500 shadow-lg object-cover"
              />
            )}
            
            <h2 className="text-2xl font-bold text-white mb-6">{winnerName} takes the crown!</h2>
          </>
        )}
        
        <div className="flex flex-col gap-4 mt-8">
          <button 
            onClick={onRematch}
            className="w-full py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200"
          >
            Rematch
          </button>
          
          <button 
            onClick={onGoHome}
            className="w-full py-3 px-6 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors duration-200"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};