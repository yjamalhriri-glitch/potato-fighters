import type { PotatoSkin, PotatoWeapon } from '../types/game';

export interface RenderFighter {
  id: string;
  name: string;
  team: 'player' | 'enemy' | 'ally';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  facing: number; // angle in radians
  hp: number;
  maxHp: number;
  skin: PotatoSkin;
  weapon: PotatoWeapon;
  swingProgress: number; // 0 = idle, 0..1 = swinging
  swingDir: number; // 1 or -1
  hitFlash: number; // >0 flashes white
  dashTimer: number;
  shieldActive: boolean;
  telegraphTimer: number; // >0 draws red windup ring
  squashX: number;
  squashY: number;
  isBoss?: boolean;
  isDummy?: boolean;
}

export interface RenderProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  accent: string;
  angle: number;
}

export interface RenderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface RenderFloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface RenderPickup {
  x: number;
  y: number;
  kind: 'butter' | 'chili';
  bobPhase: number;
}

export function drawWeaponShape(
  ctx: CanvasRenderingContext2D,
  weapon: PotatoWeapon,
  scale = 1
) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#14110F';

  // Handle
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(-4, -3, 16, 6, 2);
  ctx.fill();
  ctx.stroke();

  const len = Math.min(54, Math.max(30, weapon.range * 0.45));
  ctx.fillStyle = weapon.color;

  switch (weapon.shape) {
    case 'katana':
    case 'sword': {
      // Crossguard
      ctx.fillStyle = weapon.accentColor;
      ctx.fillRect(10, -8, 4, 16);
      ctx.strokeRect(10, -8, 4, 16);
      // Blade
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(14 + len, weapon.shape === 'katana' ? -2 : 0);
      ctx.lineTo(14 + len - 4, 4);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'cleaver':
    case 'spatula': {
      ctx.beginPath();
      ctx.roundRect(14, -10, len * 0.72, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = weapon.accentColor;
      if (weapon.shape === 'spatula') {
        ctx.fillRect(20, -5, len * 0.45, 2.5);
        ctx.fillRect(20, 2, len * 0.45, 2.5);
      } else {
        ctx.beginPath();
        ctx.arc(14 + len * 0.56, -5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'pan': {
      ctx.fillStyle = weapon.accentColor;
      ctx.fillRect(10, -3, 18, 6);
      ctx.strokeRect(10, -3, 18, 6);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.arc(36, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = weapon.accentColor;
      ctx.beginPath();
      ctx.arc(36, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hammer':
    case 'club': {
      ctx.fillStyle = '#6B4226';
      ctx.fillRect(10, -3, len * 0.75, 6);
      ctx.strokeRect(10, -3, len * 0.75, 6);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.roundRect(10 + len * 0.62, -14, 16, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = weapon.accentColor;
      ctx.fillRect(10 + len * 0.62, -14, 4, 28);
      break;
    }
    case 'axe': {
      ctx.fillStyle = '#6B4226';
      ctx.fillRect(10, -3, len * 0.85, 6);
      ctx.strokeRect(10, -3, len * 0.85, 6);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.moveTo(10 + len * 0.55, -3);
      ctx.quadraticCurveTo(10 + len * 0.95, -20, 10 + len * 0.95, 0);
      ctx.quadraticCurveTo(10 + len * 0.95, 20, 10 + len * 0.55, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'spear':
    case 'fork':
    case 'lance': {
      ctx.fillStyle = '#784D2A';
      ctx.fillRect(8, -2.5, len * 0.9, 5);
      ctx.strokeRect(8, -2.5, len * 0.9, 5);
      ctx.fillStyle = weapon.color;
      if (weapon.shape === 'fork') {
        ctx.fillRect(8 + len * 0.85, -8, 12, 2.5);
        ctx.fillRect(8 + len * 0.85, -1, 14, 2.5);
        ctx.fillRect(8 + len * 0.85, 6, 12, 2.5);
      } else {
        ctx.beginPath();
        ctx.moveTo(8 + len * 0.82, -7);
        ctx.lineTo(8 + len * 1.15, 0);
        ctx.lineTo(8 + len * 0.82, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'scythe': {
      ctx.fillStyle = '#52341E';
      ctx.fillRect(8, -2.5, len * 0.9, 5);
      ctx.strokeRect(8, -2.5, len * 0.9, 5);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.moveTo(8 + len * 0.85, -3);
      ctx.quadraticCurveTo(8 + len * 1.15, -24, 8 + len * 0.45, -22);
      ctx.quadraticCurveTo(8 + len * 0.85, -12, 8 + len * 0.85, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bow': {
      ctx.strokeStyle = weapon.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(14, 0, 18, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(17, -17);
      ctx.lineTo(17, 17);
      ctx.stroke();
      break;
    }
    case 'wand':
    default: {
      ctx.fillStyle = '#784D2A';
      ctx.fillRect(8, -2.5, len * 0.65, 5);
      ctx.strokeRect(8, -2.5, len * 0.65, 5);
      ctx.fillStyle = weapon.accentColor;
      ctx.beginPath();
      ctx.arc(12 + len * 0.7, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.arc(12 + len * 0.7, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

export function drawPotatoFighter(
  ctx: CanvasRenderingContext2D,
  fighter: RenderFighter,
  timeSec: number,
  showNameplate = true
) {
  const { skin, weapon, radius } = fighter;
  const r = radius;

  ctx.save();
  ctx.translate(fighter.x, fighter.y);

  // Telegraph ring for boss/heavy windup
  if (fighter.telegraphTimer > 0) {
    const pulse = 0.6 + Math.sin(timeSec * 22) * 0.4;
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 16 + (1 - fighter.telegraphTimer) * 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.85, r * 0.92, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rarity / Boss aura
  if (skin.auraColor || fighter.isBoss) {
    const aura = fighter.isBoss ? '#EF4444' : skin.auraColor!;
    ctx.save();
    ctx.strokeStyle = aura;
    ctx.globalAlpha = 0.32 + Math.sin(timeSec * 5) * 0.14;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Parry shield ring
  if (fighter.shieldActive) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Apply squash-and-stretch
  ctx.save();
  ctx.scale(fighter.squashX, fighter.squashY);

  // Weapon swing arc & weapon draw
  const swingArc =
    fighter.swingProgress > 0
      ? (fighter.swingProgress - 0.5) * 2.1 * fighter.swingDir
      : 0.45 * fighter.swingDir;

  if (fighter.swingProgress > 0 && fighter.swingProgress < 0.75) {
    ctx.save();
    ctx.rotate(fighter.facing);
    ctx.strokeStyle = weapon.accentColor;
    ctx.globalAlpha = 0.45 * (1 - fighter.swingProgress);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(weapon.range, 95), -0.95, 0.95);
    ctx.stroke();
    ctx.restore();
  }

  // Potato body (bumpy organic spud silhouette)
  ctx.save();
  ctx.fillStyle = fighter.hitFlash > 0 ? '#FFFFFF' : skin.baseColor;
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.88, r * 1.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (fighter.hitFlash <= 0) {
    // Bottom shading crescent
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.86, r * 1.04, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = skin.shadeColor;
    ctx.beginPath();
    ctx.ellipse(r * 0.18, r * 0.45, r * 0.95, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Potato skin freckles/spots
    ctx.fillStyle = skin.spotColor;
    const spots = [
      [-0.42, -0.35, 0.1],
      [0.38, 0.25, 0.12],
      [-0.3, 0.48, 0.08],
      [0.45, -0.25, 0.07],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outfit layer
    if (skin.outfit === 'belt' || skin.outfit === 'sash') {
      ctx.fillStyle = skin.outfitColor;
      ctx.fillRect(-r, r * 0.22, r * 2, r * 0.22);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(-r * 0.18, r * 0.2, r * 0.36, r * 0.26);
    } else if (skin.outfit === 'armor' || skin.outfit === 'apron' || skin.outfit === 'robe') {
      ctx.fillStyle = skin.outfitColor;
      ctx.fillRect(-r, r * 0.18, r * 2, r * 0.95);
    } else if (skin.outfit === 'scarf') {
      ctx.fillStyle = skin.outfitColor;
      ctx.fillRect(-r, r * 0.1, r * 2, r * 0.2);
    }
    ctx.restore();

    // Face orientation offset
    const lookX = Math.cos(fighter.facing) * (r * 0.16);
    const lookY = Math.sin(fighter.facing) * (r * 0.1);

    // Eyes
    ctx.save();
    ctx.translate(lookX, lookY - r * 0.15);
    if (skin.eyeStyle === 'visor') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-r * 0.5, -r * 0.15, r, r * 0.28, 6);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-r * 0.4, -r * 0.07, r * 0.8, r * 0.1);
    } else if (skin.eyeStyle === 'cyclops') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(lookX * 0.2, 0, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const eyeColor = skin.eyeStyle === 'glowing' ? '#FBBF24' : '#FFFFFF';
      [-r * 0.24, r * 0.24].forEach((ex, idx) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        if (skin.eyeStyle === 'wink' && idx === 1) {
          ctx.lineWidth = 2.5;
          ctx.moveTo(ex - r * 0.1, 0);
          ctx.lineTo(ex + r * 0.1, 0);
          ctx.stroke();
        } else {
          ctx.arc(ex, 0, r * 0.14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = skin.eyeStyle === 'glowing' ? '#DC2626' : '#14110F';
          ctx.beginPath();
          ctx.arc(ex + lookX * 0.15, 0, r * 0.07, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (skin.eyeStyle === 'fierce' || skin.eyeStyle === 'scarred') {
        ctx.strokeStyle = '#14110F';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, -r * 0.18);
        ctx.lineTo(-r * 0.12, -r * 0.1);
        ctx.moveTo(r * 0.38, -r * 0.18);
        ctx.lineTo(r * 0.12, -r * 0.1);
        ctx.stroke();
      }
    }

    // Mouth
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2.2;
    if (skin.mouthStyle === 'grit' || skin.mouthStyle === 'fangs') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-r * 0.2, r * 0.2, r * 0.4, r * 0.14);
      ctx.strokeRect(-r * 0.2, r * 0.2, r * 0.4, r * 0.14);
    } else if (skin.mouthStyle === 'mustache') {
      ctx.fillStyle = '#4A2C16';
      ctx.beginPath();
      ctx.ellipse(-r * 0.12, r * 0.2, r * 0.16, r * 0.08, -0.2, 0, Math.PI * 2);
      ctx.ellipse(r * 0.12, r * 0.2, r * 0.16, r * 0.08, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.16, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    ctx.restore();

    // Headgear
    ctx.save();
    ctx.fillStyle = skin.headgearColor;
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2.4;
    if (skin.headgear === 'headband') {
      ctx.fillRect(-r * 0.86, -r * 0.62, r * 1.72, r * 0.24);
      ctx.strokeRect(-r * 0.86, -r * 0.62, r * 1.72, r * 0.24);
    } else if (skin.headgear === 'crown') {
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.72);
      ctx.lineTo(-r * 0.55, -r * 1.25);
      ctx.lineTo(-r * 0.2, -r * 0.95);
      ctx.lineTo(0, -r * 1.32);
      ctx.lineTo(r * 0.2, -r * 0.95);
      ctx.lineTo(r * 0.55, -r * 1.25);
      ctx.lineTo(r * 0.55, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (skin.headgear === 'chef') {
      ctx.fillStyle = '#FAF3E0';
      ctx.beginPath();
      ctx.arc(0, -r * 1.15, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-r * 0.44, -r * 1.0, r * 0.88, r * 0.34);
      ctx.strokeRect(-r * 0.44, -r * 1.0, r * 0.88, r * 0.34);
    } else if (skin.headgear === 'helmet' || skin.headgear === 'samurai') {
      ctx.beginPath();
      ctx.arc(0, -r * 0.38, r * 0.9, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (skin.headgear === 'samurai') {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 1.15);
        ctx.lineTo(0, -r * 0.82);
        ctx.lineTo(r * 0.45, -r * 1.15);
        ctx.lineTo(0, -r * 0.98);
        ctx.closePath();
        ctx.fill();
      }
    } else if (skin.headgear === 'wizard') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.75);
      ctx.lineTo(0, -r * 1.65);
      ctx.lineTo(r * 0.85, -r * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (skin.headgear === 'viking' || skin.headgear === 'horns') {
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.65);
      ctx.quadraticCurveTo(-r * 1.1, -r * 1.1, -r * 0.8, -r * 1.4);
      ctx.quadraticCurveTo(-r * 0.6, -r * 1.0, -r * 0.35, -r * 0.85);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.6, -r * 0.65);
      ctx.quadraticCurveTo(r * 1.1, -r * 1.1, r * 0.8, -r * 1.4);
      ctx.quadraticCurveTo(r * 0.6, -r * 1.0, r * 0.35, -r * 0.85);
      ctx.fill();
      ctx.stroke();
    } else if (skin.headgear === 'halo') {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -r * 1.25, r * 0.55, r * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (skin.headgear === 'pirate' || skin.headgear === 'fedora' || skin.headgear === 'cap') {
      ctx.beginPath();
      ctx.roundRect(-r * 0.78, -r * 0.95, r * 1.56, r * 0.35, 6);
      ctx.fill();
      ctx.stroke();
    } else if (skin.headgear === 'ninja') {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.88, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = skin.headgearColor;
      ctx.fillRect(-r * 0.85, -r * 0.55, r * 1.7, r * 0.2);
    } else if (skin.headgear === 'astronaut') {
      ctx.strokeStyle = '#BAE6FD';
      ctx.fillStyle = 'rgba(186, 230, 253, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore(); // body

  // Held Weapon
  ctx.save();
  ctx.rotate(fighter.facing + swingArc);
  ctx.translate(r * 0.62, r * 0.22);
  drawWeaponShape(ctx, weapon, fighter.isBoss ? 1.25 : 1);
  ctx.restore();

  ctx.restore(); // squash

  // Nameplate & mini HP bar
  if (showNameplate) {
    const barW = fighter.isBoss ? 78 : 54;
    const barH = 6;
    const barY = -r - 22;
    ctx.fillStyle = 'rgba(20, 17, 15, 0.85)';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, barH + 2);
    const pct = Math.max(0, Math.min(1, fighter.hp / fighter.maxHp));
    ctx.fillStyle =
      fighter.team === 'player' ? '#10B981' : fighter.team === 'ally' ? '#38BDF8' : '#EF4444';
    ctx.fillRect(-barW / 2, barY, barW * pct, barH);

    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FAF3E0';
    ctx.fillText(fighter.name, 0, barY - 5);
  }

  ctx.restore();
}
