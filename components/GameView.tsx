
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { PlayerStats, ObstacleType, GameMode } from '../types';
import { PHYSICS, ASSETS, LEVELS, SKINS } from '../constants';

interface GameViewProps {
  stats: PlayerStats;
  mode: GameMode;
  startLevel: number;
  onGameOver: (distance: number, coins: number) => void;
  onWin: (distance: number, coins: number) => void;
  onOpenShop: () => void;
  onExit: () => void;
  useBooster: (id: string) => boolean;
}

const GameView: React.FC<GameViewProps> = ({ stats, mode, startLevel, onGameOver, onWin, onOpenShop, onExit, useBooster }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  
  const [distance, setDistance] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [isWorldPaused, setIsWorldPaused] = useState(false);
  const [pauseEnergy, setPauseEnergy] = useState(PHYSICS.MAX_PAUSE_ENERGY);
  const [level, setLevel] = useState(startLevel);
  const [hasShield, setHasShield] = useState(false);
  const [magnetActive, setMagnetActive] = useState(false);

  const activeSkin = SKINS.find(s => s.id === stats.activeSkin) || SKINS[0];

  const playerRef = useRef({
    x: 150,
    y: 300,
    vy: 0,
    width: 32,
    height: 32,
    onGround: false,
    color: activeSkin.color,
    glow: activeSkin.glow
  });

  const obstaclesRef = useRef<ObstacleType[]>([]);
  const coinsRef = useRef<{x: number, y: number, collected: boolean}[]>([]);
  const frameRef = useRef(0);
  const distanceRef = useRef(0);
  const coinsCountRef = useRef(0);
  const lastSpawnDistRef = useRef(0);
  const pauseEnergyRef = useRef(PHYSICS.MAX_PAUSE_ENERGY);

  const assetsRef = useRef({
    spikes: new Image(),
    saws: new Image()
  });

  useEffect(() => {
    assetsRef.current.spikes.src = ASSETS.SPIKES;
    assetsRef.current.saws.src = ASSETS.SAWS;
    console.log("Canvas ready");
    console.log("Game started");
  }, []);

  const spawnObstacle = useCallback((canvasWidth: number, canvasHeight: number) => {
    if (distanceRef.current < lastSpawnDistRef.current + PHYSICS.OBSTACLE_MIN_GAP) return;

    const types: ObstacleType['type'][] = ['static', 'vertical', 'horizontal', 'circular'];
    const type = types[Math.floor(Math.random() * types.length)];
    const x = canvasWidth + 100;
    const groundY = canvasHeight - 40;

    const newObs: ObstacleType = {
      x,
      y: groundY - 45,
      width: 45,
      height: 45,
      type,
      speed: 3 + Math.random() * 2.5,
      amplitude: 50 + Math.random() * 80,
      phase: Math.random() * Math.PI * 2,
      radius: 65,
      angle: 0
    };

    if (type === 'static') {
      newObs.y = groundY - 45;
    } else if (type === 'vertical') {
      newObs.y = groundY - 140;
    } else if (type === 'horizontal') {
      newObs.y = groundY - 45;
    } else if (type === 'circular') {
      newObs.y = groundY - 130;
    }

    obstaclesRef.current.push(newObs);
    lastSpawnDistRef.current = distanceRef.current;

    const coinSpawnType = Math.random();
    if (coinSpawnType > 0.4) {
      coinsRef.current.push({ x: x + 10, y: newObs.y - 70, collected: false });
      coinsRef.current.push({ x: x + 40, y: newObs.y - 110, collected: false });
      coinsRef.current.push({ x: x + 70, y: newObs.y - 150, collected: false });
    } else if (coinSpawnType > 0.1) {
      const bx = x + 30;
      const by = groundY - 120;
      coinsRef.current.push({ x: bx, y: by, collected: false });
      coinsRef.current.push({ x: bx + 30, y: by, collected: false });
      coinsRef.current.push({ x: bx + 15, y: by - 25, collected: false });
    }
  }, []);

  const update = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    frameRef.current++;
    const currentLevelConfig = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
    const runSpeed = mode === GameMode.LEVELS ? currentLevelConfig.speed : PHYSICS.BASE_RUN_SPEED + (distanceRef.current / 800);

    if (isWorldPaused) {
      pauseEnergyRef.current -= PHYSICS.PAUSE_DRAIN_RATE;
      if (pauseEnergyRef.current <= 0) {
        pauseEnergyRef.current = 0;
        setIsWorldPaused(false);
      }
    } else {
      const regenRate = stats.ownedBoosters['energy'] > 0 ? PHYSICS.PAUSE_REGEN_RATE * 2.5 : PHYSICS.PAUSE_REGEN_RATE;
      if (pauseEnergyRef.current < PHYSICS.MAX_PAUSE_ENERGY) {
        pauseEnergyRef.current += regenRate;
      }
    }
    setPauseEnergy(pauseEnergyRef.current);

    distanceRef.current += runSpeed / 10;
    if (frameRef.current % 10 === 0) {
      setDistance(Math.floor(distanceRef.current));
    }

    spawnObstacle(canvas.width, canvas.height);

    playerRef.current.vy += PHYSICS.GRAVITY;
    playerRef.current.y += playerRef.current.vy;

    const groundY = canvas.height - 40;
    if (playerRef.current.y + playerRef.current.height > groundY) {
      playerRef.current.y = groundY - playerRef.current.height;
      playerRef.current.vy = 0;
      playerRef.current.onGround = true;
    } else {
      playerRef.current.onGround = false;
    }

    coinsRef.current.forEach(coin => {
      coin.x -= runSpeed;

      if (magnetActive) {
        const dx = (playerRef.current.x + playerRef.current.width / 2) - (coin.x + 10);
        const dy = (playerRef.current.y + playerRef.current.height / 2) - (coin.y + 10);
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 500) {
          const force = (500 - dist) / 500;
          const strength = 12 * force;
          coin.x += (dx / dist) * strength;
          coin.y += (dy / dist) * strength;
        }
      }
      
      if (!coin.collected) {
        const p = playerRef.current;
        if (p.x < coin.x + 20 && p.x + p.width > coin.x && p.y < coin.y + 20 && p.y + p.height > coin.y) {
          coin.collected = true;
          coinsCountRef.current++;
          setCoinsEarned(coinsCountRef.current);
        }
      }
    });

    obstaclesRef.current.forEach((obs) => {
      obs.x -= runSpeed;

      if (!isWorldPaused) {
        if (obs.type === 'vertical') {
          obs.y = (canvas.height - 180) + Math.sin(frameRef.current * 0.05 + (obs.phase || 0)) * (obs.amplitude || 50);
        } else if (obs.type === 'horizontal') {
          obs.x -= obs.speed; 
        } else if (obs.type === 'circular') {
          obs.angle = (obs.angle || 0) + 0.06;
        }
      }

      let hitX = obs.x;
      let hitY = obs.y;
      if (obs.type === 'circular') {
        const offsetX = Math.cos(obs.angle || 0) * (obs.radius || 60);
        const offsetY = Math.sin(obs.angle || 0) * (obs.radius || 60);
        hitX += offsetX; hitY += offsetY;
      }

      const p = playerRef.current;
      if (p.x < hitX + obs.width && p.x + p.width > hitX && p.y < hitY + obs.height && p.y + p.height > hitY) {
        if (hasShield) {
          setHasShield(false);
          obstaclesRef.current = obstaclesRef.current.filter(o => o !== obs);
        } else {
          onGameOver(Math.floor(distanceRef.current), coinsCountRef.current);
        }
      }
    });

    obstaclesRef.current = obstaclesRef.current.filter(o => o.x > -200);
    coinsRef.current = coinsRef.current.filter(c => c.x > -200 && !c.collected);

    if (mode === GameMode.LEVELS && distanceRef.current >= currentLevelConfig.target) {
      onWin(Math.floor(distanceRef.current), coinsCountRef.current);
    }

    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [isWorldPaused, level, mode, onGameOver, onWin, spawnObstacle, hasShield, magnetActive, stats.ownedBoosters]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isWorldPaused ? '#300030' : '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = isWorldPaused ? 'rgba(128, 0, 128, 0.2)' : 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    const gridSize = 50;
    const scrollOffset = (frameRef.current * 4) % gridSize;
    for (let x = -scrollOffset; x < canvas.width; x += gridSize) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }

    const groundY = canvas.height - 40;
    ctx.fillStyle = '#111';
    ctx.fillRect(0, groundY, canvas.width, 40);
    ctx.strokeStyle = isWorldPaused ? '#ff00ff' : '#00ffff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(canvas.width, groundY); ctx.stroke();

    const p = playerRef.current;
    ctx.shadowBlur = hasShield || magnetActive ? 30 : 15; 
    ctx.shadowColor = hasShield ? '#fff' : magnetActive ? '#ffd700' : p.glow;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.width, p.height);
    
    if (hasShield) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 4, p.y - 4, p.width + 8, p.height + 8);
    }
    if (magnetActive) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + p.width/2, p.y + p.height/2, 45, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    coinsRef.current.forEach(coin => {
      ctx.fillStyle = '#ffd700';
      ctx.shadowBlur = 10; ctx.shadowColor = '#ffd700';
      ctx.beginPath(); ctx.arc(coin.x + 10, coin.y + 10, 8, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    });

    obstaclesRef.current.forEach(obs => {
      let dx = obs.x; let dy = obs.y;
      if (obs.type === 'circular') {
        const ox = Math.cos(obs.angle || 0) * (obs.radius || 60);
        const oy = Math.sin(obs.angle || 0) * (obs.radius || 60);
        dx += ox; dy += oy;
      }
      if (assetsRef.current.saws.complete) {
        ctx.drawImage(assetsRef.current.saws, dx, dy, obs.width, obs.height);
      } else {
        ctx.fillStyle = '#ff0055'; ctx.fillRect(dx, dy, obs.width, obs.height);
      }
    });
  };

  const jump = useCallback(() => {
    if (playerRef.current.onGround) playerRef.current.vy = PHYSICS.JUMP_FORCE;
  }, []);

  const togglePause = useCallback(() => {
    if (pauseEnergyRef.current > 5 || isWorldPaused) setIsWorldPaused(prev => !prev);
  }, [isWorldPaused]);

  const handleUseShield = () => {
    if (!hasShield && useBooster('shield')) {
      setHasShield(true);
    }
  };

  const handleUseMagnet = () => {
    if (!magnetActive && useBooster('magnet')) {
      setMagnetActive(true);
      setTimeout(() => setMagnetActive(false), 12000); 
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') jump();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') togglePause();
      if (e.code === 'KeyB') handleUseShield();
      if (e.code === 'KeyM') handleUseMagnet();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump, togglePause, hasShield, magnetActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();
    requestRef.current = requestAnimationFrame(update);
    console.log("Loop running");
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [update]);

  const target = mode === GameMode.LEVELS ? LEVELS[Math.min(level - 1, LEVELS.length - 1)].target : null;

  return (
    <div className="relative w-full h-full touch-none select-none overflow-hidden" 
         onTouchStart={(e) => {
           if ((e.target as HTMLElement).closest('button')) return;
           
           e.preventDefault();
           const touch = e.touches[0];
           const width = window.innerWidth;
           
           if (touch.clientX < width / 2) {
             togglePause();
           } else {
             jump();
           }
         }}>
      <canvas ref={canvasRef} className="absolute inset-0" />
      
      {/* Top Overlay Stats */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start pointer-events-none">
        <div className="flex flex-col gap-1">
          <div className="text-white font-orbitron text-xl uppercase tracking-widest neon-text-blue">
            {mode === GameMode.LEVELS ? `Level ${level}` : 'Endless Mode'}
          </div>
          {target && <div className="text-white/60 text-xs font-orbitron uppercase">Goal: {target}m</div>}
          
          <div className="flex flex-col mt-4">
            <span className="text-[10px] text-pink-500 font-orbitron mb-1 uppercase font-bold">Time Energy</span>
            <div className="w-40 h-2 bg-gray-900 border border-pink-500/30 rounded-full overflow-hidden">
               <div className="h-full bg-pink-500 transition-all duration-100" style={{ width: `${(pauseEnergy / PHYSICS.MAX_PAUSE_ENERGY) * 100}%` }} />
            </div>
          </div>
          <div className="mt-2 text-yellow-400 font-orbitron text-lg flex items-center gap-1">
             <span className="w-4 h-4 bg-yellow-400 rounded-full" /> {coinsEarned}
          </div>
          
          <div className="flex flex-col gap-2 mt-4 pointer-events-auto">
            {stats.ownedBoosters['shield'] > 0 && (
              <button 
                onClick={handleUseShield} 
                className="bg-white/10 border border-white/20 px-3 py-1 rounded text-[10px] text-white font-orbitron hover:bg-white/20 uppercase"
              >
                Shield (B) - {stats.ownedBoosters['shield']}
              </button>
            )}
            {stats.ownedBoosters['magnet'] > 0 && (
              <button 
                onClick={handleUseMagnet} 
                className="bg-yellow-500/10 border border-yellow-500/20 px-3 py-1 rounded text-[10px] text-yellow-400 font-orbitron hover:bg-yellow-500/20 uppercase"
              >
                Magnet (M) - {stats.ownedBoosters['magnet']}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="text-white font-orbitron text-4xl font-black neon-text-blue">{distance}m</div>
          <button onClick={onExit} className="mt-2 text-white/40 font-orbitron text-[10px] uppercase border border-white/10 px-2 py-1 rounded hover:text-white">Quit Game</button>
        </div>
      </div>

      {/* Bottom Control Buttons */}
      <div className="absolute bottom-10 left-0 w-full px-8 flex justify-between items-end pointer-events-none">
        {/* Bottom Left: Pause/Freeze Button */}
        <button 
          onPointerDown={(e) => { e.stopPropagation(); togglePause(); }}
          className="pointer-events-auto w-24 h-24 bg-pink-500/20 border-2 border-pink-500 rounded-full flex flex-col items-center justify-center text-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.3)] active:scale-95 transition-all"
        >
          <span className="font-orbitron font-black text-xs uppercase">{isWorldPaused ? 'RESUME' : 'FREEZE'}</span>
          <span className="text-[8px] font-orbitron opacity-50">SHIFT</span>
        </button>

        {/* Bottom Right: Jump Button */}
        <button 
          onPointerDown={(e) => { e.stopPropagation(); jump(); }}
          className="pointer-events-auto w-32 h-32 bg-cyan-500/20 border-2 border-cyan-500 rounded-full flex flex-col items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(0,255,255,0.3)] active:scale-95 transition-all"
        >
          <span className="font-orbitron font-black text-xl uppercase tracking-tighter">JUMP</span>
          <span className="text-[10px] font-orbitron opacity-50">SPACE</span>
        </button>
      </div>

    </div>
  );
};

export default GameView;
