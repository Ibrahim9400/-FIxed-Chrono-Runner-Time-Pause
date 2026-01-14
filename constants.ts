import { Skin, Booster } from './types';

export const ASSETS = {
  SPIKES: 'https://i.postimg.cc/6yRGR92h/Bg.png',
  SAWS: 'https://i.postimg.cc/tYwG0j2c/saw-bg.png'
};

export const PHYSICS = {
  GRAVITY: 0.65,
  JUMP_FORCE: -13,
  BASE_RUN_SPEED: 5.5,
  FRICTION: 0.9,
  MAX_PAUSE_ENERGY: 100,
  PAUSE_DRAIN_RATE: 0.7,
  PAUSE_REGEN_RATE: 0.15,
  OBSTACLE_MIN_GAP: 50
};

export const LEVELS = [
  { target: 500, speed: 5.5 },
  { target: 1200, speed: 6.5 },
  { target: 2500, speed: 7.5 },
  { target: 4000, speed: 8.5 },
  { target: 6000, speed: 9.5 },
];

export const SKINS: Skin[] = [
  { id: 'default', name: 'Cyan Neon', color: '#00ffff', glow: 'rgba(0, 255, 255, 0.8)', price: 0 },
  { id: 'pink', name: 'Pink Neon', color: '#ff00ff', glow: 'rgba(255, 0, 255, 0.8)', price: 300 },
  { id: 'green', name: 'Green Neon', color: '#00ff00', glow: 'rgba(0, 255, 0, 0.8)', price: 800 },
  { id: 'gold', name: 'Gold Neon', color: '#ffd700', glow: 'rgba(255, 215, 0, 0.8)', price: 2000 }
];

export const BOOSTERS: Booster[] = [
  { id: 'shield', name: 'Nano Shield', description: 'Survive one hit', price: 105, type: 'shield', icon: '🛡️', color: '#00ffff' },
  { id: 'energy', name: 'Core Refill', description: 'Refill 50% Time Energy', price: 70, type: 'energy', icon: '⚡', color: '#ff00ff' },
  { id: 'magnet', name: 'Coin Magnet', description: 'Attract nearby coins', price: 140, type: 'magnet', icon: '🧲', color: '#ffd700' }
];