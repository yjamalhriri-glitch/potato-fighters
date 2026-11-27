import { useEffect, useState } from 'react';
import { Cloud, RefreshCw, Smartphone, Trophy, X } from 'lucide-react';
import { getRankTier, getSkinById } from '../data/catalog';
import {
  fetchLeaderboard,
  restoreProfileFromCloud,
  syncProfileToCloud,
} from '../services/api';
import type { LeaderboardEntry, PlayerProfile } from '../types/game';

interface Props {
  profile: PlayerProfile;
  initialTab?: 'leaderboard' | 'sync';
  onUpdateDisplayName: (name: string) => void;
  onProfileRestored: (restored: PlayerProfile) => void;
  onClose: () => void;
}

export function LeaderboardModal({
  profile,
  initialTab = 'leaderboard',
  onUpdateDisplayName,
  onProfileRestored,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'leaderboard' | 'sync'>(initialTab);
  const [sort, setSort] = useState<'mmr' | 'wins' | 'story'>('mmr');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [nameInput, setNameInput] = useState(profile.displayName);
  const [restoreCode, setRestoreCode] = useState('');
  const [restorePin, setRestorePin] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const loadBoard = async (s: 'mmr' | 'wins' | 'story') => {
    setLoading(true);
    const list = await fetchLeaderboard(s);
    setEntries(list);
    setLoading(false);
  };

  useEffect(() => {
    loadBoard(sort);
  }, [sort]);

  const handleCloudSave = async () => {
    setSyncMessage('Saving profile to cloud...');
    const ok = await syncProfileToCloud(profile);
    setSyncMessage(
      ok
        ? `Saved! Use Sync Code ${profile.syncCode} and PIN ${profile.pin} on mobile or PC.`
        : 'Could not reach sync server.'
    );
  };

  const handleCloudRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreCode.trim() || !restorePin.trim()) return;
    setSyncMessage('Restoring profile...');
    const res = await restoreProfileFromCloud(restoreCode, restorePin);
    if (res.ok && res.profile) {
      onProfileRestored(res.profile);
      setSyncMessage(`Restored ${res.profile.displayName} with ${res.profile.potatoCoins} Potato Coins!`);
    } else {
      setSyncMessage(res.error || 'Restore failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#14110F]/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl h-[86vh] bg-[#1E1916] border border-[#FAF3E0]/15 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[#FAF3E0]/10">
          <div className="flex items-center gap-1 p-1 bg-[#14110F] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('leaderboard')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'leaderboard'
                  ? 'bg-amber-500 text-[#14110F]'
                  : 'text-[#B8A994] hover:text-[#FAF3E0]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Global Leaderboard
            </button>
            <button
              type="button"
              onClick={() => setTab('sync')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'sync'
                  ? 'bg-sky-500 text-[#14110F]'
                  : 'text-[#B8A994] hover:text-[#FAF3E0]'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Cross-Platform Sync
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] text-[#FAF3E0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'leaderboard' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#FAF3E0]">
                    Competitive Global Rankings
                  </h3>
                  <p className="text-xs text-[#B8A994]">
                    Your Rank: {getRankTier(profile.mmr)} ({profile.mmr} MMR) · {profile.wins}W-{profile.losses}L
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['mmr', 'wins', 'story'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSort(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors capitalize ${
                        sort === s
                          ? 'bg-[#332B25] text-amber-400 border border-amber-500/50'
                          : 'text-[#B8A994] hover:text-[#FAF3E0]'
                      }`}
                    >
                      {s === 'mmr' ? 'Ranked MMR' : s === 'wins' ? 'Total Wins' : 'Story Chapters'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => loadBoard(sort)}
                    className="p-1.5 rounded-lg bg-[#241E1A] text-[#B8A994] hover:text-[#FAF3E0]"
                    title="Refresh Leaderboard"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="text-sm text-[#B8A994] py-8 text-center">Loading global standings...</div>
              ) : (
                <div className="border border-[#FAF3E0]/10 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead className="bg-[#181411] text-[#B8A994]">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">#</th>
                        <th className="py-2.5 px-3 font-semibold">Fighter</th>
                        <th className="py-2.5 px-3 font-semibold">Tier</th>
                        <th className="py-2.5 px-3 font-semibold text-right">MMR</th>
                        <th className="py-2.5 px-3 font-semibold text-right">W / L</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Story</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FAF3E0]/10">
                      {entries.map((entry, idx) => {
                        const isSelf = entry.id === profile.id;
                        const skin = getSkinById(entry.equippedSkinId);
                        return (
                          <tr
                            key={entry.id}
                            className={isSelf ? 'bg-amber-500/15' : 'bg-[#241E1A]/60'}
                          >
                            <td className="py-2.5 px-3 font-mono-num font-bold text-[#FAF3E0]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-3 h-3 rounded-full border border-[#14110F] shrink-0"
                                  style={{ backgroundColor: skin.baseColor }}
                                />
                                <span className="font-semibold text-[#FAF3E0]">
                                  {entry.displayName} {isSelf ? '(You)' : ''}
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-[#B8A994]">{entry.rankTier}</td>
                            <td className="py-2.5 px-3 font-mono-num text-right font-bold text-amber-400">
                              {entry.mmr}
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-right text-[#FAF3E0]">
                              {entry.wins}/{entry.losses}
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-right text-orange-400">
                              {entry.storyClearedChapter}/6
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Save / Export Sync Code */}
              <div className="p-5 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 space-y-4">
                <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold">
                  <Smartphone className="w-4 h-4" />
                  MOBILE & PC CROSS-PROGRESSION
                </div>
                <h3 className="font-display text-lg font-bold text-[#FAF3E0]">
                  Your Fighter Cloud ID
                </h3>
                <p className="text-xs text-[#B8A994]">
                  Your 100-skin collection, weapons, coins, upgrades, and ranked MMR sync across mobile and desktop browsers using your Fighter Code and PIN.
                </p>

                <div className="space-y-2">
                  <label className="block text-xs text-[#B8A994]">Fighter Display Name</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      maxLength={20}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-sm text-[#FAF3E0]"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateDisplayName(nameInput.trim() || profile.displayName)}
                      className="px-3.5 py-2 rounded-lg bg-[#332B25] hover:bg-[#443931] text-xs font-semibold text-[#FAF3E0]"
                    >
                      Save Name
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#181411] border border-[#FAF3E0]/10 grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] text-[#B8A994]">Sync Code</div>
                    <div className="font-mono-num text-lg font-bold text-amber-400">
                      {profile.syncCode}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#B8A994]">4-Digit PIN</div>
                    <div className="font-mono-num text-lg font-bold text-[#FAF3E0]">
                      {profile.pin}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCloudSave}
                  className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#14110F] text-xs font-bold transition-colors"
                >
                  Sync Progress to Cloud Now
                </button>
              </div>

              {/* Restore from another device */}
              <form
                onSubmit={handleCloudRestore}
                className="p-5 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <h3 className="font-display text-lg font-bold text-[#FAF3E0]">
                    Load Progress From Another Device
                  </h3>
                  <p className="text-xs text-[#B8A994]">
                    Playing on a new phone or PC? Enter your Sync Code and 4-digit PIN to restore your account.
                  </p>
                  <div>
                    <label className="block text-xs text-[#B8A994] mb-1">Sync Code</label>
                    <input
                      type="text"
                      value={restoreCode}
                      onChange={(e) => setRestoreCode(e.target.value.toUpperCase())}
                      placeholder="SPUD-XXXX"
                      className="w-full px-3 py-2 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-sm font-mono-num text-[#FAF3E0] uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#B8A994] mb-1">4-Digit PIN</label>
                    <input
                      type="password"
                      value={restorePin}
                      maxLength={4}
                      onChange={(e) => setRestorePin(e.target.value)}
                      placeholder="••••"
                      className="w-full px-3 py-2 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-sm font-mono-num text-[#FAF3E0]"
                    />
                  </div>
                  {syncMessage && (
                    <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2.5">
                      {syncMessage}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] text-xs font-bold transition-colors"
                >
                  Restore Cloud Profile
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
