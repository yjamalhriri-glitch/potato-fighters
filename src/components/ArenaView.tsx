import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Swords,
  Volume2,
  VolumeX,
  LogOut,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { GameSimulation, type InputState } from '../engine/gameSimulation';
import { multiplayerClient } from '../services/multiplayer';
import type {
  GameScreenState,
  HudSnapshot,
  MatchConfig,
  MatchResult,
  PlayerProfile,
} from '../types/game';

interface Props {
  profile: PlayerProfile;
  config: MatchConfig;
  onMatchFinished: (result: MatchResult) => void;
  onExitToMenu: () => void;
  onRematch: () => void;
  voiceActive: boolean;
  voiceMuted: boolean;
  onToggleVoice: () => void;
}

export function ArenaView({
  profile,
  config,
  onMatchFinished,
  onExitToMenu,
  onRematch,
  voiceActive,
  voiceMuted,
  onToggleVoice,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);

  const [screenState, setScreenState] = useState<GameScreenState>('PLAYING');
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [showTouchControls, setShowTouchControls] = useState(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
  });

  const [hud, setHud] = useState<HudSnapshot>({
    playerHp: 140,
    playerMaxHp: 140,
    playerStamina: 100,
    playerMaxStamina: 100,
    playerSpecialCd: 0,
    playerSpecialMaxCd: 4.5,
    opponentName: 'Challenger',
    opponentHp: 160,
    opponentMaxHp: 160,
    remainingEnemies: 1,
    timeRemaining: 120,
    comboCount: 0,
    dps: 0,
    roundLabel: 'Arena',
  });

  const heldKeysRef = useRef<Set<string>>(new Set());
  const touchMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchBlockRef = useRef<boolean>(false);
  const aimAngleRef = useRef<number | null>(null);
  const prevGamepadButtonsRef = useRef<boolean[]>([]);
  const queuedRef = useRef<{ attack: boolean; special: boolean; dash: boolean }>({
    attack: false,
    special: false,
    dash: false,
  });

  useEffect(() => {
    const sim = new GameSimulation(profile, config, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMatchComplete: (result) => {
        setMatchResult(result);
        setScreenState('GAME_OVER');
        onMatchFinished(result);
        if (sim.isOnlineMatch()) {
          multiplayerClient.sendMatchOver();
        }
      },
      onRemoteStateSend: (state) => {
        multiplayerClient.sendFighterState(state);
      },
      onRemoteHitSend: (hit) => {
        multiplayerClient.sendCombatHit(hit);
      },
    });
    simRef.current = sim;

    // Wire incoming network state if online match
    multiplayerClient.setCombatListeners(
      (senderId, state) => sim.applyRemoteState(senderId, state),
      (hit) => sim.applyRemoteHit(hit)
    );

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const keys = heldKeysRef.current;
      let mx = touchMoveRef.current.x;
      let my = touchMoveRef.current.y;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;

      let gpBlock = false;
      let gpAim: number | null = aimAngleRef.current;
      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads?.[0];
        if (pad) {
          const ax0 = Math.abs(pad.axes[0] || 0) > 0.18 ? pad.axes[0] : 0;
          const ax1 = Math.abs(pad.axes[1] || 0) > 0.18 ? pad.axes[1] : 0;
          mx += ax0;
          my += ax1;
          if (pad.buttons[14]?.pressed) mx -= 1; // D-pad Left
          if (pad.buttons[15]?.pressed) mx += 1; // D-pad Right
          if (pad.buttons[12]?.pressed) my -= 1; // D-pad Up
          if (pad.buttons[13]?.pressed) my += 1; // D-pad Down

          const rx = pad.axes[2] || 0;
          const ry = pad.axes[3] || 0;
          if (Math.hypot(rx, ry) > 0.25) {
            gpAim = Math.atan2(ry, rx);
          }

          const prevBtns = prevGamepadButtonsRef.current;
          const justPressed = (idx: number) =>
            Boolean(pad.buttons[idx]?.pressed) && !prevBtns[idx];

          if (justPressed(0) || justPressed(2) || justPressed(7)) {
            queuedRef.current.attack = true;
          }
          if (justPressed(1) || justPressed(3)) {
            queuedRef.current.special = true;
          }
          if (justPressed(5)) {
            queuedRef.current.dash = true;
          }
          if (justPressed(9)) {
            setScreenState((prev) => {
              const next = prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev;
              simRef.current?.setPaused(next === 'PAUSED');
              return next;
            });
          }
          gpBlock = Boolean(pad.buttons[4]?.pressed || pad.buttons[6]?.pressed);
          prevGamepadButtonsRef.current = pad.buttons.map((b) => b.pressed);
        }
      }

      const input: InputState = {
        moveX: mx,
        moveY: my,
        aimAngle: gpAim,
        attackQueued: queuedRef.current.attack,
        specialQueued: queuedRef.current.special,
        dashQueued: queuedRef.current.dash,
        blockHeld:
          keys.has('ShiftLeft') ||
          keys.has('ShiftRight') ||
          keys.has('KeyL') ||
          touchBlockRef.current ||
          gpBlock,
      };
      queuedRef.current.attack = false;
      queuedRef.current.special = false;
      queuedRef.current.dash = false;

      sim.step(dt, input, ctx);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      multiplayerClient.setCombatListeners(undefined, undefined);
    };
  }, [config]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        setScreenState((prev) => {
          const next = prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev;
          simRef.current?.setPaused(next === 'PAUSED');
          return next;
        });
        return;
      }
      heldKeysRef.current.add(e.code);
      if (e.code === 'KeyJ') queuedRef.current.attack = true;
      if (e.code === 'KeyK') queuedRef.current.special = true;
      if (e.code === 'Space') {
        e.preventDefault();
        queuedRef.current.dash = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const onBlur = () => {
      heldKeysRef.current.clear();
      touchBlockRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    aimAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') return;
    if (e.button === 0) queuedRef.current.attack = true;
    if (e.button === 2) queuedRef.current.special = true;
  };

  const togglePause = () => {
    if (screenState === 'GAME_OVER') return;
    const next = screenState === 'PLAYING' ? 'PAUSED' : 'PLAYING';
    setScreenState(next);
    simRef.current?.setPaused(next === 'PAUSED');
  };

  const toggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
  };

  const playerHpPct = Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100));
  const oppHpPct = Math.max(0, Math.min(100, (hud.opponentHp / Math.max(1, hud.opponentMaxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.playerStamina / Math.max(1, hud.playerMaxStamina)) * 100));

  return (
    <div className="relative w-screen h-screen bg-[#14110F] flex items-center justify-center overflow-hidden select-none">
      {/* Isolated Canvas Viewport */}
      <canvas
        ref={canvasRef}
        width={1120}
        height={660}
        onPointerMove={handleCanvasPointerMove}
        onPointerDown={handleCanvasPointerDown}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full object-contain cursor-crosshair"
      />

      {/* World-Matched Low-Occlusion HUD (pointer-events-none wrapper) */}
      <div
        className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5"
        style={{
          paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        {/* Top Row: Player Bar - Match Info - Opponent Bar & Controls */}
        <div className="flex items-start justify-between gap-3">
          {/* Player Status Cluster */}
          <div className="w-56 sm:w-72 bg-[#1C1714]/90 border border-[#FAF3E0]/15 rounded-lg p-2.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-[#FAF3E0] truncate max-w-[140px]">
                {profile.displayName}
              </span>
              <span className="font-mono-num text-emerald-400">
                HP {hud.playerHp}/{hud.playerMaxHp}
              </span>
            </div>
            <div className="h-2.5 bg-[#14110F] rounded overflow-hidden mb-1.5">
              <div
                className="h-full bg-emerald-500 transition-[width] duration-100"
                style={{ width: `${playerHpPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#B8A994]">
              <span className="font-mono-num">STM {hud.playerStamina}</span>
              <span className="font-mono-num">
                {hud.playerSpecialCd > 0 ? `SPL ${hud.playerSpecialCd}s` : 'SPL READY'}
              </span>
            </div>
            <div className="h-1 bg-[#14110F] rounded overflow-hidden mt-1">
              <div
                className="h-full bg-amber-400 transition-[width] duration-100"
                style={{ width: `${stamPct}%` }}
              />
            </div>
          </div>

          {/* Center Match Clock & Mode */}
          <div className="bg-[#1C1714]/90 border border-[#FAF3E0]/15 rounded-lg px-4 py-2 text-center shrink-0">
            <div className="text-[11px] text-[#B8A994] font-medium">{hud.roundLabel}</div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#FAF3E0] leading-tight">
              {config.practiceDummy ? `${hud.dps} DPS` : `${hud.timeRemaining}s`}
            </div>
            {hud.comboCount > 1 && (
              <div className="font-mono-num text-[11px] text-amber-400 font-bold">
                {hud.comboCount}x COMBO
              </div>
            )}
          </div>

          {/* Opponent Bar + Interactive HUD Actions */}
          <div className="flex items-start gap-2">
            <div className="hidden sm:block w-64 bg-[#1C1714]/90 border border-[#FAF3E0]/15 rounded-lg p-2.5">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-[#FAF3E0] truncate max-w-[140px]">
                  {hud.opponentName}
                </span>
                <span className="font-mono-num text-red-400">
                  {config.practiceDummy ? 'DUMMY' : `${hud.opponentHp}/${hud.opponentMaxHp}`}
                </span>
              </div>
              <div className="h-2.5 bg-[#14110F] rounded overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-[width] duration-100"
                  style={{ width: `${oppHpPct}%` }}
                />
              </div>
              {hud.remainingEnemies > 1 && (
                <div className="text-[11px] text-[#B8A994] mt-1 font-mono-num">
                  {hud.remainingEnemies} foes remaining
                </div>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {(config.mode === 'online' || config.mode === 'private' || voiceActive) && (
                <button
                  type="button"
                  onClick={onToggleVoice}
                  title={voiceActive ? (voiceMuted ? 'Unmute Voice' : 'Mute Voice') : 'Join Voice Chat'}
                  className={`p-2.5 rounded-lg border transition-colors ${
                    voiceActive && !voiceMuted
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-[#1C1714]/90 border-[#FAF3E0]/15 text-[#FAF3E0] hover:border-amber-500/60'
                  }`}
                >
                  {voiceActive && !voiceMuted ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTouchControls((v) => !v)}
                title="Toggle Mobile Touch Controls"
                className={`p-2.5 rounded-lg border transition-colors ${
                  showTouchControls
                    ? 'bg-amber-600/80 border-amber-400 text-white'
                    : 'bg-[#1C1714]/90 border-[#FAF3E0]/15 text-[#FAF3E0] hover:border-amber-500/60'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="p-2.5 rounded-lg bg-[#1C1714]/90 border border-[#FAF3E0]/15 text-[#FAF3E0] hover:border-amber-500/60 transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={togglePause}
                title="Pause (Esc)"
                className="p-2.5 rounded-lg bg-[#1C1714]/90 border border-[#FAF3E0]/15 text-[#FAF3E0] hover:border-amber-500/60 transition-colors"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Row: Touch Controls (Mobile/Toggle) OR Single Flat Control Hint */}
        {showTouchControls ? (
          <div className="pointer-events-auto flex items-end justify-between pb-2 px-2 touch-none">
            {/* Virtual D-Pad */}
            <div className="grid grid-cols-3 gap-1.5 w-36 h-36">
              <div />
              <button
                type="button"
                onPointerDown={() => (touchMoveRef.current.y = -1)}
                onPointerUp={() => (touchMoveRef.current.y = 0)}
                onPointerCancel={() => (touchMoveRef.current.y = 0)}
                onPointerLeave={() => (touchMoveRef.current.y = 0)}
                className="bg-[#1C1714]/85 border border-[#FAF3E0]/20 rounded-lg text-[#FAF3E0] font-bold active:bg-amber-500/40 touch-none"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => (touchMoveRef.current.x = -1)}
                onPointerUp={() => (touchMoveRef.current.x = 0)}
                onPointerCancel={() => (touchMoveRef.current.x = 0)}
                onPointerLeave={() => (touchMoveRef.current.x = 0)}
                className="bg-[#1C1714]/85 border border-[#FAF3E0]/20 rounded-lg text-[#FAF3E0] font-bold active:bg-amber-500/40 touch-none"
              >
                ◀
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => (touchMoveRef.current.x = 1)}
                onPointerUp={() => (touchMoveRef.current.x = 0)}
                onPointerCancel={() => (touchMoveRef.current.x = 0)}
                onPointerLeave={() => (touchMoveRef.current.x = 0)}
                className="bg-[#1C1714]/85 border border-[#FAF3E0]/20 rounded-lg text-[#FAF3E0] font-bold active:bg-amber-500/40 touch-none"
              >
                ▶
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => (touchMoveRef.current.y = 1)}
                onPointerUp={() => (touchMoveRef.current.y = 0)}
                onPointerCancel={() => (touchMoveRef.current.y = 0)}
                onPointerLeave={() => (touchMoveRef.current.y = 0)}
                className="bg-[#1C1714]/85 border border-[#FAF3E0]/20 rounded-lg text-[#FAF3E0] font-bold active:bg-amber-500/40 touch-none"
              >
                ▼
              </button>
              <div />
            </div>

            {/* Action Buttons (A/B/L/R Gamepad-Compatible Layout) */}
            <div className="grid grid-cols-2 gap-2 touch-none">
              <button
                type="button"
                onPointerDown={() => (queuedRef.current.special = true)}
                className="w-16 h-16 rounded-full bg-amber-600/85 border border-amber-300 text-white flex flex-col items-center justify-center text-[11px] font-bold active:scale-95 touch-none"
              >
                <Zap className="w-5 h-5" />
                Special
              </button>
              <button
                type="button"
                onPointerDown={() => (queuedRef.current.attack = true)}
                className="w-16 h-16 rounded-full bg-red-600/90 border border-red-300 text-white flex flex-col items-center justify-center text-[11px] font-bold active:scale-95 touch-none"
              >
                <Swords className="w-5 h-5" />
                Attack
              </button>
              <button
                type="button"
                onPointerDown={() => (touchBlockRef.current = true)}
                onPointerUp={() => (touchBlockRef.current = false)}
                onPointerCancel={() => (touchBlockRef.current = false)}
                onPointerLeave={() => (touchBlockRef.current = false)}
                className="w-16 h-12 rounded-lg bg-[#1C1714]/90 border border-sky-400/50 text-sky-300 flex items-center justify-center gap-1 text-xs font-semibold active:bg-sky-500/30 touch-none"
              >
                <Shield className="w-4 h-4" />
                Block
              </button>
              <button
                type="button"
                onPointerDown={() => (queuedRef.current.dash = true)}
                className="w-16 h-12 rounded-lg bg-[#1C1714]/90 border border-[#FAF3E0]/30 text-[#FAF3E0] text-xs font-semibold active:bg-amber-500/30 touch-none"
              >
                Dash
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center text-xs text-[#B8A994]/80 pb-1">
            WASD Move · Click / J Attack · Right-Click / K Special · Space Dash · Shift Block · Esc Pause
          </div>
        )}
      </div>

      {/* Pause Modal */}
      {screenState === 'PAUSED' && (
        <div className="absolute inset-0 bg-[#14110F]/80 flex items-center justify-center p-4 z-30">
          <div className="w-full max-w-sm bg-[#241E1A] border border-[#FAF3E0]/15 rounded-xl p-6 text-center">
            <h2 className="font-display text-2xl font-bold text-[#FAF3E0] mb-1">Match Paused</h2>
            <p className="text-sm text-[#B8A994] mb-6">{hud.roundLabel}</p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4" />
                Resume Fight
              </button>
              <button
                type="button"
                onClick={onRematch}
                className="w-full py-2.5 px-4 rounded-lg bg-[#332B25] hover:bg-[#3F352E] text-[#FAF3E0] font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Restart Match
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full py-2.5 px-4 rounded-lg border border-[#FAF3E0]/15 hover:border-red-400/50 text-[#FAF3E0] font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Exit to Title Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Victory Summary Modal */}
      {screenState === 'GAME_OVER' && matchResult && (
        <div className="absolute inset-0 bg-[#14110F]/85 flex items-center justify-center p-4 z-30">
          <div className="w-full max-w-md bg-[#241E1A] border border-[#FAF3E0]/15 rounded-xl p-6">
            <div className="text-center mb-5">
              <div
                className={`text-sm font-semibold mb-1 ${
                  matchResult.won ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {matchResult.won ? 'COLOSSEUM VICTORY' : 'DEFEATED'}
              </div>
              <h2 className="font-display text-3xl font-bold text-[#FAF3E0]">
                {matchResult.won ? 'You Won the Bout' : 'Tater Down'}
              </h2>
              <p className="text-sm text-[#B8A994] mt-1">{matchResult.summaryText}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-[#181411] border border-[#FAF3E0]/10 rounded-lg p-4 mb-5 text-sm">
              <div>
                <div className="text-xs text-[#B8A994]">Potato Coins</div>
                <div className="font-mono-num text-lg font-bold text-amber-400">
                  +{matchResult.potatoCoinsEarned}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#B8A994]">Boss Coins</div>
                <div className="font-mono-num text-lg font-bold text-orange-400">
                  +{matchResult.bossCoinsEarned}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#B8A994]">Damage Dealt</div>
                <div className="font-mono-num text-base font-semibold text-[#FAF3E0]">
                  {matchResult.damageDealt}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#B8A994]">
                  {matchResult.mmrDelta !== 0 ? 'Ranked MMR' : 'Match Time'}
                </div>
                <div
                  className={`font-mono-num text-base font-semibold ${
                    matchResult.mmrDelta > 0
                      ? 'text-emerald-400'
                      : matchResult.mmrDelta < 0
                        ? 'text-red-400'
                        : 'text-[#FAF3E0]'
                  }`}
                >
                  {matchResult.mmrDelta !== 0
                    ? `${matchResult.mmrDelta > 0 ? '+' : ''}${matchResult.mmrDelta} MMR`
                    : `${matchResult.durationSec}s`}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onRematch}
                className="flex-1 py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14110F] font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="flex-1 py-2.5 px-4 rounded-lg bg-[#332B25] hover:bg-[#3F352E] text-[#FAF3E0] font-medium transition-colors whitespace-nowrap"
              >
                Return to Hub
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
