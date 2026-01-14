
import React, { useState } from 'react';
import { PlayerStats } from '../types';
import { SKINS, BOOSTERS } from '../constants';

interface ShopProps {
  stats: PlayerStats;
  onClose: () => void;
  onPurchaseSkin: (skinId: string, price: number) => boolean;
  onPurchaseBooster: (boosterId: string, price: number) => boolean;
  onEquip: (skinId: string) => void;
}

const Shop: React.FC<ShopProps> = ({ stats, onClose, onPurchaseSkin, onPurchaseBooster, onEquip }) => {
  const [tab, setTab] = useState<'skins' | 'boosters'>('skins');

  return (
    <div className="fixed inset-0 bg-black/95 z-50 flex flex-col p-6 items-center">
      <div className="max-w-2xl w-full flex flex-col h-full">
        <div className="flex justify-between items-center mb-6 mt-10">
          <div>
            <h2 className="text-4xl font-black font-orbitron text-white italic tracking-tighter uppercase">Neon Shop</h2>
            <div className="text-yellow-400 font-orbitron text-lg flex items-center gap-2 mt-1">
              <span className="w-4 h-4 bg-yellow-400 rounded-full" /> {stats.coins} Coins
            </div>
          </div>
          <button onClick={onClose} className="text-white/40 hover:text-white font-orbitron uppercase text-xs border border-white/20 px-4 py-2 rounded-lg">Close</button>
        </div>

        <div className="flex gap-4 mb-8">
          <button 
            onClick={() => setTab('skins')}
            className={`flex-1 py-3 font-orbitron font-black text-xs uppercase border-b-2 transition-all ${
              tab === 'skins' ? 'border-cyan-500 text-cyan-400' : 'border-white/10 text-white/40'
            }`}
          >
            Skins
          </button>
          <button 
            onClick={() => setTab('boosters')}
            className={`flex-1 py-3 font-orbitron font-black text-xs uppercase border-b-2 transition-all ${
              tab === 'boosters' ? 'border-pink-500 text-pink-400' : 'border-white/10 text-white/40'
            }`}
          >
            Boosters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto pb-20 scrollbar-hide">
          {tab === 'skins' ? (
            SKINS.map((skin) => {
              const unlocked = stats.unlockedSkins.includes(skin.id);
              const active = stats.activeSkin === skin.id;
              const canAfford = stats.coins >= skin.price;

              return (
                <div key={skin.id} className={`p-6 rounded-2xl border-2 transition-all ${
                  active ? 'border-cyan-500 bg-cyan-500/5' : unlocked ? 'border-white/10 bg-white/5' : 'border-white/5 bg-black'
                }`}>
                  <div className="flex flex-col items-center mb-6">
                    <div className="w-16 h-16 rounded-lg mb-4" style={{ backgroundColor: skin.color, boxShadow: `0 0 20px ${skin.glow}` }} />
                    <h3 className="text-white font-orbitron font-bold uppercase">{skin.name}</h3>
                  </div>

                  {active ? (
                    <div className="w-full text-center py-3 bg-cyan-500 text-black font-orbitron font-black text-xs uppercase rounded-xl">Equipped</div>
                  ) : unlocked ? (
                    <button onClick={() => onEquip(skin.id)} className="w-full py-3 bg-white/10 text-white font-orbitron font-bold text-xs uppercase rounded-xl hover:bg-white/20 transition-all">Equip</button>
                  ) : (
                    <button 
                      onClick={() => onPurchaseSkin(skin.id, skin.price)}
                      disabled={!canAfford}
                      className={`w-full py-3 font-orbitron font-black text-xs uppercase rounded-xl transition-all ${
                        canAfford ? 'bg-yellow-500 text-black hover:bg-yellow-400' : 'bg-white/5 text-white/20'
                      }`}
                    >
                      Buy: {skin.price} C
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            BOOSTERS.map((booster) => {
              const count = stats.ownedBoosters[booster.id] || 0;
              const canAfford = stats.coins >= booster.price;

              return (
                <div key={booster.id} className="p-6 rounded-2xl border-2 border-white/5 bg-white/[0.02] flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-white font-orbitron font-bold uppercase">{booster.name}</h3>
                    <span className="text-pink-500 font-orbitron text-[10px] font-bold">Owned: {count}</span>
                  </div>
                  <p className="text-white/40 font-orbitron text-[10px] mb-6 flex-grow">{booster.description}</p>
                  
                  <button 
                    onClick={() => onPurchaseBooster(booster.id, booster.price)}
                    disabled={!canAfford}
                    className={`w-full py-3 font-orbitron font-black text-xs uppercase rounded-xl transition-all ${
                      canAfford ? 'bg-pink-500 text-white hover:bg-pink-400' : 'bg-white/5 text-white/20'
                    }`}
                  >
                    Buy: {booster.price} C
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="absolute bottom-8 left-0 w-full px-6 flex justify-center">
         <p className="text-white/30 font-orbitron text-[10px] uppercase tracking-widest text-center">
           {tab === 'skins' ? "Equip skins to change appearance" : "Boosters provide temporary power-ups"}
         </p>
      </div>
    </div>
  );
};

export default Shop;
