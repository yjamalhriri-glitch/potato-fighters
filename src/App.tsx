import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ArenaView } from './components/ArenaView';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MarketplaceModal } from './components/MarketplaceModal';
import { OnlineLobbyView } from './components/OnlineLobbyView';
import { PracticeSkirmishModal } from './components/PracticeSkirmishModal';
import { StoryUpgradeView } from './components/StoryUpgradeView';
import { TitleScreen } from './components/TitleScreen';
import { DAILY_REWARDS, getRankTier } from './data/catalog';
import {
  loadLocalProfile,
  saveLocalProfile,
  submitTournamentWin,
  syncProfileToCloud,
} from './services/api';
import {
  multiplayerClient,
  type RoomChatMessage,
  type RoomState,
} from './services/multiplayer';
import type {
  MatchConfig,
  MatchResult,
  PlayerProfile,
  UpgradeKey,
} from './types/game';

type ActiveModal =
  | null
  | { type: 'marketplace' }
  | { type: 'story'; tab: 'story' | 'upgrades' }
  | { type: 'online'; tab: 'online' | 'private' | 'tournament' }
  | { type: 'practice' }
  | { type: 'leaderboard'; tab: 'leaderboard' | 'sync' }
  | { type: 'daily' };

function getTodayDateKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(
    now.getUTCDate()
  ).padStart(2, '0')}`;
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadLocalProfile());
  const [activeMatch, setActiveMatch] = useState<MatchConfig | null>(null);
  const [matchNonce, setMatchNonce] = useState(0);
  const [modal, setModal] = useState<ActiveModal>(null);

  // Multiplayer & Voice Chat State
  const [room, setRoom] = useState<RoomState | null>(null);
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(true);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const todayKey = getTodayDateKey();
  const dailyAvailable = profile.lastDailyClaimDate !== todayKey;

  const updateProfile = useCallback((updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = { ...updater(prev), updatedAt: Date.now() };
      saveLocalProfile(next);
      syncProfileToCloud(next).catch(() => {});
      return next;
    });
  }, []);

  // Wire WebSocket lobby & invite link auto-join (`?room=XXXXXX`)
  useEffect(() => {
    multiplayerClient.setListeners({
      onRoomUpdate: (nextRoom) => setRoom(nextRoom),
      onChat: (msg) => setChatMessages((prev) => [...prev.slice(-30), msg]),
      onMatchStart: (startedRoom) => {
        const opp = startedRoom.peers.find((p) => p.clientId !== profile.id);
        setModal(null);
        setActiveMatch({
          mode: startedRoom.mode,
          onlineRoomCode: startedRoom.code,
          isRoomHost: startedRoom.hostId === profile.id,
          opponentProfile: opp
            ? {
                id: opp.clientId,
                displayName: opp.displayName,
                skinId: opp.skinId,
                weaponId: opp.weaponId,
                mmr: opp.mmr,
              }
            : undefined,
        });
        setMatchNonce((n) => n + 1);
      },
      onVoiceStatusChange: (active, muted, speaking, error) => {
        setVoiceActive(active);
        setVoiceMuted(muted);
        setVoiceSpeaking(speaking);
        setVoiceError(error || null);
      },
    });

    const params = new URLSearchParams(window.location.search);
    const roomInvite = params.get('room');
    if (roomInvite) {
      multiplayerClient
        .joinRoom(roomInvite, {
          clientId: profile.id,
          displayName: profile.displayName,
          skinId: profile.equippedSkinId,
          weaponId: profile.equippedWeaponId,
          mmr: profile.mmr,
        })
        .then(() => setModal({ type: 'online', tab: 'private' }))
        .catch(() => {});
    }
  }, [profile.id]);

  const startMatch = useCallback((config: MatchConfig) => {
    setModal(null);
    setActiveMatch(config);
    setMatchNonce((n) => n + 1);
  }, []);

  const handleMatchFinished = useCallback(
    (result: MatchResult) => {
      updateProfile((prev) => {
        const unlockedSkins = new Set(prev.unlockedSkinIds);
        const unlockedWeapons = new Set(prev.unlockedWeaponIds);
        let nextTourneyStage = prev.tournamentStage || 0;
        let nextTourneyWins = prev.tournamentWins || 0;

        if (result.tournamentRoundCleared) {
          nextTourneyStage = Math.max(nextTourneyStage, result.tournamentRoundCleared);
          if (result.tournamentRoundCleared === 3) {
            nextTourneyWins += 1;
            unlockedSkins.add('skin-096');
            unlockedWeapons.add('weapon-096');
            submitTournamentWin(prev.displayName, prev.mmr, nextTourneyWins);
          }
        }

        return {
          ...prev,
          potatoCoins: prev.potatoCoins + result.potatoCoinsEarned,
          bossCoins: prev.bossCoins + result.bossCoinsEarned,
          mmr: Math.max(400, prev.mmr + result.mmrDelta),
          wins: prev.wins + (result.won ? 1 : 0),
          losses: prev.losses + (result.won ? 0 : 1),
          storyClearedChapter: result.chapterCleared
            ? Math.max(prev.storyClearedChapter, result.chapterCleared)
            : prev.storyClearedChapter,
          tournamentStage: nextTourneyStage,
          tournamentWins: nextTourneyWins,
          unlockedSkinIds: Array.from(unlockedSkins),
          unlockedWeaponIds: Array.from(unlockedWeapons),
        };
      });
    },
    [updateProfile]
  );

  const handleBuySkin = (skinId: string, price: number) => {
    if (profile.potatoCoins < price || profile.unlockedSkinIds.includes(skinId)) return;
    soundEngine.playCoin();
    updateProfile((prev) => ({
      ...prev,
      potatoCoins: prev.potatoCoins - price,
      unlockedSkinIds: [...prev.unlockedSkinIds, skinId],
      equippedSkinId: skinId,
    }));
  };

  const handleEquipSkin = (skinId: string) => {
    if (!profile.unlockedSkinIds.includes(skinId)) return;
    soundEngine.playClick();
    updateProfile((prev) => ({ ...prev, equippedSkinId: skinId }));
  };

  const handleBuyWeapon = (weaponId: string, price: number) => {
    if (profile.potatoCoins < price || profile.unlockedWeaponIds.includes(weaponId)) return;
    soundEngine.playCoin();
    updateProfile((prev) => ({
      ...prev,
      potatoCoins: prev.potatoCoins - price,
      unlockedWeaponIds: [...prev.unlockedWeaponIds, weaponId],
      equippedWeaponId: weaponId,
    }));
  };

  const handleEquipWeapon = (weaponId: string) => {
    if (!profile.unlockedWeaponIds.includes(weaponId)) return;
    soundEngine.playClick();
    updateProfile((prev) => ({ ...prev, equippedWeaponId: weaponId }));
  };

  const handleUpgradeStat = (key: UpgradeKey, cost: number) => {
    if (profile.bossCoins < cost) return;
    soundEngine.playCoin();
    updateProfile((prev) => ({
      ...prev,
      bossCoins: prev.bossCoins - cost,
      upgrades: {
        ...prev.upgrades,
        [key]: (prev.upgrades[key] || 0) + 1,
      },
    }));
  };

  const handleClaimDaily = () => {
    if (!dailyAvailable) return;
    const reward = DAILY_REWARDS[profile.dailyStreak % 7];
    soundEngine.playVictory();
    updateProfile((prev) => ({
      ...prev,
      potatoCoins: prev.potatoCoins + reward.potatoCoins,
      bossCoins: prev.bossCoins + reward.bossCoins,
      dailyStreak: prev.dailyStreak + 1,
      lastDailyClaimDate: todayKey,
    }));
  };

  const handleAddFriend = (name: string, syncCode: string) => {
    soundEngine.playClick();
    updateProfile((prev) => ({
      ...prev,
      friends: [
        ...prev.friends,
        {
          id: `f-${Date.now().toString(36)}`,
          name,
          syncCode,
          rankTier: getRankTier(1150),
          mmr: 1150,
        },
      ],
    }));
  };

  const handleToggleVoice = () => {
    if (voiceActive) {
      multiplayerClient.toggleMicMute();
    } else {
      multiplayerClient.toggleVoiceChat();
    }
  };

  if (activeMatch) {
    return (
      <ArenaView
        key={`${activeMatch.mode}-${matchNonce}`}
        profile={profile}
        config={activeMatch}
        onMatchFinished={handleMatchFinished}
        onExitToMenu={() => setActiveMatch(null)}
        onRematch={() => setMatchNonce((n) => n + 1)}
        voiceActive={voiceActive}
        voiceMuted={voiceMuted}
        onToggleVoice={handleToggleVoice}
      />
    );
  }

  return (
    <>
      <TitleScreen
        profile={profile}
        dailyAvailable={dailyAvailable}
        onQuickPlay={startMatch}
        onOpenStory={() => setModal({ type: 'story', tab: 'story' })}
        onOpenUpgrades={() => setModal({ type: 'story', tab: 'upgrades' })}
        onOpenMarketplace={() => setModal({ type: 'marketplace' })}
        onOpenOnline={(tab) => setModal({ type: 'online', tab })}
        onOpenPractice={() => setModal({ type: 'practice' })}
        onOpenLeaderboard={(tab) => setModal({ type: 'leaderboard', tab })}
        onOpenDaily={() => setModal({ type: 'daily' })}
      />

      {modal?.type === 'marketplace' && (
        <MarketplaceModal
          profile={profile}
          onBuySkin={handleBuySkin}
          onEquipSkin={handleEquipSkin}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={handleEquipWeapon}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'story' && (
        <StoryUpgradeView
          profile={profile}
          initialTab={modal.tab}
          onStartMatch={startMatch}
          onUpgradeStat={handleUpgradeStat}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'online' && (
        <OnlineLobbyView
          profile={profile}
          initialTab={modal.tab}
          room={room}
          chatMessages={chatMessages}
          voiceActive={voiceActive}
          voiceMuted={voiceMuted}
          voiceSpeaking={voiceSpeaking}
          voiceError={voiceError}
          onToggleVoice={() => multiplayerClient.toggleVoiceChat()}
          onToggleMicMute={() => multiplayerClient.toggleMicMute()}
          onStartMatch={startMatch}
          onAddFriend={handleAddFriend}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'practice' && (
        <PracticeSkirmishModal
          onStartMatch={startMatch}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'leaderboard' && (
        <LeaderboardModal
          profile={profile}
          initialTab={modal.tab}
          onUpdateDisplayName={(name) =>
            updateProfile((prev) => ({ ...prev, displayName: name }))
          }
          onProfileRestored={(restored) => setProfile(restored)}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'daily' && (
        <DailyRewardsModal
          profile={profile}
          todayKey={todayKey}
          onClaimDaily={handleClaimDaily}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
