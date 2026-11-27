import { useEffect, useState } from 'react';
import {
  Calendar,
  Cloud,
  Flame,
  Globe,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getRankTier, getSkinById, getWeaponById } from '../data/catalog';
import type { MatchConfig, PlayerProfile } from '../types/game';
import { PotatoPreviewCanvas } from './PotatoPreviewCanvas';

interface Props {
  profile: PlayerProfile;
  dailyAvailable: boolean;
  onQuickPlay: (config: MatchConfig) => void;
  onOpenStory: () => void;
  onOpenUpgrades: () => void;
  onOpenMarketplace: () => void;
  onOpenOnline: (tab: 'online' | 'private' | 'tournament') => void;
  onOpenPractice: () => void;
  onOpenLeaderboard: (tab: 'leaderboard' | 'sync') => void;
  onOpenDaily: () => void;
}

export function TitleScreen({
  profile,
  dailyAvailable,
  onQuickPlay,
  onOpenStory,
  onOpenUpgrades,
  onOpenMarketplace,
  onOpenOnline,
  onOpenPractice,
  onOpenLeaderboard,
  onOpenDaily,
}: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const [muted, setMuted] = useState(soundEngine.isMuted());

  const skin = getSkinById(profile.equippedSkinId);
  const weapon = getWeaponById(profile.equippedWeaponId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        soundEngine.playClick();
        onQuickPlay({ mode: 'skirmish', skirmishFormat: '1v1', aiDifficulty: 'normal' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onQuickPlay]);

  const toggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#14110F] flex flex-col justify-between">
      {/* Illustrated Arena Key-Art Backdrop */}
      {!imgFailed && (
        <img
          src="/src/assets/images/potato_title_backdrop_1795772278208.jpg"
          alt="Potato Fighters Colosseum Arena"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#14110F] via-[#14110F]/82 to-[#14110F]/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#14110F] via-transparent to-[#14110F]/60" />

      {/* Top Utility Strip (Compact Game Shell Status — No Website Navbar) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 sm:px-8 pt-4 sm:pt-6">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <span className="font-semibold text-[#FAF3E0]">{profile.displayName}</span>
          <span className="text-[#B8A994]" aria-hidden="true">·</span>
          <span className="font-mono-num text-amber-400 font-bold">
            {profile.potatoCoins} Potato Coins
          </span>
          <span className="text-[#B8A994]" aria-hidden="true">·</span>
          <span className="font-mono-num text-orange-400 font-bold">
            {profile.bossCoins} Boss Coins
          </span>
          <span className="hidden sm:inline text-[#B8A994]" aria-hidden="true">·</span>
          <span className="hidden sm:inline font-mono-num text-[#B8A994]">
            {getRankTier(profile.mmr)} ({profile.mmr} MMR)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenDaily();
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              dailyAvailable
                ? 'bg-amber-500 border-amber-400 text-[#14110F]'
                : 'bg-[#1E1916]/90 border-[#FAF3E0]/15 text-[#FAF3E0] hover:border-amber-500/60'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {dailyAvailable ? 'Claim Daily Reward' : 'Daily Rewards'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLeaderboard('sync');
            }}
            className="px-3 py-1.5 rounded-lg bg-[#1E1916]/90 border border-[#FAF3E0]/15 hover:border-sky-400/60 text-xs font-semibold text-[#FAF3E0] flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-400" />
            Cloud Sync
          </button>

          <button
            type="button"
            onClick={toggleMute}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="p-2 rounded-lg bg-[#1E1916]/90 border border-[#FAF3E0]/15 text-[#FAF3E0] hover:border-amber-500/60 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Title Stage */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row items-center justify-between gap-6 px-5 sm:px-8 max-w-7xl w-full mx-auto py-4 overflow-y-auto lg:overflow-visible">
        {/* Left Calm Negative Space: Bespoke SVG Lockup + Primary CTA + Modes */}
        <div className="w-full max-w-xl space-y-5 my-auto">
          {/* Bespoke Inline SVG Title Lockup */}
          <div>
            <svg
              viewBox="0 0 540 118"
              className="w-full max-w-[460px] h-auto"
              role="img"
              aria-label="Potato Fighters"
            >
              <defs>
                <linearGradient id="taterGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="55%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
              </defs>
              <text
                x="4"
                y="54"
                fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                fontWeight="800"
                fontSize="58"
                letterSpacing="-1.5"
                fill="#14110F"
                stroke="#14110F"
                strokeWidth="8"
              >
                POTATO
              </text>
              <text
                x="4"
                y="54"
                fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                fontWeight="800"
                fontSize="58"
                letterSpacing="-1.5"
                fill="url(#taterGold)"
              >
                POTATO
              </text>
              <text
                x="6"
                y="104"
                fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                fontWeight="800"
                fontSize="50"
                letterSpacing="2"
                fill="#14110F"
                stroke="#14110F"
                strokeWidth="7"
              >
                FIGHTERS
              </text>
              <text
                x="6"
                y="104"
                fontFamily="Bricolage Grotesque, system-ui, sans-serif"
                fontWeight="800"
                fontSize="50"
                letterSpacing="2"
                fill="#FAF3E0"
              >
                FIGHTERS
              </text>
            </svg>
            <p className="text-sm text-[#B8A994] mt-1 max-w-md">
              100 Skins · 100 Weapons · Story Bosses · Ranked PvP · Weekly Tournaments · Voice-Enabled Friend Matches
            </p>
          </div>

          {/* Primary Start CTA */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onQuickPlay({ mode: 'skirmish', skirmishFormat: '1v1', aiDifficulty: 'normal' });
              }}
              className="px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#14110F] font-display text-lg font-extrabold flex items-center gap-2.5 transition-transform active:scale-95 whitespace-nowrap"
            >
              <Swords className="w-5 h-5" />
              Enter Arena
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenMarketplace();
              }}
              className="px-5 py-3.5 rounded-xl bg-[#241E1A]/95 hover:bg-[#332B25] border border-[#FAF3E0]/15 text-[#FAF3E0] text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              Marketplace (100/100)
            </button>
          </div>

          {/* Compact Mode Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenStory();
              }}
              className="p-3 rounded-xl bg-[#1E1916]/90 hover:bg-[#2A221C] border border-[#FAF3E0]/12 hover:border-amber-500/50 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400">
                <Flame className="w-3.5 h-3.5" />
                Story Mode
              </div>
              <div className="text-[11px] text-[#B8A994] mt-0.5">
                Bosses & Boss Coins ({profile.storyClearedChapter}/6)
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenOnline('online');
              }}
              className="p-3 rounded-xl bg-[#1E1916]/90 hover:bg-[#2A221C] border border-[#FAF3E0]/12 hover:border-amber-500/50 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Globe className="w-3.5 h-3.5" />
                Online & Ranked
              </div>
              <div className="text-[11px] text-[#B8A994] mt-0.5">
                Live PvP & MMR Ladder
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenOnline('private');
              }}
              className="p-3 rounded-xl bg-[#1E1916]/90 hover:bg-[#2A221C] border border-[#FAF3E0]/12 hover:border-sky-400/50 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                <Users className="w-3.5 h-3.5" />
                Friends & Voice
              </div>
              <div className="text-[11px] text-[#B8A994] mt-0.5">
                Private Rooms & Mic Chat
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenOnline('tournament');
              }}
              className="p-3 rounded-xl bg-[#1E1916]/90 hover:bg-[#2A221C] border border-[#FAF3E0]/12 hover:border-amber-500/50 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <Trophy className="w-3.5 h-3.5" />
                Weekly Cup
              </div>
              <div className="text-[11px] text-[#B8A994] mt-0.5">
                Special Rewards Bracket
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenPractice();
              }}
              className="p-3 rounded-xl bg-[#1E1916]/90 hover:bg-[#2A221C] border border-[#FAF3E0]/12 hover:border-amber-500/50 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#FAF3E0]">
                <Swords className="w-3.5 h-3.5 text-amber-400" />
                Skirmish & Solo
              </div>
              <div className="text-[11px] text-[#B8A994] mt-0.5">
                2v2 CPU & Offline Lab
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenUpgrades();
              }}
              className="p-3 rounded-xl bg-[#1E1916]/90 hover:bg-[#2A221C] border border-[#FAF3E0]/12 hover:border-orange-500/50 text-left transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-orange-300">
                <Flame className="w-3.5 h-3.5" />
                Fighter Upgrades
              </div>
              <div className="text-[11px] text-[#B8A994] mt-0.5">
                Spend Boss Coins
              </div>
            </button>
          </div>
        </div>

        {/* Right Hero Showcase: Equipped Potato Fighter Live Preview + Leaderboard Link */}
        <div className="hidden lg:flex flex-col items-center justify-center bg-[#1E1916]/85 border border-[#FAF3E0]/15 rounded-2xl p-6 w-80 shrink-0">
          <div className="text-xs text-[#B8A994] font-medium mb-1">Active Fighter</div>
          <div className="font-display text-lg font-bold text-[#FAF3E0] text-center">
            {skin.name}
          </div>
          <div className="text-xs text-amber-400 mb-2">{weapon.name}</div>

          <PotatoPreviewCanvas skin={skin} weapon={weapon} size={190} />

          <div className="w-full pt-3 mt-2 border-t border-[#FAF3E0]/10 flex items-center justify-between text-xs text-[#B8A994]">
            <span className="font-mono-num">
              {profile.unlockedSkinIds.length}/100 Skins
            </span>
            <span className="font-mono-num">
              {profile.unlockedWeaponIds.length}/100 Weapons
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenLeaderboard('leaderboard');
            }}
            className="w-full mt-3 py-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] border border-[#FAF3E0]/10 text-xs font-semibold text-[#FAF3E0] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Global Leaderboard
          </button>
        </div>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="relative z-10 px-5 pb-3 text-center text-xs text-[#B8A994]">
        Press Enter / Space to Fight · WASD Move · Click / J Attack · K Special · Space Dash · Shift Block · Free Cross-Platform Play
      </div>
    </div>
  );
}
