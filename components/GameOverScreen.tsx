
import React, { useState } from 'react';
import { PlayerStats } from '../types';

interface GameOverScreenProps {
  result: { distance: number; coins: number };
  stats: PlayerStats;
  isWin: boolean;
  onRetry: () => void;
  onMenu: () => void;
  onRespawn: () => void;
}

const GameOverScreen: React.FC<GameOverScreenProps> = ({ result, stats, isWin, onRetry, onMenu, onRespawn }) => {
  const [respawnUsed, setRespawnUsed] = useState(false);
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const isNewHighScore = result.distance >= stats.highScore;

  const handleRespawnAd = () => {
    setIsWatchingAd(true);
    // Simulate watching an ad
    setTimeout(() => {
      setIsWatchingAd(false);
      setRespawnUsed(true);
      onRespawn();
    }, 2000);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full bg-black/95 z-50 p-6 text-center">
      <div className={`border-2 p-10 rounded-3xl flex flex-col items-center max-w-sm w-full shadow-2xl ${
        isWin ? 'bg-cyan-500/10 border-cyan-500 shadow-cyan-500/20' : 'bg-red-500/10 border-red-500 shadow-red-500/20'
      }`}>
        <h2 className={`text-4xl font-black font-orbitron italic mb-1 uppercase ${
          isWin ? 'text-cyan-400' : 'text-red-500'
        }`}>
          {isWin ? 'YOU WON!' : 'CRASHED'}
        </h2>
        
        <div className="flex flex-col items-center my-8">
          <span className="text-white/40 font-orbitron uppercase text-[9px] tracking-widest mb-1">Final Distance</span>
          <span className="text-white font-orbitron text-5xl font-black">{result.distance}m</span>
          {isNewHighScore && <span className="text-cyan-400 text-[10px] font-orbitron uppercase mt-2 animate-bounce">New Record!</span>}
        </div>

        <div className="flex justify-between w-full mb-8 text-sm">
           <div className="flex flex-col items-start">
             <span className="text-white/40 font-orbitron uppercase text-[10px]">Earned</span>
             <span className="text-yellow-400 font-orbitron">+{result.coins} Coins</span>
           </div>
           <div className="flex flex-col items-end">
             <span className="text-white/40 font-orbitron uppercase text-[10px]">Total</span>
             <span className="text-white font-orbitron">{stats.coins}</span>
           </div>
        </div>

        <div className="flex flex-col gap-3 w-full">
          {!isWin && !respawnUsed && (
            <button 
              disabled={isWatchingAd}
              onClick={handleRespawnAd}
              className="w-full bg-pink-500 text-white font-orbitron font-black text-lg py-4 rounded-xl transition-all shadow-[0_0_15px_rgba(236,72,153,0.5)] active:scale-95 disabled:opacity-50"
            >
              {isWatchingAd ? 'WATCHING...' : 'WATCH AD TO RESPAWN'}
            </button>
          )}

          <button 
            onClick={onRetry}
            className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-orbitron font-black text-lg py-4 rounded-xl transition-all shadow-[0_0_15px_rgba(0,255,255,0.4)] active:scale-95"
          >
            {isWin ? 'NEXT LEVEL' : 'RETRY'}
          </button>
          <button 
            onClick={onMenu}
            className="w-full border border-white/10 text-white/40 hover:text-white font-orbitron font-bold text-md py-3 rounded-xl transition-all active:scale-95"
          >
            MENU
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameOverScreen;
