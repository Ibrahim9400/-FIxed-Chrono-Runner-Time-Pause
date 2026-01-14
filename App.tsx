
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, GameMode, PlayerStats } from './types';
import GameView from './components/GameView';
import MainMenu from './components/MainMenu';
import GameOverScreen from './components/GameOverScreen';
import Shop from './components/Shop';

const STORAGE_KEY = 'CHRONO_RUNNER_STATS_V4';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.ENDLESS);
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [stats, setStats] = useState<PlayerStats>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const defaultStats: PlayerStats = {
      highScore: 0,
      currentLevel: 1,
      coins: 0,
      unlockedSkins: ['default'],
      activeSkin: 'default',
      ownedBoosters: { shield: 0, energy: 0, magnet: 0 }
    };
    try {
      if (saved) {
        const parsed = JSON.parse(saved);
        const mergedBoosters = { ...defaultStats.ownedBoosters, ...parsed.ownedBoosters };
        return { ...defaultStats, ...parsed, ownedBoosters: mergedBoosters };
      }
    } catch (e) {
      console.error("Failed to parse saved stats", e);
    }
    return defaultStats;
  });

  const lastGameResult = useRef<{ distance: number; coins: number }>({ distance: 0, coins: 0 });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  }, [stats]);

  const handleStartGame = (mode: GameMode, levelToStart: number = 1) => {
    console.log("Game started", { mode, levelToStart });
    setGameMode(mode);
    setSelectedLevel(levelToStart);
    setGameState(GameState.PLAYING);
  };

  const handleGameOver = useCallback((distance: number, coinsEarned: number) => {
    lastGameResult.current = { distance, coins: coinsEarned };
    setStats(prev => ({
      ...prev,
      highScore: Math.max(prev.highScore, distance),
      coins: prev.coins + coinsEarned
    }));
    setGameState(GameState.GAMEOVER);
  }, []);

  const handleWin = useCallback((distance: number, coinsEarned: number) => {
    // Award generous bonus coins on level completion
    const bonusCoins = 150 + (selectedLevel * 50);
    const totalCoinsGained = coinsEarned + bonusCoins;
    
    lastGameResult.current = { distance, coins: totalCoinsGained };
    
    setStats(prev => ({
      ...prev,
      highScore: Math.max(prev.highScore, distance),
      coins: prev.coins + totalCoinsGained,
      currentLevel: Math.max(prev.currentLevel, selectedLevel + 1)
    }));
    
    // Prepare next level
    setSelectedLevel(prev => prev + 1);
    setGameState(GameState.WON);
  }, [selectedLevel]);

  const handlePurchaseSkin = (skinId: string, price: number) => {
    if (stats.coins >= price) {
      setStats(prev => ({
        ...prev,
        coins: prev.coins - price,
        unlockedSkins: [...prev.unlockedSkins, skinId],
        activeSkin: skinId
      }));
      return true;
    }
    return false;
  };

  const handlePurchaseBooster = (boosterId: string, price: number) => {
    if (stats.coins >= price) {
      setStats(prev => ({
        ...prev,
        coins: prev.coins - price,
        ownedBoosters: {
          ...prev.ownedBoosters,
          [boosterId]: (prev.ownedBoosters[boosterId] || 0) + 1
        }
      }));
      return true;
    }
    return false;
  };

  const handleEquip = (skinId: string) => {
    setStats(prev => ({ ...prev, activeSkin: skinId }));
  };

  const useBooster = (boosterId: string) => {
    if (stats.ownedBoosters[boosterId] > 0) {
      setStats(prev => ({
        ...prev,
        ownedBoosters: {
          ...prev.ownedBoosters,
          [boosterId]: prev.ownedBoosters[boosterId] - 1
        }
      }));
      return true;
    }
    return false;
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex items-center justify-center">
      {gameState === GameState.PLAYING && (
        <GameView 
          stats={stats} 
          mode={gameMode}
          startLevel={selectedLevel}
          onGameOver={handleGameOver} 
          onWin={handleWin}
          onOpenShop={() => setGameState(GameState.SHOP)}
          onExit={() => setGameState(GameState.MENU)}
          useBooster={useBooster}
        />
      )}

      {gameState === GameState.MENU && (
        <MainMenu 
          stats={stats} 
          onStart={handleStartGame} 
          onOpenShop={() => setGameState(GameState.SHOP)}
        />
      )}

      {(gameState === GameState.GAMEOVER || gameState === GameState.WON) && (
        <GameOverScreen 
          result={lastGameResult.current} 
          stats={stats} 
          isWin={gameState === GameState.WON}
          onRetry={() => handleStartGame(gameMode, selectedLevel)} 
          onMenu={() => setGameState(GameState.MENU)} 
          onRespawn={() => setGameState(GameState.PLAYING)}
        />
      )}

      {gameState === GameState.SHOP && (
        <Shop 
          stats={stats} 
          onClose={() => setGameState(GameState.MENU)} 
          onPurchaseSkin={handlePurchaseSkin}
          onPurchaseBooster={handlePurchaseBooster}
          onEquip={handleEquip}
        />
      )}
    </div>
  );
};

export default App;
