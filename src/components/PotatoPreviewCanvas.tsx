import { useEffect, useRef } from 'react';
import type { PotatoSkin, PotatoWeapon } from '../types/game';
import { drawPotatoFighter } from '../engine/renderer';

interface Props {
  skin: PotatoSkin;
  weapon: PotatoWeapon;
  size?: number;
  animateSwing?: boolean;
}

export function PotatoPreviewCanvas({ skin, weapon, size = 140, animateSwing = true }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, size, size);

      const swingCycle = animateSwing ? (t * 0.85) % 2.4 : 0;
      const swingProgress = swingCycle < 0.45 ? swingCycle / 0.45 : 0;

      drawPotatoFighter(
        ctx,
        {
          id: 'preview',
          name: skin.name,
          team: 'player',
          x: size * 0.46,
          y: size * 0.56,
          vx: 0,
          vy: 0,
          radius: size * 0.21,
          facing: Math.sin(t * 1.4) * 0.25,
          hp: 100,
          maxHp: 100,
          skin,
          weapon,
          swingProgress,
          swingDir: 1,
          hitFlash: 0,
          dashTimer: 0,
          shieldActive: false,
          telegraphTimer: 0,
          squashX: 1 + Math.sin(t * 3.2) * 0.03,
          squashY: 1 - Math.sin(t * 3.2) * 0.03,
        },
        t,
        false
      );

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [skin, weapon, size, animateSwing]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="block mx-auto"
      aria-label={`${skin.name} holding ${weapon.name}`}
    />
  );
}
