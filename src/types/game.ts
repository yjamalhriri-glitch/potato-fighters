export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';

export type WeaponCategory = 'Blade' | 'Heavy' | 'Polearm' | 'Ranged' | 'Culinary';

export type WeaponSpecial =
  | 'none'
  | 'burn'
  | 'frost'
  | 'shock'
  | 'lifesteal'
  | 'crit'
  | 'aoe'
  | 'pierce';

export type WeaponShape =
  | 'sword'
  | 'katana'
  | 'cleaver'
  | 'axe'
  | 'hammer'
  | 'club'
  | 'spear'
  | 'scythe'
  | 'bow'
  | 'wand'
  | 'fork'
  | 'pan'
  | 'spatula'
  | 'whisk'
  | 'lance';

export type HeadgearStyle =
  | 'none'
  | 'headband'
  | 'crown'
  | 'helmet'
  | 'ninja'
  | 'pirate'
  | 'chef'
  | 'wizard'
  | 'viking'
  | 'halo'
  | 'horns'
  | 'cap'
  | 'samurai'
  | 'astronaut'
  | 'fedora';

export type EyeStyle = 'fierce' | 'calm' | 'visor' | 'glowing' | 'cyclops' | 'wink' | 'scarred';

export type MouthStyle = 'grit' | 'smirk' | 'fangs' | 'stoic' | 'mustache' | 'mask';

export type OutfitStyle = 'none' | 'belt' | 'armor' | 'cape' | 'scarf' | 'apron' | 'robe' | 'sash';

export interface PotatoSkin {
  id: string;
  index: number;
  name: string;
  rarity: Rarity;
  price: number;
  baseColor: string;
  shadeColor: string;
  spotColor: string;
  eyeStyle: EyeStyle;
  mouthStyle: MouthStyle;
  headgear: HeadgearStyle;
  headgearColor: string;
  outfit: OutfitStyle;
  outfitColor: string;
  auraColor: string | null;
  description: string;
}

export interface PotatoWeapon {
  id: string;
  index: number;
  name: string;
  category: WeaponCategory;
  rarity: Rarity;
  price: number;
  damage: number;
  speed: number; // swings per second factor (0.7 to 1.6)
  range: number; // pixels (55 to 170)
  knockback: number;
  special: WeaponSpecial;
  shape: WeaponShape;
  color: string;
  accentColor: string;
  description: string;
}

export type UpgradeKey =
  | 'vitality'
  | 'fury'
  | 'reflex'
  | 'precision'
  | 'peel'
  | 'sprout';

export interface UpgradeTrack {
  key: UpgradeKey;
  name: string;
  description: string;
  maxLevel: number;
  baseBossCoinCost: number;
  perLevelBonusLabel: string;
}

export interface StoryChapter {
  id: string;
  chapterNumber: number;
  title: string;
  bossName: string;
  bossTitle: string;
  bossSkinId: string;
  bossWeaponId: string;
  bossHp: number;
  bossDamageScale: number;
  bossSpeedScale: number;
  rewardPotatoCoins: number;
  rewardBossCoins: number;
  arenaTint: string;
  introQuote: string;
  difficultyLabel: string;
}

export interface DailyRewardDay {
  day: number;
  label: string;
  potatoCoins: number;
  bossCoins: number;
  bonusText: string;
}

export type GameMode =
  | 'story'
  | 'ranked'
  | 'online'
  | 'private'
  | 'skirmish'
  | 'practice'
  | 'tournament';

export type SkirmishFormat = '1v1' | '2v2' | 'ffa4';
export type AiDifficulty = 'easy' | 'normal' | 'hard' | 'nightmare';

export type GameScreenState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export interface PlayerUpgrades {
  vitality: number;
  fury: number;
  reflex: number;
  precision: number;
  peel: number;
  sprout: number;
}

export interface FriendEntry {
  id: string;
  name: string;
  syncCode: string;
  rankTier: string;
  mmr: number;
}

export interface PlayerProfile {
  id: string;
  syncCode: string;
  pin: string;
  displayName: string;
  potatoCoins: number;
  bossCoins: number;
  equippedSkinId: string;
  equippedWeaponId: string;
  unlockedSkinIds: string[];
  unlockedWeaponIds: string[];
  upgrades: PlayerUpgrades;
  mmr: number;
  wins: number;
  losses: number;
  storyClearedChapter: number; // 0..6
  dailyStreak: number; // 0..7
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  tournamentWins: number;
  tournamentWeekId: string;
  tournamentStage: number; // 0, 1, 2, 3 (3 = Champion)
  friends: FriendEntry[];
  updatedAt: number;
}

export interface LeaderboardEntry {
  id: string;
  displayName: string;
  mmr: number;
  rankTier: string;
  wins: number;
  losses: number;
  storyClearedChapter: number;
  equippedSkinId: string;
  equippedWeaponId: string;
  tournamentWins: number;
}

export interface WeeklyTournamentState {
  weekId: string;
  title: string;
  endsAt: number;
  prizePotatoCoins: number;
  prizeBossCoins: number;
  exclusiveSkinId: string;
  exclusiveWeaponId: string;
  challengers: {
    round: number;
    name: string;
    skinId: string;
    weaponId: string;
    mmr: number;
  }[];
  topHolders: {
    displayName: string;
    wins: number;
    mmr: number;
  }[];
}

export interface MatchConfig {
  mode: GameMode;
  chapterId?: string;
  aiDifficulty?: AiDifficulty;
  practiceDummy?: boolean;
  skirmishFormat?: SkirmishFormat;
  tournamentRound?: number;
  onlineRoomCode?: string;
  isRoomHost?: boolean;
  opponentProfile?: {
    id: string;
    displayName: string;
    skinId: string;
    weaponId: string;
    mmr: number;
  };
}

export interface MatchResult {
  won: boolean;
  mode: GameMode;
  potatoCoinsEarned: number;
  bossCoinsEarned: number;
  mmrDelta: number;
  damageDealt: number;
  hitsLanded: number;
  durationSec: number;
  summaryText: string;
  chapterCleared?: number;
  tournamentRoundCleared?: number;
  bonusUnlockedSkinId?: string;
  bonusUnlockedWeaponId?: string;
}

export interface HudSnapshot {
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  playerMaxStamina: number;
  playerSpecialCd: number;
  playerSpecialMaxCd: number;
  opponentName: string;
  opponentHp: number;
  opponentMaxHp: number;
  remainingEnemies: number;
  timeRemaining: number;
  comboCount: number;
  dps: number;
  roundLabel: string;
}

export interface VoicePeerInfo {
  peerId: string;
  displayName: string;
  muted: boolean;
  speaking: boolean;
}
