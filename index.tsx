// CHRONO RUNNER: TIME PAUSE - STANDALONE VERSION
export {};

// --- CONSTANTS & CONFIG ---
const ASSETS = {
  SPIKES: 'https://i.postimg.cc/6yRGR92h/Bg.png',
  SAWS: 'https://i.postimg.cc/tYwG0j2c/saw-bg.png'
};

const PHYSICS = {
  GRAVITY: 0.65,
  JUMP_FORCE: -13,
  BASE_RUN_SPEED: 5.5,
  FRICTION: 0.9,
  MAX_PAUSE_ENERGY: 100,
  PAUSE_DRAIN_RATE: 0.7,
  PAUSE_REGEN_RATE: 0.15,
  OBSTACLE_MIN_GAP: 50
};

const LEVELS = [
  { target: 500, speed: 5.5 },
  { target: 1200, speed: 6.5 },
  { target: 2500, speed: 7.5 },
  { target: 4000, speed: 8.5 },
  { target: 6000, speed: 9.5 },
];

const SKINS = [
  { id: 'default', name: 'Cyan Neon', color: '#00ffff', glow: 'rgba(0, 255, 255, 0.8)', price: 0 },
  { id: 'pink', name: 'Pink Neon', color: '#ff00ff', glow: 'rgba(255, 0, 255, 0.8)', price: 300 },
  { id: 'green', name: 'Green Neon', color: '#00ff00', glow: 'rgba(0, 255, 0, 0.8)', price: 800 },
  { id: 'gold', name: 'Gold Neon', color: '#ffd700', glow: 'rgba(255, 215, 0, 0.8)', price: 2000 }
];

// Prices decreased by 30%
const BOOSTERS = [
  { id: 'shield', name: 'Nano Shield', description: 'Survive one hit', price: 105, type: 'shield', color: '#00ffff', icon: '🛡️' },
  { id: 'energy', name: 'Core Refill', description: 'Refill 50% Time Energy', price: 70, type: 'energy', color: '#ff00ff', icon: '⚡' },
  { id: 'magnet', name: 'Coin Magnet', description: 'Attract nearby coins', price: 140, type: 'magnet', color: '#ffd700', icon: '🧲' }
];

const STORAGE_KEY = 'CHRONO_RUNNER_STATS_STANDALONE';

// --- GAME STATE ---
let gameState: 'MENU' | 'PLAYING' | 'GAMEOVER' | 'WON' = 'MENU';
let gameMode: 'LEVELS' | 'ENDLESS' = 'ENDLESS';
let selectedLevel = 1;
let stats = {
  highScore: 0,
  currentLevel: 1,
  coins: 0,
  unlockedSkins: ['default'],
  activeSkin: 'default',
  ownedBoosters: { shield: 0, energy: 0, magnet: 0 } as any
};

// --- RUNTIME VARIABLES ---
let canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
let distance = 0;
let coinsEarned = 0;
let isWorldPaused = false;
let pauseEnergy = PHYSICS.MAX_PAUSE_ENERGY;
let hasShield = false;
let magnetActive = false;
let respawnUsed = false;
let currentShopTab = 'skins';

let player = {
  x: 150,
  y: 300,
  vy: 0,
  width: 32,
  height: 32,
  onGround: false,
  color: '#00ffff',
  glow: 'rgba(0, 255, 255, 0.8)'
};

let obstacles: any[] = [];
let coins: any[] = [];
let frameCount = 0;
let distanceUnits = 0;
let lastSpawnDist = -PHYSICS.OBSTACLE_MIN_GAP;

let assets = {
  spikes: new Image(),
  saws: new Image()
};

// --- INITIALIZATION ---
window.addEventListener('DOMContentLoaded', () => {
  loadStats();
  initCanvas();
  assets.spikes.src = ASSETS.SPIKES;
  assets.saws.src = ASSETS.SAWS;
  
  setupControls();
  showScreen('menu-screen');
  updateMenuUI();
  
  requestAnimationFrame(gameLoop);
});

function initCanvas() {
  canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function loadStats() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      stats = { ...stats, ...parsed };
      stats.ownedBoosters = { shield: 0, energy: 0, magnet: 0, ...stats.ownedBoosters };
    } catch (e) {
      console.error("Failed to load stats", e);
    }
  }
}

function saveStats() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

function setupControls() {
  window.addEventListener('keydown', (e) => {
    if (gameState !== 'PLAYING') return;
    if (e.code === 'Space') jump();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') togglePause();
    if (e.code === 'KeyB') useShield();
    if (e.code === 'KeyM') useMagnet();
    if (e.code === 'KeyE') useEnergyRefill();
  });

  document.getElementById('btn-freeze')?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    togglePause();
  });
  document.getElementById('btn-jump')?.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    jump();
  });

  window.addEventListener('touchstart', (e) => {
    if (gameState !== 'PLAYING') return;
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('.booster-btn')) return;
    e.preventDefault();
    const touch = e.touches[0];
    if (touch.clientX < window.innerWidth / 2) {
      togglePause();
    } else {
      jump();
    }
  }, { passive: false });
}

// --- GAME LOGIC ---
function gameLoop() {
  if (gameState === 'PLAYING') {
    update();
  }
  draw();
  requestAnimationFrame(gameLoop);
}

function update() {
  frameCount++;
  const currentLevelConfig = LEVELS[Math.min(selectedLevel - 1, LEVELS.length - 1)];
  const runSpeed = gameMode === 'LEVELS' ? currentLevelConfig.speed : PHYSICS.BASE_RUN_SPEED + (distanceUnits / 800);

  if (isWorldPaused) {
    pauseEnergy -= PHYSICS.PAUSE_DRAIN_RATE;
    if (pauseEnergy <= 0) {
      pauseEnergy = 0;
      isWorldPaused = false;
    }
  } else {
    // Basic regen rate
    const regenRate = PHYSICS.PAUSE_REGEN_RATE;
    if (pauseEnergy < PHYSICS.MAX_PAUSE_ENERGY) {
      pauseEnergy += regenRate;
    }
  }

  distanceUnits += runSpeed / 10;
  distance = Math.floor(distanceUnits);

  spawnLogic(runSpeed);

  player.vy += PHYSICS.GRAVITY;
  player.y += player.vy;

  const groundY = canvas.height - 40;
  if (player.y + player.height > groundY) {
    player.y = groundY - player.height;
    player.vy = 0;
    player.onGround = true;
  } else {
    player.onGround = false;
  }

  coins.forEach(coin => {
    coin.x -= runSpeed;
    if (magnetActive) {
      const dx = (player.x + player.width / 2) - (coin.x + 10);
      const dy = (player.y + player.height / 2) - (coin.y + 10);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 400) {
        const force = 10;
        coin.x += (dx / dist) * force;
        coin.y += (dy / dist) * force;
      }
    }
    if (!coin.collected) {
      if (player.x < coin.x + 20 && player.x + player.width > coin.x && player.y < coin.y + 20 && player.y + player.height > coin.y) {
        coin.collected = true;
        coinsEarned++;
      }
    }
  });

  obstacles.forEach(obs => {
    obs.x -= runSpeed;
    if (!isWorldPaused) {
      if (obs.type === 'vertical') {
        obs.y = (canvas.height - 180) + Math.sin(frameCount * 0.05 + (obs.phase || 0)) * (obs.amplitude || 50);
      } else if (obs.type === 'horizontal') {
        obs.x -= obs.speed;
      } else if (obs.type === 'circular') {
        obs.angle = (obs.angle || 0) + 0.06;
      }
    }

    let hitX = obs.x;
    let hitY = obs.y;
    if (obs.type === 'circular') {
      const ox = Math.cos(obs.angle || 0) * (obs.radius || 60);
      const oy = Math.sin(obs.angle || 0) * (obs.radius || 60);
      hitX += ox; hitY += oy;
    }

    if (player.x < hitX + obs.width && player.x + player.width > hitX && player.y < hitY + obs.height && player.y + player.height > hitY) {
      if (hasShield) {
        hasShield = false;
        obstacles = obstacles.filter(o => o !== obs);
      } else {
        gameOver();
      }
    }
  });

  obstacles = obstacles.filter(o => o.x > -200);
  coins = coins.filter(c => c.x > -200 && !c.collected);

  if (gameMode === 'LEVELS' && distanceUnits >= currentLevelConfig.target) {
    winLevel();
  }

  updateHUD();
}

function spawnLogic(runSpeed: number) {
  if (distanceUnits < lastSpawnDist + PHYSICS.OBSTACLE_MIN_GAP) return;

  const types = ['static', 'vertical', 'horizontal', 'circular'];
  const type = types[Math.floor(Math.random() * types.length)];
  const x = canvas.width + 100;
  const groundY = canvas.height - 40;

  const newObs = {
    x, y: groundY - 45, width: 45, height: 45, type,
    speed: 3 + Math.random() * 2.5,
    amplitude: 50 + Math.random() * 80,
    phase: Math.random() * Math.PI * 2,
    radius: 65, angle: 0
  };

  if (type === 'vertical') newObs.y = groundY - 140;
  else if (type === 'circular') newObs.y = groundY - 130;

  obstacles.push(newObs);
  lastSpawnDist = distanceUnits;

  const spawnRoll = Math.random();
  if (spawnRoll > 0.4) {
    coins.push({ x: x + 10, y: newObs.y - 70, collected: false });
    coins.push({ x: x + 40, y: newObs.y - 110, collected: false });
  } else if (spawnRoll > 0.1) {
    coins.push({ x: x + 20, y: groundY - 120, collected: false });
    coins.push({ x: x + 50, y: groundY - 120, collected: false });
  }
}

function draw() {
  if (!ctx) return;
  
  ctx.fillStyle = isWorldPaused ? '#300030' : '#050505';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = isWorldPaused ? 'rgba(128, 0, 128, 0.2)' : 'rgba(0, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  const gridSize = 50;
  const scrollOffset = (frameCount * 4) % gridSize;
  for (let x = -scrollOffset; x < canvas.width; x += gridSize) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }

  const groundY = canvas.height - 40;
  ctx.fillStyle = '#111';
  ctx.fillRect(0, groundY, canvas.width, 40);
  ctx.strokeStyle = isWorldPaused ? '#ff00ff' : '#00ffff';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(canvas.width, groundY); ctx.stroke();

  ctx.shadowBlur = hasShield || magnetActive ? 30 : 15; 
  ctx.shadowColor = hasShield ? '#fff' : magnetActive ? '#ffd700' : player.glow;
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);
  
  if (hasShield) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(player.x - 4, player.y - 4, player.width + 8, player.height + 8);
  }
  if (magnetActive) {
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(player.x + player.width/2, player.y + player.height/2, 45, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.shadowBlur = 0;

  coins.forEach(coin => {
    ctx.fillStyle = '#ffd700';
    ctx.shadowBlur = 10; ctx.shadowColor = '#ffd700';
    ctx.beginPath(); ctx.arc(coin.x + 10, coin.y + 10, 8, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  });

  obstacles.forEach(obs => {
    let dx = obs.x; let dy = obs.y;
    if (obs.type === 'circular') {
      const ox = Math.cos(obs.angle || 0) * (obs.radius || 60);
      const oy = Math.sin(obs.angle || 0) * (obs.radius || 60);
      dx += ox; dy += oy;
    }
    if (assets.saws.complete) {
      ctx.drawImage(assets.saws, dx, dy, obs.width, obs.height);
    } else {
      ctx.fillStyle = '#ff0055'; ctx.fillRect(dx, dy, obs.width, obs.height);
    }
  });
}

// --- ACTIONS ---
function jump() {
  if (player.onGround) player.vy = PHYSICS.JUMP_FORCE;
}

function togglePause() {
  if (pauseEnergy > 5 || isWorldPaused) isWorldPaused = !isWorldPaused;
}

function useShield() {
  if (!hasShield && stats.ownedBoosters['shield'] > 0) {
    stats.ownedBoosters['shield']--;
    hasShield = true;
    updateHUD();
    saveStats();
  }
}

function useMagnet() {
  if (!magnetActive && stats.ownedBoosters['magnet'] > 0) {
    stats.ownedBoosters['magnet']--;
    magnetActive = true;
    setTimeout(() => { magnetActive = false; }, 12000);
    updateHUD();
    saveStats();
  }
}

function useEnergyRefill() {
  if (stats.ownedBoosters['energy'] > 0) {
    stats.ownedBoosters['energy']--;
    pauseEnergy = Math.min(PHYSICS.MAX_PAUSE_ENERGY, pauseEnergy + (PHYSICS.MAX_PAUSE_ENERGY * 0.5));
    updateHUD();
    saveStats();
  }
}

// --- UI HELPERS ---
function showScreen(screenId: string) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId)?.classList.add('active');
}

function updateMenuUI() {
  const coinsEl = document.getElementById('menu-coins');
  const highEl = document.getElementById('menu-high-score');
  if (coinsEl) coinsEl.innerText = stats.coins.toString();
  if (highEl) highEl.innerText = stats.highScore + 'm';
  
  const grid = document.getElementById('level-grid');
  if (grid) {
    grid.innerHTML = '';
    LEVELS.forEach((_, i) => {
      const isUnlocked = i + 1 <= stats.currentLevel;
      const btn = document.createElement('button');
      btn.innerText = (i + 1).toString();
      btn.disabled = !isUnlocked;
      btn.className = `aspect-square rounded-lg font-orbitron font-bold text-sm transition-all border ${
        isUnlocked ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400 hover:bg-cyan-500/30 active:scale-95' : 'bg-white/5 border-white/10 text-white/10'
      }`;
      btn.onclick = () => (window as any).startGame('LEVELS', i + 1);
      grid.appendChild(btn);
    });
  }
}

function updateHUD() {
  const hudMode = document.getElementById('hud-mode');
  const hudGoal = document.getElementById('hud-goal');
  const hudDist = document.getElementById('hud-distance');
  const hudCoins = document.getElementById('hud-coins');
  const energyBar = document.getElementById('energy-bar');

  if (hudMode) hudMode.innerText = gameMode === 'LEVELS' ? `Level ${selectedLevel}` : 'Endless Mode';
  const currentGoal = LEVELS[Math.min(selectedLevel - 1, LEVELS.length - 1)].target;
  if (hudGoal) hudGoal.innerText = gameMode === 'LEVELS' ? `Goal: ${currentGoal}m` : '';
  if (hudDist) hudDist.innerText = distance + 'm';
  if (hudCoins) hudCoins.innerText = coinsEarned.toString();
  if (energyBar) energyBar.style.width = (pauseEnergy / PHYSICS.MAX_PAUSE_ENERGY * 100) + '%';

  // Always show all 3 Booster Sidebar buttons
  const sidebar = document.getElementById('booster-sidebar');
  if (sidebar) {
    sidebar.innerHTML = '';
    
    // Shield
    const shieldBtn = document.createElement('div');
    shieldBtn.className = `booster-btn ${hasShield ? 'active-booster' : ''}`;
    shieldBtn.style.color = '#00ffff';
    shieldBtn.innerHTML = `
      <span class="text-[18px]">🛡️</span>
      <span class="text-[8px] font-orbitron font-black uppercase mt-1">SHIELD</span>
      <div class="booster-count">${stats.ownedBoosters['shield'] || 0}</div>
    `;
    shieldBtn.onclick = (e) => { e.stopPropagation(); useShield(); };
    sidebar.appendChild(shieldBtn);

    // Magnet
    const magnetBtn = document.createElement('div');
    magnetBtn.className = `booster-btn ${magnetActive ? 'active-booster' : ''}`;
    magnetBtn.style.color = '#ffd700';
    magnetBtn.innerHTML = `
      <span class="text-[18px]">🧲</span>
      <span class="text-[8px] font-orbitron font-black uppercase mt-1">MAGNET</span>
      <div class="booster-count">${stats.ownedBoosters['magnet'] || 0}</div>
    `;
    magnetBtn.onclick = (e) => { e.stopPropagation(); useMagnet(); };
    sidebar.appendChild(magnetBtn);

    // Energy Refill
    const energyBtn = document.createElement('div');
    energyBtn.className = `booster-btn`;
    energyBtn.style.color = '#ff00ff';
    energyBtn.innerHTML = `
      <span class="text-[18px]">⚡</span>
      <span class="text-[8px] font-orbitron font-black uppercase mt-1">ENERGY</span>
      <div class="booster-count">${stats.ownedBoosters['energy'] || 0}</div>
    `;
    energyBtn.onclick = (e) => { e.stopPropagation(); useEnergyRefill(); };
    sidebar.appendChild(energyBtn);
  }
}

// --- SCREEN FLOW HANDLERS ---
(window as any).startGame = function(mode: 'LEVELS' | 'ENDLESS', level = 1) {
  gameState = 'PLAYING';
  gameMode = mode;
  selectedLevel = level;
  resetGameData();
  showScreen('hud');
  const activeSkin = SKINS.find(s => s.id === stats.activeSkin) || SKINS[0];
  player.color = activeSkin.color;
  player.glow = activeSkin.glow;
};

function resetGameData() {
  distance = 0;
  distanceUnits = 0;
  coinsEarned = 0;
  isWorldPaused = false;
  pauseEnergy = PHYSICS.MAX_PAUSE_ENERGY;
  hasShield = false;
  magnetActive = false;
  respawnUsed = false;
  obstacles = [];
  coins = [];
  frameCount = 0;
  lastSpawnDist = -PHYSICS.OBSTACLE_MIN_GAP;
  player.y = 300;
  player.vy = 0;
}

function gameOver() {
  gameState = 'GAMEOVER';
  const earned = coinsEarned;
  stats.coins += earned;
  stats.highScore = Math.max(stats.highScore, distance);
  saveStats();
  showResult(false, distance, earned);
}

function winLevel() {
  gameState = 'WON';
  const bonus = 150 + (selectedLevel * 50);
  const earned = coinsEarned + bonus;
  stats.coins += earned;
  stats.highScore = Math.max(stats.highScore, distance);
  stats.currentLevel = Math.max(stats.currentLevel, selectedLevel + 1);
  saveStats();
  showResult(true, distance, earned);
}

function showResult(isWin: boolean, dist: number, earned: number) {
  showScreen('result-screen');
  const resTitle = document.getElementById('result-title');
  const resDist = document.getElementById('result-distance');
  const resEarned = document.getElementById('result-earned');
  const resTotal = document.getElementById('result-total');
  const resNewRec = document.getElementById('result-new-record');
  
  if (resTitle) resTitle.innerText = isWin ? 'YOU WON!' : 'CRASHED';
  if (resDist) resDist.innerText = dist + 'm';
  if (resEarned) resEarned.innerText = `+${earned} Coins`;
  if (resTotal) resTotal.innerText = stats.coins.toString();
  if (resNewRec) resNewRec.classList.toggle('hidden', dist < stats.highScore);
  
  const card = document.getElementById('result-card');
  if (card) {
    card.className = `border-2 p-10 rounded-3xl flex flex-col items-center max-w-sm w-full shadow-2xl ${
      isWin ? 'bg-cyan-500/10 border-cyan-500 shadow-cyan-500/20' : 'bg-red-500/10 border-red-500 shadow-red-500/20'
    }`;
  }
  if (resTitle) {
    resTitle.className = `text-4xl font-black font-orbitron italic mb-1 uppercase ${
      isWin ? 'text-cyan-400' : 'text-red-500'
    }`;
  }

  const rb = document.getElementById('respawn-btn');
  if (rb) rb.classList.toggle('hidden', isWin || respawnUsed);
  const rtb = document.getElementById('retry-btn');
  if (rtb) rtb.innerText = isWin ? 'NEXT LEVEL' : 'RETRY';
}

(window as any).retryGame = function() {
  if (gameState === 'WON') {
    selectedLevel++;
  }
  (window as any).startGame(gameMode, selectedLevel);
};

(window as any).respawnWithAd = function() {
  const btn = document.getElementById('respawn-btn') as HTMLButtonElement;
  if (btn) {
    btn.innerText = 'WATCHING...';
    btn.disabled = true;
  }
  setTimeout(() => {
    respawnUsed = true;
    if (btn) {
      btn.innerText = 'WATCH AD TO RESPAWN';
      btn.disabled = false;
    }
    gameState = 'PLAYING';
    obstacles = obstacles.filter(o => o.x > canvas.width || o.x < player.x - 100);
    showScreen('hud');
  }, 1500);
};

(window as any).exitToMenu = function() {
  gameState = 'MENU';
  showScreen('menu-screen');
  updateMenuUI();
};

// --- SHOP LOGIC ---
(window as any).showShop = function() {
  showScreen('shop-screen');
  updateShopUI();
};

(window as any).closeShop = function() {
  showScreen('menu-screen');
  updateMenuUI();
};

(window as any).setShopTab = function(tab: string) {
  currentShopTab = tab;
  const ts = document.getElementById('tab-skins');
  const tb = document.getElementById('tab-boosters');
  if (ts) ts.className = `flex-1 py-3 font-orbitron font-black text-xs uppercase border-b-2 transition-all ${
    tab === 'skins' ? 'border-cyan-500 text-cyan-400' : 'border-white/10 text-white/40'
  }`;
  if (tb) tb.className = `flex-1 py-3 font-orbitron font-black text-xs uppercase border-b-2 transition-all ${
    tab === 'boosters' ? 'border-pink-500 text-pink-400' : 'border-white/10 text-white/40'
  }`;
  updateShopUI();
};

function updateShopUI() {
  const shopCoins = document.getElementById('shop-coins');
  if (shopCoins) shopCoins.innerText = stats.coins.toString();
  const container = document.getElementById('shop-items');
  if (!container) return;
  container.innerHTML = '';

  if (currentShopTab === 'skins') {
    SKINS.forEach(skin => {
      const unlocked = stats.unlockedSkins.includes(skin.id);
      const active = stats.activeSkin === skin.id;
      const canAfford = stats.coins >= skin.price;

      const card = document.createElement('div');
      card.className = `p-6 rounded-2xl border-2 transition-all ${
        active ? 'border-cyan-500 bg-cyan-500/5' : unlocked ? 'border-white/10 bg-white/5' : 'border-white/5 bg-black'
      }`;
      card.innerHTML = `
        <div class="flex flex-col items-center mb-6">
          <div class="w-16 h-16 rounded-lg mb-4" style="background-color: ${skin.color}; box-shadow: 0 0 20px ${skin.glow}"></div>
          <h3 class="text-white font-orbitron font-bold uppercase">${skin.name}</h3>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = "w-full py-3 font-orbitron font-black text-xs uppercase rounded-xl transition-all";
      if (active) {
        btn.innerText = "Equipped";
        btn.className += " bg-cyan-500 text-black";
      } else if (unlocked) {
        btn.innerText = "Equip";
        btn.className += " bg-white/10 text-white hover:bg-white/20";
        btn.onclick = () => { stats.activeSkin = skin.id; saveStats(); updateShopUI(); };
      } else {
        btn.innerText = `Buy: ${skin.price} C`;
        btn.className += canAfford ? " bg-yellow-500 text-black hover:bg-yellow-400" : " bg-white/5 text-white/20";
        btn.disabled = !canAfford;
        btn.onclick = () => {
          stats.coins -= skin.price;
          stats.unlockedSkins.push(skin.id);
          stats.activeSkin = skin.id;
          saveStats();
          updateShopUI();
        };
      }
      card.appendChild(btn);
      container.appendChild(card);
    });
  } else {
    BOOSTERS.forEach(booster => {
      const count = stats.ownedBoosters[booster.id] || 0;
      const canAfford = stats.coins >= booster.price;

      const card = document.createElement('div');
      card.className = "p-6 rounded-2xl border-2 border-white/5 bg-white/[0.02] flex flex-col";
      card.innerHTML = `
        <div class="flex justify-between items-start mb-4">
          <h3 class="text-white font-orbitron font-bold uppercase">${booster.name}</h3>
          <span class="text-pink-500 font-orbitron text-[10px] font-bold">Owned: ${count}</span>
        </div>
        <p class="text-white/40 font-orbitron text-[10px] mb-6 flex-grow">${booster.description}</p>
      `;

      const btn = document.createElement('button');
      btn.innerText = `Buy: ${booster.price} C`;
      btn.className = `w-full py-3 font-orbitron font-black text-xs uppercase rounded-xl transition-all ${
        canAfford ? 'bg-pink-500 text-white hover:bg-pink-400' : 'bg-white/5 text-white/20'
      }`;
      btn.disabled = !canAfford;
      btn.onclick = () => {
        stats.coins -= booster.price;
        stats.ownedBoosters[booster.id]++;
        saveStats();
        updateShopUI();
      };
      card.appendChild(btn);
      container.appendChild(card);
    });
  }
}
