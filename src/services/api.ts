import type { LeaderboardEntry, PlayerProfile, WeeklyTournamentState } from '../types/game';

const STORAGE_KEY = 'potato_fighters_profile_v1';

function randomCode(len: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function createDefaultProfile(): PlayerProfile {
  return {
    id: `pf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    syncCode: `SPUD-${randomCode(4)}`,
    pin: String(1000 + Math.floor(Math.random() * 9000)),
    displayName: `Potato#${Math.floor(100 + Math.random() * 899)}`,
    potatoCoins: 100, // Starting 100 Potato Coins!
    bossCoins: 0,
    equippedSkinId: 'skin-001',
    equippedWeaponId: 'weapon-001',
    unlockedSkinIds: ['skin-001'],
    unlockedWeaponIds: ['weapon-001'],
    upgrades: {
      vitality: 0,
      fury: 0,
      reflex: 0,
      precision: 0,
      peel: 0,
      sprout: 0,
    },
    mmr: 1000,
    wins: 0,
    losses: 0,
    storyClearedChapter: 0,
    dailyStreak: 0,
    lastDailyClaimDate: null,
    tournamentWins: 0,
    tournamentWeekId: '',
    tournamentStage: 0,
    friends: [
      { id: 'f-1', name: 'CrispyKensei', syncCode: 'SPUD-KENS', rankTier: 'Diamond Tater', mmr: 1980 },
      { id: 'f-2', name: 'PoutinePaladin', syncCode: 'SPUD-POUT', rankTier: 'Platinum Mash', mmr: 1520 },
    ],
    updatedAt: Date.now(),
  };
}

export function loadLocalProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const created = createDefaultProfile();
      saveLocalProfile(created);
      return created;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const fallback = createDefaultProfile();
    return {
      ...fallback,
      ...parsed,
      upgrades: { ...fallback.upgrades, ...(parsed.upgrades || {}) },
      unlockedSkinIds: parsed.unlockedSkinIds?.length ? parsed.unlockedSkinIds : ['skin-001'],
      unlockedWeaponIds: parsed.unlockedWeaponIds?.length ? parsed.unlockedWeaponIds : ['weapon-001'],
      friends: parsed.friends ?? fallback.friends,
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveLocalProfile(profile: PlayerProfile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export async function syncProfileToCloud(profile: PlayerProfile): Promise<boolean> {
  try {
    const res = await fetch('/api/profile/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function restoreProfileFromCloud(
  syncCode: string,
  pin: string
): Promise<{ ok: boolean; profile?: PlayerProfile; error?: string }> {
  try {
    const res = await fetch(
      `/api/profile/${encodeURIComponent(syncCode.trim().toUpperCase())}?pin=${encodeURIComponent(pin.trim())}`
    );
    const data = (await res.json()) as { ok?: boolean; profile?: PlayerProfile; error?: string };
    if (!res.ok || !data.profile) {
      return { ok: false, error: data.error || 'Could not restore profile' };
    }
    saveLocalProfile(data.profile);
    return { ok: true, profile: data.profile };
  } catch {
    return { ok: false, error: 'Network error while syncing profile' };
  }
}

export async function fetchLeaderboard(sort: 'mmr' | 'wins' | 'story' = 'mmr'): Promise<LeaderboardEntry[]> {
  try {
    const res = await fetch(`/api/leaderboard?sort=${sort}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { entries: LeaderboardEntry[] };
    return data.entries || [];
  } catch {
    return [];
  }
}

export async function fetchWeeklyTournament(): Promise<WeeklyTournamentState | null> {
  try {
    const res = await fetch('/api/tournament');
    if (!res.ok) return null;
    return (await res.json()) as WeeklyTournamentState;
  } catch {
    return null;
  }
}

export async function submitTournamentWin(displayName: string, mmr: number, wins: number) {
  try {
    await fetch('/api/tournament/win', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, mmr, wins }),
    });
  } catch {
    // Ignore network offline
  }
}
