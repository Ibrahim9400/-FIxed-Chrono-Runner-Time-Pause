
import React from 'react';
import { PlayerStats, GameMode } from '../types';
import { LEVELS } from '../constants';

interface MainMenuProps {
  stats: PlayerStats;
  onStart: (mode: GameMode, level?: number) => void;
  onOpenShop: () => void;
}

const MainMenu: React.FC<MainMenuProps> = ({ stats, onStart, onOpenShop }) => {
  return (
    <div className="flex flex-col items-center justify-center w-full h-full bg-black bg-opacity-90 relative p-6 overflow-y-auto">
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse delay-1000" />

      <h1 className="text-5xl md:text-8xl font-black font-orbitron text-white italic tracking-tighter neon-text-blue mb-1 text-center">
        CHRONO RUNNER
      </h1>
      <h2 className="text-2xl md:text-3xl font-black font-orbitron text-pink-500 italic tracking-widest neon-text-pink mb-10 text-center">
        TIME PAUSE
      </h2>

      <div className="flex flex-col gap-6 w-full max-w-sm z-10">
        <div className="flex flex-col gap-2">
           <h3 className="text-white/40 font-orbitron text-[10px] uppercase tracking-widest text-center mb-2">Select Level</h3>
           <div className="grid grid-cols-5 gap-2">
              {LEVELS.map((_, i) => {
                const isUnlocked = i + 1 <= stats.currentLevel;
                return (
                  <button 
                    key={i}
                    disabled={!isUnlocked}
                    onClick={() => onStart(GameMode.LEVELS, i + 1)}
                    className={`aspect-square rounded-lg font-orbitron font-bold text-sm transition-all border ${
                      isUnlocked ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400 hover:bg-cyan-500/30 active:scale-95' : 'bg-white/5 border-white/10 text-white/10'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
           </div>
        </div>

        <button 
          onClick={() => onStart(GameMode.ENDLESS)}
          className="bg-transparent border-2 border-pink-500 text-pink-500 hover:bg-pink-500/10 font-orbitron font-bold text-xl py-4 rounded-2xl transition-all neon-border active:scale-95"
        >
          ENDLESS RUN
        </button>

        <button 
          onClick={onOpenShop}
          className="bg-yellow-500/10 border border-yellow-500/50 text-yellow-500 font-orbitron font-bold text-lg py-3 rounded-2xl active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span className="w-3 h-3 bg-yellow-500 rounded-full" /> SKIN SHOP ({stats.coins})
        </button>
      </div>

      <div className="mt-8 flex flex-col items-center gap-2">
        <div className="flex items-center gap-3">
          <span className="text-white/40 font-orbitron text-[10px] uppercase">Record:</span>
          <span className="text-cyan-400 font-orbitron font-bold text-lg">{stats.highScore}m</span>
        </div>
      </div>

      <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/10 text-center max-w-xs w-full">
        <h3 className="text-white/60 font-orbitron text-[9px] uppercase mb-3 tracking-widest font-bold font-orbitron">Controls</h3>
        <div className="grid grid-cols-2 gap-4">
           <div className="flex flex-col items-center">
             <span className="text-cyan-400 font-orbitron font-bold text-xs font-orbitron">SPACE</span>
             <span className="text-white/40 text-[8px] uppercase font-orbitron">Jump</span>
           </div>
           <div className="flex flex-col items-center">
             <span className="text-pink-500 font-orbitron font-bold text-xs font-orbitron">SHIFT</span>
             <span className="text-white/40 text-[8px] uppercase font-orbitron">Time Freeze</span>
           </div>
           <div className="col-span-2 mt-2 pt-2 border-t border-white/5">
             <span className="text-white/40 text-[8px] uppercase font-orbitron">Mobile: Left Freeze / Right Jump</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default MainMenu;
