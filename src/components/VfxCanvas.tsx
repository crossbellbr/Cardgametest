import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface VfxHandle {
  burst: (x: number, y: number, color: string, count?: number, speed?: number) => void;
  shockwave: (x: number, y: number, color: string, maxRadius?: number) => void;
}

const PARTICLE_POOL_SIZE = 180;
const SHOCKWAVE_POOL_SIZE = 16;

export const VfxCanvas = forwardRef<VfxHandle>(function VfxCanvas(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);
  const cursorRef = useRef(0);
  const waveCursorRef = useRef(0);
  const activeCountRef = useRef(0);

  // Initialize zero-GC pools once
  if (particlesRef.current.length === 0) {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      particlesRef.current.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        alpha: 1,
        life: 0,
        maxLife: 0.6,
        color: '#f59e0b',
        gravity: 220,
      });
    }
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
      wavesRef.current.push({
        active: false,
        x: 0,
        y: 0,
        radius: 6,
        maxRadius: 90,
        alpha: 1,
        color: '#f59e0b',
      });
    }
  }

  useImperativeHandle(ref, () => ({
    burst(x: number, y: number, color: string, count = 18, speed = 260) {
      const pool = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const idx = cursorRef.current;
        cursorRef.current = (cursorRef.current + 1) % PARTICLE_POOL_SIZE;
        const p = pool[idx];
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = speed * (0.45 + Math.random() * 0.75);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd - 45;
        p.size = 2.2 + Math.random() * 3.5;
        p.alpha = 1;
        p.life = 0;
        p.maxLife = 0.38 + Math.random() * 0.34;
        p.color = color;
        p.gravity = 320;
        activeCountRef.current += 1;
      }
    },
    shockwave(x: number, y: number, color: string, maxRadius = 110) {
      const pool = wavesRef.current;
      const idx = waveCursorRef.current;
      waveCursorRef.current = (waveCursorRef.current + 1) % SHOCKWAVE_POOL_SIZE;
      const w = pool[idx];
      w.active = true;
      w.x = x;
      w.y = y;
      w.radius = 10;
      w.maxRadius = maxRadius;
      w.alpha = 0.85;
      w.color = color;
      activeCountRef.current += 1;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      let anyActive = false;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const waves = wavesRef.current;
      for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
        const w = waves[i];
        if (!w.active) continue;
        anyActive = true;
        w.radius += (w.maxRadius - w.radius) * Math.min(1, dt * 11);
        w.alpha -= dt * 2.2;
        if (w.alpha <= 0.02) {
          w.active = false;
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = Math.max(0, w.alpha);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      const pool = particlesRef.current;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;
        anyActive = true;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * dt;
        p.vx *= 1 - dt * 2.4;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const progress = p.life / p.maxLife;
        p.alpha = 1 - progress * progress;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.45), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!anyActive) {
        activeCountRef.current = 0;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
});
