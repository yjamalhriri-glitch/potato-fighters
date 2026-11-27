import { useState } from 'react';
import { Flame, Lock, ShieldCheck, Swords, X } from 'lucide-react';
import {
  STORY_CHAPTERS,
  UPGRADE_TRACKS,
  getSkinById,
  getWeaponById,
} from '../data/catalog';
import type { MatchConfig, PlayerProfile, UpgradeKey } from '../types/game';
import { PotatoPreviewCanvas } from './PotatoPreviewCanvas';

interface Props {
  profile: PlayerProfile;
  initialTab?: 'story' | 'upgrades';
  onStartMatch: (config: MatchConfig) => void;
  onUpgradeStat: (key: UpgradeKey, cost: number) => void;
  onClose: () => void;
}

export function StoryUpgradeView({
  profile,
  initialTab = 'story',
  onStartMatch,
  onUpgradeStat,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'story' | 'upgrades'>(initialTab);

  return (
    <div className="fixed inset-0 z-40 bg-[#14110F]/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[88vh] bg-[#1E1916] border border-[#FAF3E0]/15 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[#FAF3E0]/10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#14110F] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('story')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  tab === 'story'
                    ? 'bg-amber-500 text-[#14110F]'
                    : 'text-[#B8A994] hover:text-[#FAF3E0]'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                Story Mode (6 Bosses)
              </button>
              <button
                type="button"
                onClick={() => setTab('upgrades')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  tab === 'upgrades'
                    ? 'bg-orange-500 text-[#14110F]'
                    : 'text-[#B8A994] hover:text-[#FAF3E0]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Boss Coin Upgrades
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="font-mono-num text-sm font-bold text-orange-400">
              {profile.bossCoins} Boss Coins
            </div>
            <div className="font-mono-num text-sm font-semibold text-amber-400">
              {profile.potatoCoins} Potato Coins
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] text-[#FAF3E0]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'story' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#FAF3E0]/10">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#FAF3E0]">
                    The Colosseum Campaign
                  </h3>
                  <p className="text-xs text-[#B8A994]">
                    Defeat Story Bosses to earn Boss Coins and permanently upgrade your fighter.
                  </p>
                </div>
                <div className="font-mono-num text-xs text-emerald-400">
                  Progress: {profile.storyClearedChapter} / 6 Chapters Cleared
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {STORY_CHAPTERS.map((chap) => {
                  const unlocked = chap.chapterNumber <= profile.storyClearedChapter + 1;
                  const cleared = chap.chapterNumber <= profile.storyClearedChapter;
                  const bossSkin = getSkinById(chap.bossSkinId);
                  const bossWeapon = getWeaponById(chap.bossWeaponId);

                  return (
                    <div
                      key={chap.id}
                      className={`p-4 rounded-xl border flex gap-4 items-center ${
                        unlocked
                          ? 'bg-[#241E1A] border-[#FAF3E0]/15'
                          : 'bg-[#181411] border-[#FAF3E0]/5 opacity-60'
                      }`}
                    >
                      <div className="w-24 h-24 shrink-0 bg-[#181411] rounded-lg border border-[#FAF3E0]/10 flex items-center justify-center">
                        <PotatoPreviewCanvas
                          skin={bossSkin}
                          weapon={bossWeapon}
                          size={88}
                          animateSwing={unlocked}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-amber-400 font-medium">
                          {chap.title} · {chap.difficultyLabel}
                        </div>
                        <div className="font-display text-base font-bold text-[#FAF3E0] truncate">
                          {chap.bossName}
                        </div>
                        <div className="text-xs text-[#B8A994] italic line-clamp-1 mb-2">
                          "{chap.introQuote}"
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-mono-num text-xs text-[#FAF3E0]">
                            <span className="text-orange-400">+{chap.rewardBossCoins} Boss Coins</span>
                            {' · '}
                            <span className="text-amber-400">+{chap.rewardPotatoCoins} Potato Coins</span>
                          </div>
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() =>
                                onStartMatch({
                                  mode: 'story',
                                  chapterId: chap.id,
                                })
                              }
                              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] text-xs font-bold transition-colors whitespace-nowrap"
                            >
                              {cleared ? 'Replay Boss' : 'Fight Boss'}
                            </button>
                          ) : (
                            <span className="text-xs text-[#B8A994] flex items-center gap-1">
                              <Lock className="w-3.5 h-3.5" />
                              Locked
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#FAF3E0]/10">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#FAF3E0]">
                    Fighter Upgrade Forge
                  </h3>
                  <p className="text-xs text-[#B8A994]">
                    Spend Boss Coins to strengthen your potato in Story, Skirmish, and Practice. Ranked PvP uses balanced fair-play stats.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-sky-400">
                  <ShieldCheck className="w-4 h-4" />
                  Fair-play Ranked normalized
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {UPGRADE_TRACKS.map((track) => {
                  const lvl = profile.upgrades[track.key] || 0;
                  const maxed = lvl >= track.maxLevel;
                  const cost = track.baseBossCoinCost + lvl;
                  const canAfford = profile.bossCoins >= cost && !maxed;

                  return (
                    <div
                      key={track.key}
                      className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#FAF3E0]">{track.name}</span>
                          <span className="font-mono-num text-xs text-amber-400">
                            Lvl {lvl}/{track.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-[#B8A994] mt-1">{track.description}</p>
                        <div className="h-1.5 bg-[#14110F] rounded overflow-hidden mt-3">
                          <div
                            className="h-full bg-orange-500 transition-[width]"
                            style={{ width: `${(lvl / track.maxLevel) * 100}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#FAF3E0]/10">
                        <span className="font-mono-num text-xs text-emerald-400">
                          {track.perLevelBonusLabel}
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUpgradeStat(track.key, cost)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            maxed
                              ? 'bg-emerald-600/20 text-emerald-400 cursor-default'
                              : canAfford
                                ? 'bg-orange-500 hover:bg-orange-400 text-[#14110F]'
                                : 'bg-[#181411] text-[#B8A994]/50 cursor-not-allowed'
                          }`}
                        >
                          {maxed ? 'Max Level' : `Upgrade (${cost} Boss Coins)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
