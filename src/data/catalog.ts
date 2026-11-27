import type {
  DailyRewardDay,
  EyeStyle,
  HeadgearStyle,
  MouthStyle,
  OutfitStyle,
  PotatoSkin,
  PotatoWeapon,
  Rarity,
  StoryChapter,
  UpgradeTrack,
  WeaponCategory,
  WeaponShape,
  WeaponSpecial,
} from '../types/game';

const SKIN_ADJECTIVES = [
  'Russet', 'Yukon', 'Crispy', 'Mashed', 'Baked', 'Roasted', 'Golden', 'Truffle',
  'Smoked', 'Garlic', 'Poutine', 'Latke', 'Gnocchi', 'Scalloped', 'Chili', 'Cheddar',
  'Pepper', 'Smashed', 'Steamed', 'Waffle', 'Curly', 'Hash', 'Tater', 'Saffron',
  'Crimson', 'Obsidian', 'Jade', 'Cobalt', 'Ember', 'Frost', 'Thunder', 'Solar',
  'Lunar', 'Shadow', 'Iron', 'Bronze', 'Silver', 'Platinum', 'Velvet', 'Spiced',
  'Honey', 'Maple', 'Battered', 'Cajun', 'Wasabi', 'Sesame', 'Ginger', 'Herb',
  'Royal', 'Imperial',
];

const SKIN_TITLES = [
  'Rookie', 'Brawler', 'Knight', 'Samurai', 'Ninja', 'Pirate', 'Monk', 'Gladiator',
  'Bandit', 'Baron', 'Shogun', 'Paladin', 'Berserker', 'Sentinel', 'Ranger', 'Champion',
  'Warden', 'Vanguard', 'Duellist', 'Stalker', 'Titan', 'Warlord', 'Mercenary', 'Outlaw',
  'Sorcerer', 'Alchemist', 'Chef', 'Butcher', 'Captain', 'Crusader', 'Nomad', 'Spartan',
  'Viking', 'Corsair', 'Daimyo', 'Ronin', 'Templar', 'Oracle', 'Reaper', 'Monarch',
  'Emperor', 'General', 'Marshal', 'Squire', 'Striker', 'Breaker', 'Crusher', 'Legend',
  'Phantom', 'Sovereign',
];

const POTATO_PALETTES: Array<{ base: string; shade: string; spot: string }> = [
  { base: '#C68B45', shade: '#8C5B24', spot: '#734517' }, // Classic Russet
  { base: '#E6B655', shade: '#B58128', spot: '#94661B' }, // Yukon Gold
  { base: '#D97B48', shade: '#9E4B23', spot: '#7A3413' }, // Sweet Potato
  { base: '#8B62A8', shade: '#5A3B73', spot: '#3F2754' }, // Purple Peruvian
  { base: '#D4B483', shade: '#9E7D4F', spot: '#785D37' }, // Fingerling Cream
  { base: '#B5533C', shade: '#7D3020', spot: '#591F13' }, // Red Pontiac
  { base: '#6F7D5C', shade: '#48543A', spot: '#333D28' }, // Herb Moss
  { base: '#5A6778', shade: '#394352', spot: '#262D38' }, // Slate Ash
  { base: '#E59A38', shade: '#AE6816', spot: '#854B0B' }, // Cheddar Crisp
  { base: '#9A7858', shade: '#664B33', spot: '#473320' }, // Roasted Umber
];

const HEADGEARS: HeadgearStyle[] = [
  'none', 'headband', 'cap', 'chef', 'helmet', 'ninja', 'pirate', 'viking',
  'samurai', 'wizard', 'fedora', 'horns', 'astronaut', 'halo', 'crown',
];

const EYE_STYLES: EyeStyle[] = ['fierce', 'calm', 'visor', 'glowing', 'cyclops', 'wink', 'scarred'];
const MOUTH_STYLES: MouthStyle[] = ['grit', 'smirk', 'fangs', 'stoic', 'mustache', 'mask'];
const OUTFITS: OutfitStyle[] = ['none', 'belt', 'sash', 'scarf', 'apron', 'armor', 'cape', 'robe'];

const HEADGEAR_COLORS = [
  '#DC2626', '#F59E0B', '#2563EB', '#10B981', '#E2E8F0', '#7C3AED', '#EA580C', '#0F766E',
];

function getRarityForIndex(index: number): { rarity: Rarity; skinPrice: number; weaponPrice: number } {
  if (index === 0) return { rarity: 'Common', skinPrice: 0, weaponPrice: 0 };
  if (index < 30) return { rarity: 'Common', skinPrice: 25 + (index % 7) * 5, weaponPrice: 25 + (index % 7) * 5 };
  if (index < 60) return { rarity: 'Rare', skinPrice: 80 + (index % 8) * 10, weaponPrice: 85 + (index % 8) * 10 };
  if (index < 82) return { rarity: 'Epic', skinPrice: 180 + (index % 6) * 20, weaponPrice: 190 + (index % 6) * 20 };
  if (index < 95) return { rarity: 'Legendary', skinPrice: 340 + (index % 5) * 40, weaponPrice: 360 + (index % 5) * 40 };
  return { rarity: 'Mythic', skinPrice: 650 + (index % 5) * 75, weaponPrice: 680 + (index % 5) * 75 };
}

export const SKINS_CATALOG: PotatoSkin[] = Array.from({ length: 100 }, (_, i) => {
  const adj = SKIN_ADJECTIVES[i % SKIN_ADJECTIVES.length];
  const title = SKIN_TITLES[(i * 7 + Math.floor(i / 10)) % SKIN_TITLES.length];
  const name = i === 0 ? 'Russet Rookie' : i === 99 ? 'Mythic Yukon Sovereign' : `${adj} ${title}`;
  const palette = POTATO_PALETTES[i % POTATO_PALETTES.length];
  const { rarity, skinPrice } = getRarityForIndex(i);
  const headgear: HeadgearStyle = i === 0 ? 'headband' : HEADGEARS[(i * 3 + 1) % HEADGEARS.length];
  const eyeStyle: EyeStyle = i === 0 ? 'fierce' : EYE_STYLES[(i * 5) % EYE_STYLES.length];
  const mouthStyle: MouthStyle = i === 0 ? 'smirk' : MOUTH_STYLES[(i * 3) % MOUTH_STYLES.length];
  const outfit: OutfitStyle = i === 0 ? 'belt' : OUTFITS[(i * 2 + 1) % OUTFITS.length];
  const headgearColor = HEADGEAR_COLORS[i % HEADGEAR_COLORS.length];
  const outfitColor = HEADGEAR_COLORS[(i + 3) % HEADGEAR_COLORS.length];
  const auraColor =
    rarity === 'Mythic'
      ? '#FBBF24'
      : rarity === 'Legendary'
        ? '#F97316'
        : rarity === 'Epic'
          ? '#38BDF8'
          : null;

  return {
    id: `skin-${String(i + 1).padStart(3, '0')}`,
    index: i + 1,
    name,
    rarity,
    price: skinPrice,
    baseColor: palette.base,
    shadeColor: palette.shade,
    spotColor: palette.spot,
    eyeStyle,
    mouthStyle,
    headgear,
    headgearColor,
    outfit,
    outfitColor,
    auraColor,
    description:
      i === 0
        ? 'Battle-ready Idaho russet fighter with a crimson arena headband.'
        : `${rarity} tuber warrior forged in the Colosseum with ${headgear === 'none' ? 'bare crown' : headgear} gear.`,
  };
});

const WEAPON_TEMPLATES: Array<{
  category: WeaponCategory;
  shape: WeaponShape;
  nouns: string[];
  baseDmg: number;
  baseSpeed: number;
  baseRange: number;
  baseKb: number;
}> = [
  {
    category: 'Culinary',
    shape: 'spatula',
    nouns: ['Butter Knife', 'Iron Spatula', 'Grill Turner', 'Waffle Press', 'Tater Masher'],
    baseDmg: 14,
    baseSpeed: 1.25,
    baseRange: 72,
    baseKb: 165,
  },
  {
    category: 'Culinary',
    shape: 'pan',
    nouns: ['Cast Skillet', 'Deep Fryer Basket', 'Wok of Doom', 'Copper Saute', 'Roasting Pan'],
    baseDmg: 20,
    baseSpeed: 0.96,
    baseRange: 78,
    baseKb: 240,
  },
  {
    category: 'Culinary',
    shape: 'fork',
    nouns: ['Roast Fork', 'Trident Skewer', 'Fondue Pike', 'Carving Prong', 'Basting Spire'],
    baseDmg: 17,
    baseSpeed: 1.12,
    baseRange: 96,
    baseKb: 185,
  },
  {
    category: 'Blade',
    shape: 'sword',
    nouns: ['Peeler Blade', 'Arena Shortsword', 'Broadsword', 'Gladius', 'Saber'],
    baseDmg: 18,
    baseSpeed: 1.15,
    baseRange: 84,
    baseKb: 195,
  },
  {
    category: 'Blade',
    shape: 'katana',
    nouns: ['Crisp Katana', 'Tempura Edge', 'Wakizashi', 'Bamboo Slasher', 'Hash Blade'],
    baseDmg: 16,
    baseSpeed: 1.38,
    baseRange: 88,
    baseKb: 160,
  },
  {
    category: 'Blade',
    shape: 'cleaver',
    nouns: ['Chipper Cleaver', 'Butcher Hack', 'Chef Chopper', 'Wedge Splitter', 'Dicer'],
    baseDmg: 22,
    baseSpeed: 0.94,
    baseRange: 76,
    baseKb: 225,
  },
  {
    category: 'Heavy',
    shape: 'hammer',
    nouns: ['Mash Mallet', 'Starch Maul', 'Colosseum Hammer', 'Anvil Crusher', 'Crag Smasher'],
    baseDmg: 27,
    baseSpeed: 0.76,
    baseRange: 86,
    baseKb: 310,
  },
  {
    category: 'Heavy',
    shape: 'axe',
    nouns: ['Tuber Hatchet', 'Executioner Axe', 'Halberd Cleave', 'Timber Splitter', 'Fury Greataxe'],
    baseDmg: 25,
    baseSpeed: 0.82,
    baseRange: 88,
    baseKb: 275,
  },
  {
    category: 'Polearm',
    shape: 'spear',
    nouns: ['Skewer Spear', 'Sarissa Pike', 'Javelin', 'Boar Spear', 'Vanguard Lance'],
    baseDmg: 17,
    baseSpeed: 1.1,
    baseRange: 118,
    baseKb: 205,
  },
  {
    category: 'Polearm',
    shape: 'scythe',
    nouns: ['Harvest Scythe', 'Root Reaper', 'Crescent Sickle', 'Soil Slicer', 'Dusk Glaive'],
    baseDmg: 21,
    baseSpeed: 1.0,
    baseRange: 108,
    baseKb: 215,
  },
  {
    category: 'Ranged',
    shape: 'bow',
    nouns: ['Fry Slingbow', 'Spud Recurve', 'Crossbow', 'Salt Longbow', 'Chili Repeater'],
    baseDmg: 14,
    baseSpeed: 1.22,
    baseRange: 340,
    baseKb: 145,
  },
  {
    category: 'Ranged',
    shape: 'wand',
    nouns: ['Gravy Scepter', 'Peppercorn Rod', 'Starch Staff', 'Sizzle Wand', 'Truffle Catalyst'],
    baseDmg: 16,
    baseSpeed: 1.15,
    baseRange: 310,
    baseKb: 160,
  },
];

const WEAPON_PREFIXES = [
  'Seasoned', 'Tempered', 'Blazing', 'Frosted', 'Voltaic', 'Golden', 'Obsidian', 'Vampiric',
  'Imperial', 'Royal',
];

const WEAPON_SPECIALS: WeaponSpecial[] = [
  'none', 'burn', 'frost', 'shock', 'crit', 'lifesteal', 'aoe', 'pierce',
];

const WEAPON_COLORS: Array<[string, string]> = [
  ['#CBD5E1', '#64748B'], // Steel
  ['#F59E0B', '#B45309'], // Gold
  ['#EF4444', '#991B1B'], // Ember
  ['#38BDF8', '#0369A1'], // Frost
  ['#A855F7', '#6B21A8'], // Truffle Arcane
  ['#10B981', '#047857'], // Herb Jade
  ['#F97316', '#9A3412'], // Copper
  ['#E2E8F0', '#334155'], // Titanium
];

export const WEAPONS_CATALOG: PotatoWeapon[] = Array.from({ length: 100 }, (_, i) => {
  const tpl = WEAPON_TEMPLATES[i % WEAPON_TEMPLATES.length];
  const noun = tpl.nouns[Math.floor(i / WEAPON_TEMPLATES.length) % tpl.nouns.length];
  const prefix = WEAPON_PREFIXES[Math.floor(i / 12) % WEAPON_PREFIXES.length];
  const name = i === 0 ? 'Butter Knife' : i === 99 ? 'Sovereign Truffle Excalibur' : `${prefix} ${noun}`;
  const { rarity, weaponPrice } = getRarityForIndex(i);
  const rarityTierBoost =
    rarity === 'Common' ? 0 : rarity === 'Rare' ? 3 : rarity === 'Epic' ? 6 : rarity === 'Legendary' ? 9 : 13;

  const special: WeaponSpecial = i < 10 ? 'none' : WEAPON_SPECIALS[i % WEAPON_SPECIALS.length];
  const [color, accentColor] = WEAPON_COLORS[i % WEAPON_COLORS.length];

  return {
    id: `weapon-${String(i + 1).padStart(3, '0')}`,
    index: i + 1,
    name,
    category: tpl.category,
    rarity,
    price: weaponPrice,
    damage: tpl.baseDmg + rarityTierBoost + (i % 3),
    speed: Number((tpl.baseSpeed + (rarity === 'Mythic' ? 0.12 : 0)).toFixed(2)),
    range: tpl.baseRange + (rarity === 'Legendary' || rarity === 'Mythic' ? 8 : 0),
    knockback: tpl.baseKb + rarityTierBoost * 4,
    special,
    shape: tpl.shape,
    color,
    accentColor,
    description:
      i === 0
        ? 'Reliable starter kitchen blade. Light, snappy swings.'
        : `${rarity} ${tpl.category.toLowerCase()} weapon${special !== 'none' ? ` imbued with ${special}` : ''}.`,
  };
});

export const UPGRADE_TRACKS: UpgradeTrack[] = [
  {
    key: 'vitality',
    name: 'Thick Skin (Vitality)',
    description: 'Increases maximum HP in Story, Skirmish, and Practice battles.',
    maxLevel: 10,
    baseBossCoinCost: 2,
    perLevelBonusLabel: '+18 Max HP / lvl',
  },
  {
    key: 'fury',
    name: 'Starch Fury (Attack)',
    description: 'Boosts base melee and ranged weapon damage.',
    maxLevel: 10,
    baseBossCoinCost: 2,
    perLevelBonusLabel: '+6% Damage / lvl',
  },
  {
    key: 'reflex',
    name: 'Crisp Reflex (Agility)',
    description: 'Increases arena movement speed and dash distance.',
    maxLevel: 10,
    baseBossCoinCost: 2,
    perLevelBonusLabel: '+4% Speed / lvl',
  },
  {
    key: 'precision',
    name: 'Golden Eye (Crit)',
    description: 'Raises critical hit chance for 1.65x heavy impact strikes.',
    maxLevel: 10,
    baseBossCoinCost: 3,
    perLevelBonusLabel: '+3.5% Crit / lvl',
  },
  {
    key: 'peel',
    name: 'Iron Peel (Armor)',
    description: 'Reduces incoming damage taken from bosses and enemy fighters.',
    maxLevel: 10,
    baseBossCoinCost: 3,
    perLevelBonusLabel: '+3% Armor / lvl',
  },
  {
    key: 'sprout',
    name: 'Turbo Sprout (Cooldown)',
    description: 'Speeds up stamina recovery and Special Ability cooldown.',
    maxLevel: 10,
    baseBossCoinCost: 2,
    perLevelBonusLabel: '-5% Cooldown / lvl',
  },
];

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'chapter-1',
    chapterNumber: 1,
    title: 'Chapter 1: The Cellar Pit',
    bossName: 'Barnaby the Boiled',
    bossTitle: 'Cellar Enforcer',
    bossSkinId: 'skin-015',
    bossWeaponId: 'weapon-007',
    bossHp: 170,
    bossDamageScale: 0.85,
    bossSpeedScale: 0.9,
    rewardPotatoCoins: 45,
    rewardBossCoins: 3,
    arenaTint: '#2E2318',
    introQuote: 'Nobody leaves the root cellar unpeeled!',
    difficultyLabel: 'Appetizer',
  },
  {
    id: 'chapter-2',
    chapterNumber: 2,
    title: 'Chapter 2: Skillet Row',
    bossName: 'Chef Sizzle',
    bossTitle: 'Master of the Cast Iron',
    bossSkinId: 'skin-028',
    bossWeaponId: 'weapon-014',
    bossHp: 230,
    bossDamageScale: 1.0,
    bossSpeedScale: 1.0,
    rewardPotatoCoins: 65,
    rewardBossCoins: 4,
    arenaTint: '#36211A',
    introQuote: 'Hope you like it extra crispy, rookie.',
    difficultyLabel: 'Medium Rare',
  },
  {
    id: 'chapter-3',
    chapterNumber: 3,
    title: 'Chapter 3: Bamboo Fryer Dojo',
    bossName: 'Hashbrown Kensei',
    bossTitle: 'Blademaster of Crunch',
    bossSkinId: 'skin-045',
    bossWeaponId: 'weapon-041',
    bossHp: 295,
    bossDamageScale: 1.15,
    bossSpeedScale: 1.12,
    rewardPotatoCoins: 90,
    rewardBossCoins: 5,
    arenaTint: '#232821',
    introQuote: 'My blade slices faster than hot oil pops.',
    difficultyLabel: 'Spicy',
  },
  {
    id: 'chapter-4',
    chapterNumber: 4,
    title: 'Chapter 4: Frostbite Pantry',
    bossName: 'Duchess Gnocchi',
    bossTitle: 'Frozen Starch Sovereign',
    bossSkinId: 'skin-068',
    bossWeaponId: 'weapon-072',
    bossHp: 370,
    bossDamageScale: 1.3,
    bossSpeedScale: 1.15,
    rewardPotatoCoins: 120,
    rewardBossCoins: 7,
    arenaTint: '#1C2632',
    introQuote: 'Freeze-dried and twice as deadly.',
    difficultyLabel: 'Brutal',
  },
  {
    id: 'chapter-5',
    chapterNumber: 5,
    title: 'Chapter 5: Obsidian Oven',
    bossName: 'Warchief Cheddar',
    bossTitle: 'Molten Pit Champion',
    bossSkinId: 'skin-086',
    bossWeaponId: 'weapon-084',
    bossHp: 460,
    bossDamageScale: 1.45,
    bossSpeedScale: 1.22,
    rewardPotatoCoins: 160,
    rewardBossCoins: 9,
    arenaTint: '#331A16',
    introQuote: 'Four hundred degrees of pure molten fury!',
    difficultyLabel: 'Inferno',
  },
  {
    id: 'chapter-6',
    chapterNumber: 6,
    title: 'Chapter 6: Golden Colosseum Finale',
    bossName: 'Emperor Yukon Gold',
    bossTitle: 'Undisputed King of Tubers',
    bossSkinId: 'skin-100',
    bossWeaponId: 'weapon-100',
    bossHp: 580,
    bossDamageScale: 1.65,
    bossSpeedScale: 1.3,
    rewardPotatoCoins: 250,
    rewardBossCoins: 15,
    arenaTint: '#2B2214',
    introQuote: 'Bow before the Golden Sovereign of the Arena!',
    difficultyLabel: 'Mythic Boss',
  },
];

export const DAILY_REWARDS: DailyRewardDay[] = [
  { day: 1, label: 'Day 1', potatoCoins: 35, bossCoins: 1, bonusText: 'Welcome Starch' },
  { day: 2, label: 'Day 2', potatoCoins: 50, bossCoins: 2, bonusText: 'Crispy Momentum' },
  { day: 3, label: 'Day 3', potatoCoins: 75, bossCoins: 2, bonusText: 'Arena Ration' },
  { day: 4, label: 'Day 4', potatoCoins: 100, bossCoins: 3, bonusText: 'Golden Bag' },
  { day: 5, label: 'Day 5', potatoCoins: 125, bossCoins: 4, bonusText: 'Chef Cache' },
  { day: 6, label: 'Day 6', potatoCoins: 160, bossCoins: 5, bonusText: 'Champion Chest' },
  { day: 7, label: 'Day 7', potatoCoins: 250, bossCoins: 10, bonusText: 'Mythic Jackpot' },
];

export function getSkinById(id: string): PotatoSkin {
  return SKINS_CATALOG.find((s) => s.id === id) ?? SKINS_CATALOG[0];
}

export function getWeaponById(id: string): PotatoWeapon {
  return WEAPONS_CATALOG.find((w) => w.id === id) ?? WEAPONS_CATALOG[0];
}

export function getRankTier(mmr: number): string {
  if (mmr >= 2100) return 'Mythic Yukon';
  if (mmr >= 1750) return 'Diamond Tater';
  if (mmr >= 1450) return 'Platinum Mash';
  if (mmr >= 1200) return 'Gold Hash';
  if (mmr >= 1000) return 'Silver Fry';
  return 'Bronze Spud';
}
