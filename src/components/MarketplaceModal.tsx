import { useMemo, useState } from 'react';
import { Check, Search, ShoppingBag, Swords, X } from 'lucide-react';
import {
  SKINS_CATALOG,
  WEAPONS_CATALOG,
  getSkinById,
  getWeaponById,
} from '../data/catalog';
import type { PlayerProfile, Rarity, WeaponCategory } from '../types/game';
import { PotatoPreviewCanvas } from './PotatoPreviewCanvas';

interface Props {
  profile: PlayerProfile;
  onBuySkin: (skinId: string, price: number) => void;
  onEquipSkin: (skinId: string) => void;
  onBuyWeapon: (weaponId: string, price: number) => void;
  onEquipWeapon: (weaponId: string) => void;
  onClose: () => void;
}

const RARITIES: Array<'All' | Rarity> = ['All', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
const CATEGORIES: Array<'All' | WeaponCategory> = ['All', 'Blade', 'Heavy', 'Polearm', 'Ranged', 'Culinary'];

export function MarketplaceModal({
  profile,
  onBuySkin,
  onEquipSkin,
  onBuyWeapon,
  onEquipWeapon,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'skins' | 'weapons'>('skins');
  const [rarityFilter, setRarityFilter] = useState<'All' | Rarity>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WeaponCategory>('All');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'owned'>('all');
  const [search, setSearch] = useState('');
  const [previewSkinId, setPreviewSkinId] = useState(profile.equippedSkinId);
  const [previewWeaponId, setPreviewWeaponId] = useState(profile.equippedWeaponId);

  const previewSkin = getSkinById(previewSkinId);
  const previewWeapon = getWeaponById(previewWeaponId);

  const filteredSkins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKINS_CATALOG.filter((s) => {
      if (rarityFilter !== 'All' && s.rarity !== rarityFilter) return false;
      if (ownershipFilter === 'owned' && !profile.unlockedSkinIds.includes(s.id)) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.headgear.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rarityFilter, ownershipFilter, search, profile.unlockedSkinIds]);

  const filteredWeapons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WEAPONS_CATALOG.filter((w) => {
      if (rarityFilter !== 'All' && w.rarity !== rarityFilter) return false;
      if (categoryFilter !== 'All' && w.category !== categoryFilter) return false;
      if (ownershipFilter === 'owned' && !profile.unlockedWeaponIds.includes(w.id)) return false;
      if (q && !w.name.toLowerCase().includes(q) && !w.special.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rarityFilter, categoryFilter, ownershipFilter, search, profile.unlockedWeaponIds]);

  const rarityColor = (r: Rarity) => {
    switch (r) {
      case 'Mythic':
        return 'text-amber-300';
      case 'Legendary':
        return 'text-orange-400';
      case 'Epic':
        return 'text-sky-400';
      case 'Rare':
        return 'text-emerald-400';
      default:
        return 'text-[#B8A994]';
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#14110F]/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-6xl h-[90vh] bg-[#1E1916] border border-[#FAF3E0]/15 rounded-xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[#FAF3E0]/10">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#FAF3E0]">
              Armory & Skin Marketplace
            </h2>
            <span className="text-xs text-[#B8A994] font-mono-num">
              {profile.unlockedSkinIds.length}/100 Skins · {profile.unlockedWeaponIds.length}/100 Weapons
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="font-mono-num text-sm font-bold text-amber-400">
              {profile.potatoCoins} Potato Coins
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] text-[#FAF3E0] transition-colors"
              aria-label="Close Marketplace"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Split: Left Live Fighter Preview + Right 100-Item Catalog */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Left Preview Column */}
          <div className="lg:w-72 shrink-0 p-5 border-b lg:border-b-0 lg:border-r border-[#FAF3E0]/10 bg-[#181411] flex flex-col justify-between">
            <div>
              <div className="text-xs text-[#B8A994] mb-2">Live Loadout Preview</div>
              <div className="bg-[#241E1A] border border-[#FAF3E0]/10 rounded-xl p-3 mb-4">
                <PotatoPreviewCanvas skin={previewSkin} weapon={previewWeapon} size={156} />
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-xs text-[#B8A994]">Selected Skin #{previewSkin.index}</div>
                  <div className="font-semibold text-[#FAF3E0]">{previewSkin.name}</div>
                  <div className={`text-xs ${rarityColor(previewSkin.rarity)}`}>
                    {previewSkin.rarity} · {previewSkin.headgear === 'none' ? 'No headgear' : previewSkin.headgear}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#FAF3E0]/10">
                  <div className="text-xs text-[#B8A994]">Selected Weapon #{previewWeapon.index}</div>
                  <div className="font-semibold text-[#FAF3E0]">{previewWeapon.name}</div>
                  <div className="text-xs text-[#B8A994] font-mono-num">
                    DMG {previewWeapon.damage} · SPD {previewWeapon.speed}x · RNG {previewWeapon.range}
                  </div>
                  {previewWeapon.special !== 'none' && (
                    <div className="text-xs text-amber-400 capitalize mt-0.5">
                      Effect: {previewWeapon.special}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#FAF3E0]/10 text-xs text-[#B8A994]">
              Click any item on the right to preview it live in 60fps before unlocking.
            </div>
          </div>

          {/* Right Catalog Grid */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Controls & Filters */}
            <div className="p-4 border-b border-[#FAF3E0]/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#14110F] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setTab('skins')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      tab === 'skins'
                        ? 'bg-amber-500 text-[#14110F]'
                        : 'text-[#B8A994] hover:text-[#FAF3E0]'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Skins (100)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('weapons')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      tab === 'weapons'
                        ? 'bg-amber-500 text-[#14110F]'
                        : 'text-[#B8A994] hover:text-[#FAF3E0]'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Weapons (100)
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-1 max-w-xs">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#B8A994] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={`Search 100 ${tab}...`}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#14110F] border border-[#FAF3E0]/15 rounded-lg text-[#FAF3E0] placeholder-[#B8A994]/60 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOwnershipFilter((v) => (v === 'all' ? 'owned' : 'all'))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap ${
                      ownershipFilter === 'owned'
                        ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                        : 'bg-[#14110F] border-[#FAF3E0]/15 text-[#B8A994]'
                    }`}
                  >
                    Owned Only
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {RARITIES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRarityFilter(r)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      rarityFilter === r
                        ? 'bg-[#332B25] text-[#FAF3E0] border border-amber-500/60'
                        : 'text-[#B8A994] hover:text-[#FAF3E0]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
                {tab === 'weapons' && (
                  <>
                    <span className="text-[#B8A994]/40 mx-1">|</span>
                    {CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategoryFilter(c)}
                        className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                          categoryFilter === c
                            ? 'bg-[#332B25] text-amber-300 border border-amber-500/60'
                            : 'text-[#B8A994] hover:text-[#FAF3E0]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Scrollable Grid */}
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
              {tab === 'skins'
                ? filteredSkins.map((skin) => {
                    const owned = profile.unlockedSkinIds.includes(skin.id);
                    const equipped = profile.equippedSkinId === skin.id;
                    const canAfford = profile.potatoCoins >= skin.price;

                    return (
                      <div
                        key={skin.id}
                        onClick={() => setPreviewSkinId(skin.id)}
                        className={`p-3.5 rounded-lg border cursor-pointer transition-colors flex flex-col justify-between gap-3 ${
                          previewSkinId === skin.id
                            ? 'bg-[#2A221C] border-amber-500/60'
                            : 'bg-[#241E1A] border-[#FAF3E0]/10 hover:border-[#FAF3E0]/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className={`text-xs font-medium ${rarityColor(skin.rarity)}`}>
                              #{skin.index} · {skin.rarity}
                            </div>
                            <div className="font-semibold text-sm text-[#FAF3E0] truncate">
                              {skin.name}
                            </div>
                            <div className="text-xs text-[#B8A994] mt-0.5 line-clamp-2">
                              {skin.description}
                            </div>
                          </div>
                          <div
                            className="w-8 h-9 rounded-full shrink-0 border-2 border-[#14110F]"
                            style={{ backgroundColor: skin.baseColor }}
                          />
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#FAF3E0]/10">
                          <span className="font-mono-num text-xs text-amber-400">
                            {owned ? 'Unlocked' : `${skin.price} Coins`}
                          </span>
                          {equipped ? (
                            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              Equipped
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewSkinId(skin.id);
                                onEquipSkin(skin.id);
                              }}
                              className="px-3 py-1 rounded bg-[#332B25] hover:bg-[#443931] text-xs font-semibold text-[#FAF3E0] transition-colors"
                            >
                              Equip
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewSkinId(skin.id);
                                onBuySkin(skin.id, skin.price);
                              }}
                              className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                                canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-[#14110F]'
                                  : 'bg-[#181411] text-[#B8A994]/50 cursor-not-allowed'
                              }`}
                            >
                              Buy Skin
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                : filteredWeapons.map((weapon) => {
                    const owned = profile.unlockedWeaponIds.includes(weapon.id);
                    const equipped = profile.equippedWeaponId === weapon.id;
                    const canAfford = profile.potatoCoins >= weapon.price;

                    return (
                      <div
                        key={weapon.id}
                        onClick={() => setPreviewWeaponId(weapon.id)}
                        className={`p-3.5 rounded-lg border cursor-pointer transition-colors flex flex-col justify-between gap-3 ${
                          previewWeaponId === weapon.id
                            ? 'bg-[#2A221C] border-amber-500/60'
                            : 'bg-[#241E1A] border-[#FAF3E0]/10 hover:border-[#FAF3E0]/25'
                        }`}
                      >
                        <div>
                          <div className={`text-xs font-medium ${rarityColor(weapon.rarity)}`}>
                            #{weapon.index} · {weapon.rarity} · {weapon.category}
                          </div>
                          <div className="font-semibold text-sm text-[#FAF3E0] truncate mt-0.5">
                            {weapon.name}
                          </div>
                          <div className="font-mono-num text-xs text-[#B8A994] mt-1">
                            DMG {weapon.damage} · SPD {weapon.speed}x · KB {weapon.knockback}
                          </div>
                          {weapon.special !== 'none' && (
                            <div className="text-xs text-amber-400 capitalize mt-0.5">
                              Special: {weapon.special}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#FAF3E0]/10">
                          <span className="font-mono-num text-xs text-amber-400">
                            {owned ? 'Unlocked' : `${weapon.price} Coins`}
                          </span>
                          {equipped ? (
                            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              Equipped
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewWeaponId(weapon.id);
                                onEquipWeapon(weapon.id);
                              }}
                              className="px-3 py-1 rounded bg-[#332B25] hover:bg-[#443931] text-xs font-semibold text-[#FAF3E0] transition-colors"
                            >
                              Equip
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewWeaponId(weapon.id);
                                onBuyWeapon(weapon.id, weapon.price);
                              }}
                              className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                                canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-[#14110F]'
                                  : 'bg-[#181411] text-[#B8A994]/50 cursor-not-allowed'
                              }`}
                            >
                              Buy Weapon
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
