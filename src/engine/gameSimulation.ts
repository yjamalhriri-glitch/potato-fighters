import { soundEngine } from '../audio/soundEngine';
import {
  SKINS_CATALOG,
  STORY_CHAPTERS,
  WEAPONS_CATALOG,
  getSkinById,
  getWeaponById,
} from '../data/catalog';
import type {
  HudSnapshot,
  MatchConfig,
  MatchResult,
  PlayerProfile,
  PotatoSkin,
  PotatoWeapon,
} from '../types/game';
import {
  drawPotatoFighter,
  type RenderFighter,
  type RenderFloatingText,
  type RenderParticle,
  type RenderPickup,
  type RenderProjectile,
} from './renderer';

export interface InputState {
  moveX: number;
  moveY: number;
  aimAngle: number | null;
  attackQueued: boolean;
  specialQueued: boolean;
  dashQueued: boolean;
  blockHeld: boolean;
}

interface SimFighter extends RenderFighter {
  stamina: number;
  maxStamina: number;
  attackCd: number;
  specialCd: number;
  specialMaxCd: number;
  dashCd: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  aiThinkTimer: number;
  aiAction: 'chase' | 'strafe' | 'retreat' | 'windup';
  aiStrafeDir: number;
  damageScale: number;
  armorPct: number;
  critChance: number;
  moveSpeed: number;
  burnTimer: number;
  frostTimer: number;
  totalDamageDealt: number;
  hitsLanded: number;
  remoteTargetX?: number;
  remoteTargetY?: number;
}

interface SimProjectile extends RenderProjectile {
  ownerId: string;
  team: 'player' | 'enemy' | 'ally';
  damage: number;
  knockback: number;
  special: PotatoWeapon['special'];
  life: number;
  pierce: boolean;
}

const ARENA_W = 1120;
const ARENA_H = 660;
const ARENA_CENTER_X = ARENA_W / 2;
const ARENA_CENTER_Y = ARENA_H / 2;
const ARENA_RADIUS_X = 480;
const ARENA_RADIUS_Y = 270;

export class GameSimulation {
  private fighters: SimFighter[] = [];
  private projectiles: SimProjectile[] = [];
  private particles: RenderParticle[] = [];
  private floatingTexts: RenderFloatingText[] = [];
  private pickups: RenderPickup[] = [];

  private config: MatchConfig;
  private profile: PlayerProfile;
  private floorImage: HTMLImageElement | null = null;
  private floorLoaded = false;

  private elapsedSec = 0;
  private timeRemaining = 120;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private pickupSpawnTimer = 9;
  private comboCount = 0;
  private comboResetTimer = 0;
  private dpsWindowDamage = 0;
  private dpsTimer = 0;
  private currentDps = 0;
  private finished = false;
  private paused = false;

  private inputBuffer: { attack: number; special: number; dash: number } = {
    attack: 0,
    special: 0,
    dash: 0,
  };

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onMatchComplete: (result: MatchResult) => void;
  private onRemoteStateSend?: (state: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: number;
    hp: number;
    swingProgress: number;
    shieldActive: boolean;
    dashTimer: number;
  }) => void;
  private onRemoteHitSend?: (hit: {
    targetId: string;
    damage: number;
    crit: boolean;
    kbX: number;
    kbY: number;
  }) => void;

  private remoteSyncAccum = 0;
  private remoteHeartbeatAccum = 0;
  private lastSentNetState: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: number;
    hp: number;
    swingProgress: number;
    shieldActive: boolean;
    dashTimer: number;
  } | null = null;
  private lastHudPush = 0;

  constructor(
    profile: PlayerProfile,
    config: MatchConfig,
    callbacks: {
      onHudUpdate: (hud: HudSnapshot) => void;
      onMatchComplete: (result: MatchResult) => void;
      onRemoteStateSend?: (state: {
        x: number;
        y: number;
        vx: number;
        vy: number;
        facing: number;
        hp: number;
        swingProgress: number;
        shieldActive: boolean;
        dashTimer: number;
      }) => void;
      onRemoteHitSend?: (hit: {
        targetId: string;
        damage: number;
        crit: boolean;
        kbX: number;
        kbY: number;
      }) => void;
    }
  ) {
    this.profile = profile;
    this.config = config;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onMatchComplete = callbacks.onMatchComplete;
    this.onRemoteStateSend = callbacks.onRemoteStateSend;
    this.onRemoteHitSend = callbacks.onRemoteHitSend;

    const img = new Image();
    img.src = '/src/assets/images/arena_battleground_floor_1795772278054.jpg';
    img.onload = () => {
      this.floorImage = img;
      this.floorLoaded = true;
    };

    this.setupMatch();
  }

  private setupMatch() {
    this.fighters = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.pickups = [];
    this.finished = false;
    this.elapsedSec = 0;

    // Fair-play balanced mode in Ranked, Online, Private, Tournament!
    // Boss Coin upgrades apply in Story, Practice, and Skirmish!
    const useUpgrades =
      this.config.mode === 'story' ||
      this.config.mode === 'practice' ||
      this.config.mode === 'skirmish';

    const u = this.profile.upgrades;
    const playerMaxHp = useUpgrades ? 140 + u.vitality * 18 : 160;
    const playerDmgScale = useUpgrades ? 1 + u.fury * 0.06 : 1;
    const playerSpeed = useUpgrades ? 245 * (1 + u.reflex * 0.04) : 255;
    const playerCrit = useUpgrades ? 0.08 + u.precision * 0.035 : 0.1;
    const playerArmor = useUpgrades ? Math.min(0.45, u.peel * 0.03) : 0;
    const playerCdScale = useUpgrades ? Math.max(0.5, 1 - u.sprout * 0.05) : 1;

    const playerSkin = getSkinById(this.profile.equippedSkinId);
    const playerWeapon = getWeaponById(this.profile.equippedWeaponId);

    const player: SimFighter = {
      id: this.profile.id,
      name: this.profile.displayName || 'You',
      team: 'player',
      x: ARENA_CENTER_X - 240,
      y: ARENA_CENTER_Y,
      vx: 0,
      vy: 0,
      radius: 28,
      facing: 0,
      hp: playerMaxHp,
      maxHp: playerMaxHp,
      skin: playerSkin,
      weapon: playerWeapon,
      swingProgress: 0,
      swingDir: 1,
      hitFlash: 0,
      dashTimer: 0,
      shieldActive: false,
      telegraphTimer: 0,
      squashX: 1,
      squashY: 1,
      stamina: 100,
      maxStamina: 100,
      attackCd: 0,
      specialCd: 0,
      specialMaxCd: 4.5 * playerCdScale,
      dashCd: 0,
      dashDirX: 1,
      dashDirY: 0,
      invulnTimer: 0,
      aiThinkTimer: 0,
      aiAction: 'chase',
      aiStrafeDir: 1,
      damageScale: playerDmgScale,
      armorPct: playerArmor,
      critChance: playerCrit,
      moveSpeed: playerSpeed,
      burnTimer: 0,
      frostTimer: 0,
      totalDamageDealt: 0,
      hitsLanded: 0,
    };
    this.fighters.push(player);

    if (this.config.mode === 'story') {
      const chap =
        STORY_CHAPTERS.find((c) => c.id === this.config.chapterId) ?? STORY_CHAPTERS[0];
      this.timeRemaining = 150;
      this.fighters.push(
        this.makeAiFighter({
          id: `boss-${chap.id}`,
          name: chap.bossName,
          team: 'enemy',
          x: ARENA_CENTER_X + 240,
          y: ARENA_CENTER_Y,
          hp: chap.bossHp,
          skin: getSkinById(chap.bossSkinId),
          weapon: getWeaponById(chap.bossWeaponId),
          damageScale: chap.bossDamageScale,
          moveSpeed: 210 * chap.bossSpeedScale,
          radius: 36,
          isBoss: true,
        })
      );
    } else if (this.config.mode === 'practice' && this.config.practiceDummy) {
      this.timeRemaining = 999;
      this.fighters.push(
        this.makeAiFighter({
          id: 'dummy-1',
          name: 'Sack-O-Spuds Dummy',
          team: 'enemy',
          x: ARENA_CENTER_X + 180,
          y: ARENA_CENTER_Y,
          hp: 9999,
          skin: SKINS_CATALOG[4],
          weapon: WEAPONS_CATALOG[0],
          damageScale: 0,
          moveSpeed: 0,
          radius: 32,
          isDummy: true,
        })
      );
    } else if (this.config.mode === 'online' || this.config.mode === 'private' || (this.config.mode === 'ranked' && this.config.opponentProfile)) {
      this.timeRemaining = 120;
      const opp = this.config.opponentProfile!;
      this.fighters.push(
        this.makeAiFighter({
          id: opp.id,
          name: opp.displayName,
          team: 'enemy',
          x: ARENA_CENTER_X + 240,
          y: ARENA_CENTER_Y,
          hp: 160,
          skin: getSkinById(opp.skinId),
          weapon: getWeaponById(opp.weaponId),
          damageScale: 1,
          moveSpeed: 255,
          radius: 28,
        })
      );
    } else if (this.config.mode === 'tournament') {
      const round = this.config.tournamentRound || 1;
      const roundScale = 0.95 + (round - 1) * 0.18;
      this.timeRemaining = 120;
      const opp = this.config.opponentProfile;
      this.fighters.push(
        this.makeAiFighter({
          id: `tourney-r${round}`,
          name: opp?.displayName || `Tournament Seed #${round}`,
          team: 'enemy',
          x: ARENA_CENTER_X + 240,
          y: ARENA_CENTER_Y,
          hp: Math.round(165 * roundScale),
          skin: getSkinById(opp?.skinId || SKINS_CATALOG[round * 25].id),
          weapon: getWeaponById(opp?.weaponId || WEAPONS_CATALOG[round * 22].id),
          damageScale: roundScale,
          moveSpeed: 225 + round * 16,
          radius: 30,
        })
      );
    } else if (this.config.mode === 'skirmish') {
      const fmt = this.config.skirmishFormat || '1v1';
      this.timeRemaining = 120;
      const diffScale =
        this.config.aiDifficulty === 'easy'
          ? 0.78
          : this.config.aiDifficulty === 'hard'
            ? 1.15
            : this.config.aiDifficulty === 'nightmare'
              ? 1.35
              : 0.98;

      if (fmt === '2v2') {
        this.fighters.push(
          this.makeAiFighter({
            id: 'ally-1',
            name: 'Spud Wingman',
            team: 'ally',
            x: ARENA_CENTER_X - 210,
            y: ARENA_CENTER_Y + 115,
            hp: 155,
            skin: SKINS_CATALOG[18],
            weapon: WEAPONS_CATALOG[14],
            damageScale: 0.95,
            moveSpeed: 230,
            radius: 27,
          })
        );
        this.fighters.push(
          this.makeAiFighter({
            id: 'enemy-1',
            name: 'Crispy Bruiser',
            team: 'enemy',
            x: ARENA_CENTER_X + 220,
            y: ARENA_CENTER_Y - 90,
            hp: Math.round(160 * diffScale),
            skin: SKINS_CATALOG[32],
            weapon: WEAPONS_CATALOG[26],
            damageScale: diffScale,
            moveSpeed: 225,
            radius: 28,
          })
        );
        this.fighters.push(
          this.makeAiFighter({
            id: 'enemy-2',
            name: 'Tater Striker',
            team: 'enemy',
            x: ARENA_CENTER_X + 220,
            y: ARENA_CENTER_Y + 95,
            hp: Math.round(150 * diffScale),
            skin: SKINS_CATALOG[54],
            weapon: WEAPONS_CATALOG[47],
            damageScale: diffScale,
            moveSpeed: 235,
            radius: 27,
          })
        );
      } else if (fmt === 'ffa4') {
        const spots = [
          [ARENA_CENTER_X + 230, ARENA_CENTER_Y - 110],
          [ARENA_CENTER_X + 230, ARENA_CENTER_Y + 110],
          [ARENA_CENTER_X, ARENA_CENTER_Y - 165],
        ];
        spots.forEach(([sx, sy], idx) => {
          this.fighters.push(
            this.makeAiFighter({
              id: `ffa-${idx + 1}`,
              name: ['Hash Knight', 'Waffle Rogue', 'Gnocchi Mage'][idx],
              team: 'enemy',
              x: sx,
              y: sy,
              hp: Math.round(145 * diffScale),
              skin: SKINS_CATALOG[(idx + 1) * 21],
              weapon: WEAPONS_CATALOG[(idx + 1) * 19],
              damageScale: diffScale,
              moveSpeed: 220 + idx * 10,
              radius: 27,
            })
          );
        });
      } else {
        this.fighters.push(
          this.makeAiFighter({
            id: 'skirmish-1',
            name: 'Arena Rival',
            team: 'enemy',
            x: ARENA_CENTER_X + 230,
            y: ARENA_CENTER_Y,
            hp: Math.round(160 * diffScale),
            skin: SKINS_CATALOG[29],
            weapon: WEAPONS_CATALOG[35],
            damageScale: diffScale,
            moveSpeed: 230 * diffScale,
            radius: 28,
          })
        );
      }
    } else {
      // Ranked or Offline Practice 1v1
      this.timeRemaining = 120;
      const diffScale =
        this.config.mode === 'ranked'
          ? 1.08
          : this.config.aiDifficulty === 'easy'
            ? 0.72
            : this.config.aiDifficulty === 'hard'
              ? 1.18
              : this.config.aiDifficulty === 'nightmare'
                ? 1.38
                : 0.95;

      const skinIdx = this.config.mode === 'ranked' ? 42 : 11;
      const wepIdx = this.config.mode === 'ranked' ? 38 : 16;
      this.fighters.push(
        this.makeAiFighter({
          id: 'rival-1',
          name: this.config.mode === 'ranked' ? 'Ranked Challenger' : 'Practice Sparring Bot',
          team: 'enemy',
          x: ARENA_CENTER_X + 230,
          y: ARENA_CENTER_Y,
          hp: this.config.mode === 'ranked' ? 160 : Math.round(150 * diffScale),
          skin: SKINS_CATALOG[skinIdx],
          weapon: WEAPONS_CATALOG[wepIdx],
          damageScale: diffScale,
          moveSpeed: this.config.mode === 'ranked' ? 245 : 215 * diffScale,
          radius: 28,
        })
      );
    }
  }

  private makeAiFighter(opts: {
    id: string;
    name: string;
    team: 'enemy' | 'ally';
    x: number;
    y: number;
    hp: number;
    skin: PotatoSkin;
    weapon: PotatoWeapon;
    damageScale: number;
    moveSpeed: number;
    radius: number;
    isBoss?: boolean;
    isDummy?: boolean;
  }): SimFighter {
    return {
      id: opts.id,
      name: opts.name,
      team: opts.team,
      x: opts.x,
      y: opts.y,
      vx: 0,
      vy: 0,
      radius: opts.radius,
      facing: Math.PI,
      hp: opts.hp,
      maxHp: opts.hp,
      skin: opts.skin,
      weapon: opts.weapon,
      swingProgress: 0,
      swingDir: 1,
      hitFlash: 0,
      dashTimer: 0,
      shieldActive: false,
      telegraphTimer: 0,
      squashX: 1,
      squashY: 1,
      isBoss: opts.isBoss,
      isDummy: opts.isDummy,
      stamina: 100,
      maxStamina: 100,
      attackCd: 0.4,
      specialCd: 2.5,
      specialMaxCd: 5,
      dashCd: 0,
      dashDirX: -1,
      dashDirY: 0,
      invulnTimer: 0,
      aiThinkTimer: 0.25,
      aiAction: 'chase',
      aiStrafeDir: 1,
      damageScale: opts.damageScale,
      armorPct: 0,
      critChance: 0.08,
      moveSpeed: opts.moveSpeed,
      burnTimer: 0,
      frostTimer: 0,
      totalDamageDealt: 0,
      hitsLanded: 0,
    };
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  isOnlineMatch(): boolean {
    return (
      this.config.mode === 'online' ||
      this.config.mode === 'private' ||
      (this.config.mode === 'ranked' && Boolean(this.config.opponentProfile))
    );
  }

  applyRemoteState(
    senderId: string,
    state: Partial<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      facing: number;
      hp: number;
      swingProgress: number;
      shieldActive: boolean;
      dashTimer: number;
    }>
  ) {
    const target = this.fighters.find((f) => f.id === senderId);
    if (!target) return;
    if (typeof state.x === 'number') target.remoteTargetX = state.x;
    if (typeof state.y === 'number') target.remoteTargetY = state.y;
    if (typeof state.vx === 'number') target.vx = state.vx;
    if (typeof state.vy === 'number') target.vy = state.vy;
    if (typeof state.facing === 'number') target.facing = state.facing;
    if (typeof state.swingProgress === 'number') target.swingProgress = state.swingProgress;
    if (typeof state.shieldActive === 'boolean') target.shieldActive = state.shieldActive;
    if (typeof state.dashTimer === 'number') target.dashTimer = state.dashTimer;
  }

  applyRemoteHit(hit: { targetId: string; damage: number; crit: boolean; kbX: number; kbY: number }) {
    const player = this.fighters[0];
    if (!player || hit.targetId !== player.id) return;
    if (player.invulnTimer > 0) return;

    const finalDmg = player.shieldActive ? Math.round(hit.damage * 0.3) : hit.damage;
    player.hp = Math.max(0, player.hp - finalDmg);
    player.hitFlash = 0.09;
    player.vx += hit.kbX;
    player.vy += hit.kbY;
    this.shakeIntensity = Math.max(this.shakeIntensity, hit.crit ? 10 : 6);
    soundEngine.playHit(hit.crit);
    this.spawnFloatingText(player.x, player.y - 34, `-${finalDmg}`, hit.crit ? '#FBBF24' : '#EF4444', hit.crit ? 1.3 : 1);
    this.spawnHitParticles(player.x, player.y, '#EF4444', 10);
  }

  step(rawDt: number, input: InputState, ctx: CanvasRenderingContext2D) {
    const dt = Math.max(0, Math.min(rawDt, 0.05));

    if (!this.paused && !this.finished) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt, input);
      }
    }

    this.render(ctx);
  }

  private updateSimulation(dt: number, input: InputState) {
    this.elapsedSec += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 36);
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboCount = 0;
    }

    this.dpsTimer += dt;
    if (this.dpsTimer >= 1.0) {
      this.currentDps = Math.round(this.dpsWindowDamage / this.dpsTimer);
      this.dpsWindowDamage = 0;
      this.dpsTimer = 0;
    }

    // Input buffer decay (120ms)
    if (input.attackQueued) this.inputBuffer.attack = 0.14;
    else this.inputBuffer.attack = Math.max(0, this.inputBuffer.attack - dt);

    if (input.specialQueued) this.inputBuffer.special = 0.14;
    else this.inputBuffer.special = Math.max(0, this.inputBuffer.special - dt);

    if (input.dashQueued) this.inputBuffer.dash = 0.14;
    else this.inputBuffer.dash = Math.max(0, this.inputBuffer.dash - dt);

    const player = this.fighters[0];
    if (player && player.hp > 0) {
      this.updatePlayer(player, dt, input);
    }

    // Update AI fighters (unless remote human controlled)
    for (let i = 1; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      if (f.hp <= 0) continue;
      if (this.isOnlineMatch() && f.team === 'enemy') {
        this.updateFighterPhysicsOnly(f, dt);
      } else {
        this.updateAiFighter(f, dt);
      }
    }

    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Broadcast delta player state in online match (up to 25Hz, only changed fields)
    if (this.isOnlineMatch() && player && this.onRemoteStateSend) {
      this.remoteSyncAccum += dt;
      this.remoteHeartbeatAccum += dt;
      if (this.remoteSyncAccum >= 0.04) {
        this.remoteSyncAccum = 0;
        const curr = {
          x: Math.round(player.x * 10) / 10,
          y: Math.round(player.y * 10) / 10,
          vx: Math.round(player.vx),
          vy: Math.round(player.vy),
          facing: Math.round(player.facing * 100) / 100,
          hp: Math.round(player.hp),
          swingProgress: Math.round(player.swingProgress * 100) / 100,
          shieldActive: player.shieldActive,
          dashTimer: Math.round(player.dashTimer * 100) / 100,
        };
        const prev = this.lastSentNetState;
        const forceFull = !prev || this.remoteHeartbeatAccum >= 0.25;
        if (forceFull) {
          this.remoteHeartbeatAccum = 0;
          this.lastSentNetState = curr;
          this.onRemoteStateSend(curr);
        } else {
          const delta: Record<string, unknown> = {};
          let changed = false;
          for (const key of Object.keys(curr) as Array<keyof typeof curr>) {
            if (curr[key] !== prev[key]) {
              delta[key] = curr[key];
              changed = true;
            }
          }
          if (changed) {
            this.lastSentNetState = curr;
            this.onRemoteStateSend(delta as typeof curr);
          }
        }
      }
    }

    // Push HUD snapshot (~15Hz)
    this.lastHudPush += dt;
    if (this.lastHudPush >= 0.065) {
      this.lastHudPush = 0;
      const aliveEnemies = this.fighters.filter((f) => f.team === 'enemy' && f.hp > 0);
      const primaryEnemy = aliveEnemies[0] || this.fighters.find((f) => f.team === 'enemy');
      this.onHudUpdate({
        playerHp: Math.ceil(player?.hp ?? 0),
        playerMaxHp: player?.maxHp ?? 100,
        playerStamina: Math.round(player?.stamina ?? 0),
        playerMaxStamina: player?.maxStamina ?? 100,
        playerSpecialCd: Math.max(0, Number((player?.specialCd ?? 0).toFixed(1))),
        playerSpecialMaxCd: player?.specialMaxCd ?? 4.5,
        opponentName: primaryEnemy?.name ?? 'Challenger',
        opponentHp: Math.ceil(primaryEnemy?.hp ?? 0),
        opponentMaxHp: primaryEnemy?.maxHp ?? 100,
        remainingEnemies: aliveEnemies.length,
        timeRemaining: Math.ceil(this.timeRemaining),
        comboCount: this.comboCount,
        dps: this.currentDps,
        roundLabel: this.getModeLabel(),
      });
    }

    this.checkMatchEnd();
  }

  private getModeLabel(): string {
    switch (this.config.mode) {
      case 'story':
        return 'Story Boss';
      case 'ranked':
        return 'Ranked Arena';
      case 'online':
        return 'Online PvP';
      case 'private':
        return 'Friend Match';
      case 'tournament':
        return `Tournament R${this.config.tournamentRound || 1}`;
      case 'skirmish':
        return 'CPU Skirmish';
      case 'practice':
        return this.config.practiceDummy ? 'DPS Training Lab' : 'Solo Practice';
    }
  }

  private updatePlayer(player: SimFighter, dt: number, input: InputState) {
    this.tickStatusEffects(player, dt);
    player.shieldActive = input.blockHeld && player.stamina > 8 && player.dashTimer <= 0;
    if (player.shieldActive) {
      player.stamina = Math.max(0, player.stamina - 22 * dt);
    } else {
      player.stamina = Math.min(player.maxStamina, player.stamina + 26 * dt);
    }

    const speedMult = (player.frostTimer > 0 ? 0.65 : 1) * (player.shieldActive ? 0.55 : 1);

    // Frame-rate-independent delta-time movement smoothing
    if (player.dashTimer <= 0) {
      const mag = Math.hypot(input.moveX, input.moveY);
      const nx = mag > 0 ? input.moveX / mag : 0;
      const ny = mag > 0 ? input.moveY / mag : 0;
      const moveLerp = 1 - Math.exp(-18 * dt);
      player.vx += (nx * player.moveSpeed * speedMult - player.vx) * moveLerp;
      player.vy += (ny * player.moveSpeed * speedMult - player.vy) * moveLerp;

      if (input.aimAngle !== null) {
        player.facing = input.aimAngle;
      } else if (mag > 0.15) {
        player.facing = Math.atan2(ny, nx);
      }
    }

    // Dash
    if (this.inputBuffer.dash > 0 && player.dashCd <= 0 && player.stamina >= 25) {
      this.inputBuffer.dash = 0;
      player.stamina -= 25;
      player.dashCd = 0.65;
      player.dashTimer = 0.16;
      player.invulnTimer = 0.2;
      const mag = Math.hypot(input.moveX, input.moveY);
      player.dashDirX = mag > 0.1 ? input.moveX / mag : Math.cos(player.facing);
      player.dashDirY = mag > 0.1 ? input.moveY / mag : Math.sin(player.facing);
      player.vx = player.dashDirX * 720;
      player.vy = player.dashDirY * 720;
      player.squashX = 1.32;
      player.squashY = 0.74;
      soundEngine.playDash();
      this.spawnHitParticles(player.x, player.y, '#FAF3E0', 7);
    }

    // Basic Attack
    if (this.inputBuffer.attack > 0 && player.attackCd <= 0 && !player.shieldActive) {
      this.inputBuffer.attack = 0;
      this.performAttack(player, false);
    }

    // Special Ability
    if (this.inputBuffer.special > 0 && player.specialCd <= 0 && !player.shieldActive) {
      this.inputBuffer.special = 0;
      this.performAttack(player, true);
    }

    this.updateFighterPhysicsOnly(player, dt);
  }

  private updateAiFighter(ai: SimFighter, dt: number) {
    this.tickStatusEffects(ai, dt);

    if (ai.isDummy) {
      ai.hp = ai.maxHp; // Dummy regenerates for infinite DPS lab
      this.updateFighterPhysicsOnly(ai, dt);
      return;
    }

    // Find nearest opposing fighter
    const targets = this.fighters.filter((f) => f.team !== ai.team && f.hp > 0);
    if (targets.length === 0) {
      this.updateFighterPhysicsOnly(ai, dt);
      return;
    }

    let nearest = targets[0];
    let minDist = Math.hypot(nearest.x - ai.x, nearest.y - ai.y);
    for (let i = 1; i < targets.length; i++) {
      const d = Math.hypot(targets[i].x - ai.x, targets[i].y - ai.y);
      if (d < minDist) {
        minDist = d;
        nearest = targets[i];
      }
    }

    const dx = nearest.x - ai.x;
    const dy = nearest.y - ai.y;
    const dist = Math.max(1, minDist);
    const angle = Math.atan2(dy, dx);
    ai.facing = angle;

    // Telegraphing boss heavy attack
    if (ai.telegraphTimer > 0) {
      ai.telegraphTimer -= dt;
      const brakeDamp = Math.exp(-12 * dt);
      ai.vx *= brakeDamp;
      ai.vy *= brakeDamp;
      if (ai.telegraphTimer <= 0) {
        this.performAttack(ai, true);
      }
      this.updateFighterPhysicsOnly(ai, dt);
      return;
    }

    ai.aiThinkTimer -= dt;
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = 0.25 + Math.random() * 0.35;
      ai.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
      const desiredRange = ai.weapon.category === 'Ranged' ? 230 : ai.weapon.range * 0.82;
      if (dist > desiredRange + 25) ai.aiAction = 'chase';
      else if (ai.weapon.category === 'Ranged' && dist < 130) ai.aiAction = 'retreat';
      else ai.aiAction = 'strafe';
    }

    const speedMult = ai.frostTimer > 0 ? 0.65 : 1;
    if (ai.dashTimer <= 0) {
      let mx = 0;
      let my = 0;
      if (ai.aiAction === 'chase') {
        mx = dx / dist;
        my = dy / dist;
      } else if (ai.aiAction === 'retreat') {
        mx = -dx / dist;
        my = -dy / dist;
      } else {
        mx = (-dy / dist) * ai.aiStrafeDir;
        my = (dx / dist) * ai.aiStrafeDir;
      }
      const aiLerp = 1 - Math.exp(-14 * dt);
      ai.vx += (mx * ai.moveSpeed * speedMult - ai.vx) * aiLerp;
      ai.vy += (my * ai.moveSpeed * speedMult - ai.vy) * aiLerp;
    }

    // Trigger special telegraph or normal attack
    const effectiveRange = ai.weapon.category === 'Ranged' ? 310 : ai.weapon.range + 15;
    if (dist <= effectiveRange) {
      if (ai.specialCd <= 0 && Math.random() < 0.35) {
        ai.telegraphTimer = ai.isBoss ? 0.55 : 0.38;
        ai.specialCd = ai.specialMaxCd;
      } else if (ai.attackCd <= 0) {
        this.performAttack(ai, false);
      }
    }

    // Boss dash gap closer
    if (ai.isBoss && dist > 260 && ai.dashCd <= 0) {
      ai.dashCd = 3.2;
      ai.dashTimer = 0.2;
      ai.vx = Math.cos(angle) * 620;
      ai.vy = Math.sin(angle) * 620;
      soundEngine.playDash();
    }

    this.updateFighterPhysicsOnly(ai, dt);
  }

  private tickStatusEffects(f: SimFighter, dt: number) {
    if (f.burnTimer > 0) {
      f.burnTimer -= dt;
      f.hp = Math.max(0, f.hp - 7 * dt);
    }
    if (f.frostTimer > 0) {
      f.frostTimer -= dt;
    }
  }

  private updateFighterPhysicsOnly(f: SimFighter, dt: number) {
    f.attackCd = Math.max(0, f.attackCd - dt);
    f.specialCd = Math.max(0, f.specialCd - dt);
    f.dashCd = Math.max(0, f.dashCd - dt);
    f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    f.hitFlash = Math.max(0, f.hitFlash - dt);
    f.dashTimer = Math.max(0, f.dashTimer - dt);

    if (f.swingProgress > 0) {
      f.swingProgress += dt * 4.8 * f.weapon.speed;
      if (f.swingProgress >= 1) f.swingProgress = 0;
    }

    // Smoothly relax squash-and-stretch (delta-time normalized)
    const squashLerp = 1 - Math.exp(-14 * dt);
    f.squashX += (1 - f.squashX) * squashLerp;
    f.squashY += (1 - f.squashY) * squashLerp;

    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (typeof f.remoteTargetX === 'number' && typeof f.remoteTargetY === 'number') {
      const netLerp = 1 - Math.exp(-18 * dt);
      f.x += (f.remoteTargetX - f.x) * netLerp;
      f.y += (f.remoteTargetY - f.y) * netLerp;
    }

    // Keep inside elliptical colosseum ring
    const nx = (f.x - ARENA_CENTER_X) / (ARENA_RADIUS_X - f.radius);
    const ny = (f.y - ARENA_CENTER_Y) / (ARENA_RADIUS_Y - f.radius);
    const ellDist = Math.hypot(nx, ny);
    if (ellDist > 1) {
      f.x = ARENA_CENTER_X + (nx / ellDist) * (ARENA_RADIUS_X - f.radius);
      f.y = ARENA_CENTER_Y + (ny / ellDist) * (ARENA_RADIUS_Y - f.radius);
      f.vx *= -0.3;
      f.vy *= -0.3;
    }
  }

  private performAttack(attacker: SimFighter, isSpecial: boolean) {
    const w = attacker.weapon;
    attacker.swingProgress = 0.01;
    attacker.swingDir *= -1;
    attacker.attackCd = isSpecial ? 0.45 : Math.max(0.24, 0.52 / w.speed);
    if (isSpecial) {
      attacker.specialCd = attacker.specialMaxCd;
      attacker.vx += Math.cos(attacker.facing) * 280;
      attacker.vy += Math.sin(attacker.facing) * 280;
    }

    attacker.squashX = 1.24;
    attacker.squashY = 0.82;
    soundEngine.playSwing(isSpecial || w.category === 'Heavy');

    // Ranged weapons fire projectiles
    if (w.category === 'Ranged' && !isSpecial) {
      const projSpeed = 560;
      this.projectiles.push({
        x: attacker.x + Math.cos(attacker.facing) * (attacker.radius + 10),
        y: attacker.y + Math.sin(attacker.facing) * (attacker.radius + 10),
        vx: Math.cos(attacker.facing) * projSpeed,
        vy: Math.sin(attacker.facing) * projSpeed,
        radius: 9,
        color: w.color,
        accent: w.accentColor,
        angle: attacker.facing,
        ownerId: attacker.id,
        team: attacker.team,
        damage: Math.round(w.damage * attacker.damageScale),
        knockback: w.knockback,
        special: w.special,
        life: 1.1,
        pierce: w.special === 'pierce',
      });
      return;
    }

    // Special radial wave or melee arc
    const reach = isSpecial ? w.range + 45 : w.range + attacker.radius * 0.55;
    const coneHalf = isSpecial ? Math.PI : 1.05;

    for (const target of this.fighters) {
      if (target.id === attacker.id || target.hp <= 0) continue;
      if (target.team === attacker.team) continue;

      const dx = target.x - attacker.x;
      const dy = target.y - attacker.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + target.radius) continue;

      const angleToTarget = Math.atan2(dy, dx);
      let angleDiff = Math.abs(angleToTarget - attacker.facing);
      if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

      if (angleDiff <= coneHalf || dist < attacker.radius + target.radius + 10) {
        this.applyHit(attacker, target, isSpecial ? 1.55 : 1.0, angleToTarget);
      }
    }
  }

  private applyHit(
    attacker: SimFighter,
    target: SimFighter,
    mult: number,
    hitAngle: number
  ) {
    if (target.invulnTimer > 0) return;

    // Parry / block check
    if (target.shieldActive) {
      soundEngine.playParry();
      const blockedDmg = Math.max(2, Math.round(attacker.weapon.damage * 0.25));
      target.hp = Math.max(0, target.hp - blockedDmg);
      target.vx += Math.cos(hitAngle) * 110;
      target.vy += Math.sin(hitAngle) * 110;
      this.spawnFloatingText(target.x, target.y - 34, `BLOCKED -${blockedDmg}`, '#38BDF8', 0.95);
      this.spawnHitParticles(target.x, target.y, '#38BDF8', 8);
      return;
    }

    const critRoll = Math.random() < attacker.critChance + (attacker.weapon.special === 'crit' ? 0.16 : 0);
    const rawDmg = attacker.weapon.damage * attacker.damageScale * mult * (critRoll ? 1.65 : 1);
    const finalDmg = Math.max(3, Math.round(rawDmg * (1 - target.armorPct)));

    target.hp = Math.max(0, target.hp - finalDmg);
    target.hitFlash = 0.09;
    target.squashX = 0.78;
    target.squashY = 1.24;

    const kb = attacker.weapon.knockback * (mult > 1.2 ? 1.4 : 1);
    const kbX = Math.cos(hitAngle) * kb;
    const kbY = Math.sin(hitAngle) * kb;
    if (!target.isDummy) {
      target.vx += kbX;
      target.vy += kbY;
    }

    // Weapon special effects
    if (attacker.weapon.special === 'burn') target.burnTimer = 2.5;
    if (attacker.weapon.special === 'frost') target.frostTimer = 2.2;
    if (attacker.weapon.special === 'lifesteal') {
      const heal = Math.max(2, Math.round(finalDmg * 0.18));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    }

    attacker.totalDamageDealt += finalDmg;
    attacker.hitsLanded += 1;

    if (attacker.id === this.fighters[0].id) {
      this.comboCount += 1;
      this.comboResetTimer = 2.4;
      this.dpsWindowDamage += finalDmg;
    }

    // Hitstop + camera shake + audio + particles
    if (critRoll || mult > 1.2) {
      this.hitstopTimer = 0.048;
      this.shakeIntensity = Math.max(this.shakeIntensity, 10);
    } else {
      this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
    }

    soundEngine.playHit(critRoll);
    this.spawnFloatingText(
      target.x,
      target.y - 36,
      critRoll ? `CRIT -${finalDmg}!` : `-${finalDmg}`,
      critRoll ? '#FBBF24' : '#FAF3E0',
      critRoll ? 1.3 : 1.0
    );
    this.spawnHitParticles(target.x, target.y, critRoll ? '#FBBF24' : attacker.weapon.accentColor, critRoll ? 14 : 8);

    // Send hit over WebSocket in Online/Private match
    if (this.isOnlineMatch() && attacker.id === this.fighters[0].id && this.onRemoteHitSend) {
      this.onRemoteHitSend({
        targetId: target.id,
        damage: finalDmg,
        crit: critRoll,
        kbX,
        kbY,
      });
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life <= 0 || p.x < 30 || p.x > ARENA_W - 30 || p.y < 30 || p.y > ARENA_H - 30) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const owner = this.fighters.find((f) => f.id === p.ownerId);
      let removed = false;
      for (const target of this.fighters) {
        if (target.hp <= 0 || target.team === p.team) continue;
        const d = Math.hypot(target.x - p.x, target.y - p.y);
        if (d <= target.radius + p.radius) {
          if (owner) {
            this.applyHit(owner, target, 1.0, p.angle);
          }
          if (!p.pierce) {
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;
    }
  }

  private updatePickups(dt: number) {
    if (this.config.mode !== 'story' && this.config.mode !== 'skirmish' && this.config.mode !== 'practice') {
      return;
    }
    this.pickupSpawnTimer -= dt;
    if (this.pickupSpawnTimer <= 0 && this.pickups.length < 2) {
      this.pickupSpawnTimer = 11;
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 140;
      this.pickups.push({
        x: ARENA_CENTER_X + Math.cos(angle) * dist,
        y: ARENA_CENTER_Y + Math.sin(angle) * dist * 0.65,
        kind: Math.random() < 0.6 ? 'butter' : 'chili',
        bobPhase: 0,
      });
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.bobPhase += dt * 4;
      for (const f of this.fighters) {
        if (f.hp <= 0 || f.isDummy) continue;
        if (Math.hypot(f.x - pk.x, f.y - pk.y) <= f.radius + 18) {
          if (pk.kind === 'butter') {
            f.hp = Math.min(f.maxHp, f.hp + 28);
            this.spawnFloatingText(f.x, f.y - 30, '+28 HP', '#10B981', 1);
          } else {
            f.specialCd = 0;
            f.stamina = f.maxStamina;
            this.spawnFloatingText(f.x, f.y - 30, 'SPICY RESET!', '#F59E0B', 1);
          }
          soundEngine.playCoin();
          this.pickups.splice(i, 1);
          break;
        }
      }
    }
  }

  private spawnHitParticles(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 4,
        color,
        alpha: 1,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.55,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0.75,
      maxLife: 0.75,
    });
  }

  private updateParticles(dt: number) {
    const damp = Math.exp(-5 * dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= damp;
      p.vy *= damp;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.y -= 38 * dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private checkMatchEnd() {
    if (this.config.practiceDummy) return; // Dummy mode only ends via Exit/Pause

    const player = this.fighters[0];
    const aliveEnemies = this.fighters.filter((f) => f.team === 'enemy' && f.hp > 0);

    let won: boolean | null = null;
    if (aliveEnemies.length === 0) {
      won = true;
    } else if (player.hp <= 0) {
      won = false;
    } else if (this.timeRemaining <= 0) {
      const topEnemyHp = Math.max(...aliveEnemies.map((e) => e.hp / e.maxHp));
      won = player.hp / player.maxHp >= topEnemyHp;
    }

    if (won === null) return;
    this.finished = true;

    if (won) soundEngine.playVictory();
    else soundEngine.playDefeat();

    let potatoCoinsEarned = won ? 25 : 10;
    let bossCoinsEarned = 0;
    let mmrDelta = 0;
    let chapterCleared: number | undefined;
    let tournamentRoundCleared: number | undefined;

    if (this.config.mode === 'story' && won) {
      const chap = STORY_CHAPTERS.find((c) => c.id === this.config.chapterId);
      if (chap) {
        potatoCoinsEarned = chap.rewardPotatoCoins;
        bossCoinsEarned = chap.rewardBossCoins;
        chapterCleared = chap.chapterNumber;
      }
    } else if (this.config.mode === 'ranked') {
      mmrDelta = won ? 28 : -16;
      potatoCoinsEarned = won ? 45 : 15;
    } else if (this.config.mode === 'online' || this.config.mode === 'private') {
      potatoCoinsEarned = won ? 40 : 18;
    } else if (this.config.mode === 'tournament' && won) {
      tournamentRoundCleared = this.config.tournamentRound || 1;
      potatoCoinsEarned = 55 * tournamentRoundCleared;
      bossCoinsEarned = tournamentRoundCleared === 3 ? 8 : 2;
    } else if (this.config.mode === 'skirmish') {
      potatoCoinsEarned = won ? 35 : 12;
    }

    this.onMatchComplete({
      won,
      mode: this.config.mode,
      potatoCoinsEarned,
      bossCoinsEarned,
      mmrDelta,
      damageDealt: Math.round(player.totalDamageDealt),
      hitsLanded: player.hitsLanded,
      durationSec: Math.round(this.elapsedSec),
      summaryText: won
        ? 'Victory in the Colosseum! Your potato stands supreme.'
        : 'Peeled in battle! Upgrade your gear and strike back.',
      chapterCleared,
      tournamentRoundCleared,
    });
  }

  private render(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.clearRect(0, 0, ARENA_W, ARENA_H);

    // Camera shake
    if (this.shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    // Arena floor backdrop
    if (this.floorLoaded && this.floorImage) {
      ctx.drawImage(this.floorImage, 0, 0, ARENA_W, ARENA_H);
      ctx.fillStyle = 'rgba(20, 17, 15, 0.28)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    } else {
      ctx.fillStyle = '#241B15';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Arena combat ring boundary
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(ARENA_CENTER_X, ARENA_CENTER_Y, ARENA_RADIUS_X, ARENA_RADIUS_Y, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(250, 243, 224, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ARENA_CENTER_X, ARENA_CENTER_Y, ARENA_RADIUS_X * 0.45, ARENA_RADIUS_Y * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Pickups
    for (const pk of this.pickups) {
      const yOff = Math.sin(pk.bobPhase) * 4;
      ctx.save();
      ctx.translate(pk.x, pk.y + yOff);
      ctx.fillStyle = pk.kind === 'butter' ? '#FBBF24' : '#EF4444';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-12, -10, 24, 20, 5);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#14110F';
      ctx.fillText(pk.kind === 'butter' ? '+HP' : 'CD', 0, 4);
      ctx.restore();
    }

    // Fighters sorted by Y for crisp 2.5D overlap
    const sorted = [...this.fighters].filter((f) => f.hp > 0).sort((a, b) => a.y - b.y);
    for (const f of sorted) {
      drawPotatoFighter(ctx, f, this.elapsedSec, true);
    }

    // Projectiles
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = pt.alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating damage numbers
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / ft.maxLife);
      ctx.font = `800 ${Math.round(16 * ft.scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
