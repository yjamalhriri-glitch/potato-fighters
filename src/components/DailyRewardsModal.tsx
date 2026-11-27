import { Calendar, Check, X } from 'lucide-react';
import { DAILY_REWARDS } from '../data/catalog';
import type { PlayerProfile } from '../types/game';

interface Props {
  profile: PlayerProfile;
  todayKey: string;
  onClaimDaily: () => void;
  onClose: () => void;
}

export function DailyRewardsModal({ profile, todayKey, onClaimDaily, onClose }: Props) {
  const alreadyClaimed = profile.lastDailyClaimDate === todayKey;
  const activeDayIndex = profile.dailyStreak % 7;

  return (
    <div className="fixed inset-0 z-40 bg-[#14110F]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#1E1916] border border-[#FAF3E0]/15 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#FAF3E0]">
                Daily Sign-In Rewards
              </h2>
              <p className="text-xs text-[#B8A994]">
                Sign in every day to earn Potato Coins and Boss Coins · Streak: {profile.dailyStreak} days
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] text-[#FAF3E0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
          {DAILY_REWARDS.map((reward, idx) => {
            const claimed = idx < activeDayIndex || (alreadyClaimed && idx === (activeDayIndex === 0 ? 6 : activeDayIndex - 1));
            const isNext = !alreadyClaimed && idx === activeDayIndex;

            return (
              <div
                key={reward.day}
                className={`p-3 rounded-lg border flex flex-col justify-between ${
                  isNext
                    ? 'bg-amber-500/15 border-amber-400'
                    : claimed
                      ? 'bg-[#181411] border-emerald-500/35 opacity-75'
                      : 'bg-[#241E1A] border-[#FAF3E0]/10'
                } ${idx === 6 ? 'sm:col-span-2' : ''}`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#FAF3E0]">{reward.label}</span>
                  {claimed && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div>
                  <div className="font-mono-num text-sm font-bold text-amber-400">
                    +{reward.potatoCoins} Potato Coins
                  </div>
                  <div className="font-mono-num text-xs font-semibold text-orange-400">
                    +{reward.bossCoins} Boss Coins
                  </div>
                  <div className="text-[11px] text-[#B8A994] mt-1">{reward.bonusText}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#FAF3E0]/10">
          <div className="text-xs text-[#B8A994]">
            {alreadyClaimed
              ? 'Today’s reward has been claimed. Come back tomorrow!'
              : `Ready to claim ${DAILY_REWARDS[activeDayIndex].label} reward!`}
          </div>
          <button
            type="button"
            disabled={alreadyClaimed}
            onClick={onClaimDaily}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              alreadyClaimed
                ? 'bg-[#2A231E] text-[#B8A994] cursor-not-allowed'
                : 'bg-amber-500 hover:bg-amber-400 text-[#14110F]'
            }`}
          >
            {alreadyClaimed ? 'Claimed Today' : 'Claim Daily Reward'}
          </button>
        </div>
      </div>
    </div>
  );
}
