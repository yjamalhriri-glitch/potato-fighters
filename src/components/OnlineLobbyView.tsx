import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Mic,
  MicOff,
  Send,
  Swords,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getRankTier, getSkinById, getWeaponById } from '../data/catalog';
import { fetchWeeklyTournament } from '../services/api';
import {
  multiplayerClient,
  type RoomChatMessage,
  type RoomState,
} from '../services/multiplayer';
import type {
  MatchConfig,
  PlayerProfile,
  WeeklyTournamentState,
} from '../types/game';
import { PotatoPreviewCanvas } from './PotatoPreviewCanvas';

interface Props {
  profile: PlayerProfile;
  initialTab?: 'online' | 'private' | 'tournament';
  room: RoomState | null;
  chatMessages: RoomChatMessage[];
  voiceActive: boolean;
  voiceMuted: boolean;
  voiceSpeaking: boolean;
  voiceError: string | null;
  onToggleVoice: () => void;
  onToggleMicMute: () => void;
  onStartMatch: (config: MatchConfig) => void;
  onAddFriend: (name: string, syncCode: string) => void;
  onClose: () => void;
}

export function OnlineLobbyView({
  profile,
  initialTab = 'online',
  room,
  chatMessages,
  voiceActive,
  voiceMuted,
  voiceSpeaking,
  voiceError,
  onToggleVoice,
  onToggleMicMute,
  onStartMatch,
  onAddFriend,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'online' | 'private' | 'tournament'>(initialTab);
  const [joinCode, setJoinCode] = useState('');
  const [chatText, setChatText] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [friendName, setFriendName] = useState('');
  const [friendCode, setFriendCode] = useState('');
  const [tournament, setTournament] = useState<WeeklyTournamentState | null>(null);

  useEffect(() => {
    fetchWeeklyTournament().then((t) => {
      if (t) setTournament(t);
    });
  }, []);

  const playerPayload = {
    clientId: profile.id,
    displayName: profile.displayName,
    skinId: profile.equippedSkinId,
    weaponId: profile.equippedWeaponId,
    mmr: profile.mmr,
  };

  const handleCreatePrivate = async () => {
    setLobbyError(null);
    try {
      await multiplayerClient.createRoom('private', playerPayload);
    } catch {
      setLobbyError('Unable to reach multiplayer server.');
    }
  };

  const handleQuickMatch = async (mode: 'online' | 'ranked') => {
    setLobbyError(null);
    try {
      await multiplayerClient.quickMatch(mode, playerPayload);
    } catch {
      setLobbyError('Unable to reach matchmaking server.');
    }
  };

  const handleJoinCode = async () => {
    if (!joinCode.trim()) return;
    setLobbyError(null);
    try {
      await multiplayerClient.joinRoom(joinCode.trim().toUpperCase(), playerPayload);
    } catch {
      setLobbyError('Could not join room code.');
    }
  };

  const handleCopyInvite = () => {
    if (!room) return;
    const url = `${window.location.origin}?room=${room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    multiplayerClient.sendChat(chatText.trim());
    setChatText('');
  };

  const myPeer = room?.peers.find((p) => p.clientId === profile.id);
  const isHost = room?.hostId === profile.id;
  const opponentPeer = room?.peers.find((p) => p.clientId !== profile.id);

  const formatCountdown = (endsAt: number) => {
    const diff = Math.max(0, endsAt - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    return `${days}d ${hours}h left`;
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#14110F]/90 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl h-[88vh] bg-[#1E1916] border border-[#FAF3E0]/15 rounded-xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[#FAF3E0]/10">
          <div className="flex items-center gap-1 p-1 bg-[#14110F] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('online')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'online'
                  ? 'bg-amber-500 text-[#14110F]'
                  : 'text-[#B8A994] hover:text-[#FAF3E0]'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              Online & Ranked
            </button>
            <button
              type="button"
              onClick={() => setTab('private')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'private'
                  ? 'bg-amber-500 text-[#14110F]'
                  : 'text-[#B8A994] hover:text-[#FAF3E0]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Friends & Voice
            </button>
            <button
              type="button"
              onClick={() => setTab('tournament')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'tournament'
                  ? 'bg-amber-500 text-[#14110F]'
                  : 'text-[#B8A994] hover:text-[#FAF3E0]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Weekly Tournament
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs text-[#B8A994]">
              {getRankTier(profile.mmr)} · {profile.mmr} MMR
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#2A231E] hover:bg-[#382E28] text-[#FAF3E0]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'tournament' ? (
            <div className="space-y-5">
              {tournament ? (
                <>
                  <div className="p-5 rounded-xl bg-[#241E1A] border border-amber-500/35 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-amber-400">
                        ACTIVE WEEKLY EVENT · {formatCountdown(tournament.endsAt)}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-[#FAF3E0] mt-0.5">
                        {tournament.title}
                      </h3>
                      <p className="text-xs text-[#B8A994] mt-1">
                        Clear 3 knockout rounds to win {tournament.prizePotatoCoins} Potato Coins,{' '}
                        {tournament.prizeBossCoins} Boss Coins, and exclusive Mythic gear.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right font-mono-num text-xs">
                        <div className="text-amber-400 font-bold">
                          +{tournament.prizePotatoCoins} Potato Coins
                        </div>
                        <div className="text-orange-400 font-bold">
                          +{tournament.prizeBossCoins} Boss Coins
                        </div>
                        <div className="text-[#FAF3E0]">
                          Stage: {Math.min(3, profile.tournamentStage)} / 3
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {tournament.challengers.map((c) => {
                      const unlocked = c.round <= (profile.tournamentStage || 0) + 1;
                      const cleared = c.round <= (profile.tournamentStage || 0);
                      const skin = getSkinById(c.skinId);
                      const weapon = getWeaponById(c.weaponId);

                      return (
                        <div
                          key={c.round}
                          className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                            unlocked
                              ? 'bg-[#241E1A] border-[#FAF3E0]/15'
                              : 'bg-[#181411] border-[#FAF3E0]/5 opacity-60'
                          }`}
                        >
                          <div>
                            <div className="text-xs text-amber-400 font-semibold">
                              Round {c.round} {c.round === 3 ? '· Grand Finals' : ''}
                            </div>
                            <div className="font-display text-lg font-bold text-[#FAF3E0]">
                              {c.name}
                            </div>
                            <div className="font-mono-num text-xs text-[#B8A994]">
                              {c.mmr} MMR · {getRankTier(c.mmr)}
                            </div>
                            <div className="my-2 bg-[#181411] rounded-lg p-2">
                              <PotatoPreviewCanvas skin={skin} weapon={weapon} size={105} />
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() =>
                              onStartMatch({
                                mode: 'tournament',
                                tournamentRound: c.round,
                                opponentProfile: {
                                  id: `t-${c.round}`,
                                  displayName: c.name,
                                  skinId: c.skinId,
                                  weaponId: c.weaponId,
                                  mmr: c.mmr,
                                },
                              })
                            }
                            className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                              unlocked
                                ? 'bg-amber-500 hover:bg-amber-400 text-[#14110F]'
                                : 'bg-[#241E1A] text-[#B8A994]/50 cursor-not-allowed'
                            }`}
                          >
                            {cleared ? `Replay Round ${c.round}` : unlocked ? `Enter Round ${c.round}` : 'Clear Prior Round'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/10">
                    <div className="text-xs font-semibold text-[#B8A994] mb-2">
                      Weekly Cup Champions
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {tournament.topHolders.slice(0, 6).map((h, i) => (
                        <div
                          key={h.displayName + i}
                          className="flex items-center justify-between px-3 py-2 rounded bg-[#181411] text-xs"
                        >
                          <span className="text-[#FAF3E0] font-medium flex items-center gap-1.5">
                            <Crown className="w-3.5 h-3.5 text-amber-400" />
                            {h.displayName}
                          </span>
                          <span className="font-mono-num text-amber-400">{h.wins} Cups</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-sm text-[#B8A994]">Loading weekly tournament bracket...</div>
              )}
            </div>
          ) : room ? (
            /* Active Online / Private Match Room + Live Voice Chat */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 space-y-4">
                <div className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/15 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-amber-400 font-semibold uppercase">
                      {room.mode} Room · {room.peers.length}/4 Players
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-mono-num text-2xl font-bold text-[#FAF3E0] tracking-wider">
                        {room.code}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className="px-3 py-1 rounded bg-[#332B25] hover:bg-[#443931] text-xs font-medium text-[#FAF3E0] flex items-center gap-1.5"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode ? 'Invite Link Copied' : 'Copy Invite Link'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => multiplayerClient.leaveRoom()}
                    className="px-3 py-1.5 rounded-lg border border-red-400/40 text-red-300 hover:bg-red-500/15 text-xs font-medium"
                  >
                    Leave Room
                  </button>
                </div>

                {/* Connected Players */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {room.peers.map((peer) => {
                    const skin = getSkinById(peer.skinId);
                    const weapon = getWeaponById(peer.weaponId);
                    return (
                      <div
                        key={peer.clientId}
                        className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                          peer.speaking
                            ? 'bg-[#2A231E] border-emerald-400'
                            : 'bg-[#241E1A] border-[#FAF3E0]/12'
                        }`}
                      >
                        <div className="w-16 h-16 shrink-0 bg-[#181411] rounded-lg">
                          <PotatoPreviewCanvas skin={skin} weapon={weapon} size={64} animateSwing={false} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm text-[#FAF3E0] truncate">
                              {peer.displayName}
                            </span>
                            {peer.clientId === room.hostId && (
                              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                          </div>
                          <div className="font-mono-num text-xs text-[#B8A994]">
                            {peer.mmr} MMR · {peer.ready ? 'Ready' : 'Waiting'}
                          </div>
                          <div className="text-[11px] mt-1 flex items-center gap-1 text-[#B8A994]">
                            {peer.micMuted ? (
                              <MicOff className="w-3 h-3 text-[#B8A994]/60" />
                            ) : (
                              <Mic className={`w-3 h-3 ${peer.speaking ? 'text-emerald-400' : 'text-sky-400'}`} />
                            )}
                            <span>{peer.micMuted ? 'Voice muted' : peer.speaking ? 'Speaking...' : 'Voice active'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Match Launch Controls */}
                <div className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#B8A994]">
                    {room.peers.length < 2
                      ? 'Share the room code with a friend, or launch a fair-play Ranked/Online AI sparring match immediately.'
                      : 'Opponent connected! Ready up or start the PvP battle.'}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => multiplayerClient.setReady(!myPeer?.ready)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        myPeer?.ready
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#332B25] hover:bg-[#443931] text-[#FAF3E0]'
                      }`}
                    >
                      {myPeer?.ready ? 'Ready!' : 'Mark Ready'}
                    </button>
                    {isHost && room.peers.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => multiplayerClient.startMatch()}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] text-xs font-bold"
                      >
                        Start PvP Match
                      </button>
                    )}
                    {room.peers.length < 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          onStartMatch({
                            mode: room.mode === 'ranked' ? 'ranked' : 'online',
                            opponentProfile: opponentPeer
                              ? {
                                  id: opponentPeer.clientId,
                                  displayName: opponentPeer.displayName,
                                  skinId: opponentPeer.skinId,
                                  weaponId: opponentPeer.weaponId,
                                  mmr: opponentPeer.mmr,
                                }
                              : undefined,
                          })
                        }
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] text-xs font-bold"
                      >
                        Start Match Now
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Live WebRTC Voice Chat & Room Chat */}
              <div className="flex flex-col gap-3">
                <div className="p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-sm text-[#FAF3E0]">Team Voice Chat</span>
                    <span
                      className={`text-xs font-medium ${
                        voiceActive ? 'text-emerald-400' : 'text-[#B8A994]'
                      }`}
                    >
                      {voiceActive ? (voiceSpeaking ? 'Transmitting' : 'Connected') : 'Off'}
                    </span>
                  </div>
                  <p className="text-xs text-[#B8A994] mb-3">
                    Live WebRTC voice audio for coordinating attacks with teammates and friends.
                  </p>
                  {voiceError && <div className="text-xs text-red-400 mb-2">{voiceError}</div>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onToggleVoice}
                      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        voiceActive
                          ? 'bg-red-600/20 border border-red-500/50 text-red-300'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {voiceActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {voiceActive ? 'Disconnect Voice' : 'Join Voice Chat'}
                    </button>
                    {voiceActive && (
                      <button
                        type="button"
                        onClick={onToggleMicMute}
                        className="px-3 py-2 rounded-lg bg-[#332B25] hover:bg-[#443931] text-xs font-semibold text-[#FAF3E0]"
                      >
                        {voiceMuted ? 'Unmute' : 'Mute'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Lobby Chat */}
                <div className="flex-1 min-h-[240px] p-4 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 flex flex-col">
                  <div className="text-xs font-semibold text-[#B8A994] mb-2">Room Chat</div>
                  <div className="flex-1 overflow-y-auto space-y-2 mb-3 pr-1">
                    {chatMessages.length === 0 ? (
                      <div className="text-xs text-[#B8A994]/60">No messages yet. Say hello!</div>
                    ) : (
                      chatMessages.map((m, idx) => (
                        <div key={idx} className="text-xs">
                          <span className="font-semibold text-amber-400">{m.senderName}: </span>
                          <span className="text-[#FAF3E0]">{m.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleSendChat} className="flex gap-2">
                    <input
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder="Send message..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-xs text-[#FAF3E0] focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      className="p-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F]"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            /* Matchmaking & Friend Invite Hub */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Online & Ranked Matchmaking */}
              <div className="space-y-4">
                <div className="p-5 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 space-y-3">
                  <div className="text-xs font-semibold text-amber-400">COMPETITIVE & CASUAL PVP</div>
                  <h3 className="font-display text-xl font-bold text-[#FAF3E0]">
                    Online & Ranked Arena
                  </h3>
                  <p className="text-xs text-[#B8A994]">
                    All online and ranked matches enforce balanced fair-play stats so skill and weapon choice decide victory.
                  </p>
                  {lobbyError && <div className="text-xs text-red-400">{lobbyError}</div>}
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleQuickMatch('ranked')}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] text-xs font-bold whitespace-nowrap"
                    >
                      Queue Ranked Match
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickMatch('online')}
                      className="flex-1 py-2.5 px-4 rounded-lg bg-[#332B25] hover:bg-[#443931] text-[#FAF3E0] text-xs font-semibold whitespace-nowrap"
                    >
                      Queue Casual Online
                    </button>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 space-y-3">
                  <div className="text-xs font-semibold text-sky-400">INVITE FRIENDS</div>
                  <h3 className="font-display text-lg font-bold text-[#FAF3E0]">
                    Private Match & Voice Lobby
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCreatePrivate}
                      className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#14110F] text-xs font-bold whitespace-nowrap"
                    >
                      Create Private Room
                    </button>
                  </div>
                  <div className="pt-2 border-t border-[#FAF3E0]/10 flex gap-2">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Enter 6-char room code..."
                      maxLength={8}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-xs font-mono-num text-[#FAF3E0] uppercase focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={handleJoinCode}
                      className="px-4 py-2 rounded-lg bg-[#332B25] hover:bg-[#443931] text-xs font-semibold text-[#FAF3E0] whitespace-nowrap"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              </div>

              {/* Friends List & Voice Status */}
              <div className="p-5 rounded-xl bg-[#241E1A] border border-[#FAF3E0]/12 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display text-lg font-bold text-[#FAF3E0]">Friends Roster</h3>
                    <span className="font-mono-num text-xs text-[#B8A994]">
                      Your Code: {profile.syncCode}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    {profile.friends.map((f) => (
                      <div
                        key={f.id}
                        className="p-3 rounded-lg bg-[#181411] border border-[#FAF3E0]/10 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#FAF3E0]">{f.name}</div>
                          <div className="font-mono-num text-xs text-[#B8A994]">
                            {f.rankTier} · {f.mmr} MMR · {f.syncCode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleCreatePrivate}
                          className="px-3 py-1.5 rounded bg-[#332B25] hover:bg-[#443931] text-xs font-semibold text-amber-400 whitespace-nowrap"
                        >
                          Invite
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#FAF3E0]/10 space-y-2">
                  <div className="text-xs font-semibold text-[#B8A994]">Add Friend by Sync Code</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={friendName}
                      onChange={(e) => setFriendName(e.target.value)}
                      placeholder="Friend name"
                      className="w-1/2 px-3 py-1.5 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-xs text-[#FAF3E0]"
                    />
                    <input
                      type="text"
                      value={friendCode}
                      onChange={(e) => setFriendCode(e.target.value.toUpperCase())}
                      placeholder="SPUD-XXXX"
                      className="w-1/2 px-3 py-1.5 rounded-lg bg-[#14110F] border border-[#FAF3E0]/15 text-xs font-mono-num text-[#FAF3E0]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (friendName.trim() && friendCode.trim()) {
                          onAddFriend(friendName.trim(), friendCode.trim());
                          setFriendName('');
                          setFriendCode('');
                        }
                      }}
                      className="p-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F]"
                      title="Add Friend"
                    >
                      <UserPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
