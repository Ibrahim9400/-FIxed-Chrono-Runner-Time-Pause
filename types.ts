export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  WON = 'WON',
  SHOP = 'SHOP'
}

export enum GameMode {
  LEVELS = 'LEVELS',
  ENDLESS = 'ENDLESS'
}

export interface PlayerStats {
  highScore: number;
  currentLevel: number;
  coins: number;
  unlockedSkins: string[];
  activeSkin: string;
  ownedBoosters: { [id: string]: number };
}

export interface Skin {
  id: string;
  name: string;
  color: string;
  glow: string;
  price: number;
}

export interface Booster {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'shield' | 'energy' | 'magnet';
  icon?: string;
  color?: string;
}

export interface ObstacleType {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'static' | 'vertical' | 'horizontal' | 'circular';
  speed: number;
  amplitude?: number;
  phase?: number;
  radius?: number;
  angle?: number;
}