// Mathematical animation primitives: underdamped springs, polar hand arc,
// Gaussian neighbor repulsion, trauma camera shake, and squash-and-stretch.

export const BOUNCY_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 22,
  mass: 0.85,
};

export const SNAPPY_SPRING = {
  type: 'spring' as const,
  stiffness: 560,
  damping: 28,
  mass: 0.7,
};

export const HEAVY_SLAM_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 19,
  mass: 1.25,
};

export interface HandCardTransform {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  zIndex: number;
}

/**
 * Computes polar arc + Gaussian neighbor repulsion for fanned hand cards.
 * - Polar arc: y(theta) = R * (1 - cos(theta))
 * - Gaussian repulsion: dx_i = sign(i - h) * A * exp(-(i - h)^2 / (2 * sigma^2))
 */
export function computeHandCardTransform(
  index: number,
  total: number,
  hoveredIndex: number | null,
  selectedIndex: number | null,
  compact: boolean = false
): HandCardTransform {
  if (total <= 0) {
    return { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 1 };
  }

  const center = (total - 1) / 2;
  const delta = index - center;

  // Dynamic spacing compresses smoothly as hand grows beyond 7 cards
  const baseSpacing = compact ? 64 : total > 8 ? Math.max(58, 760 / total) : 88;
  const maxFanAngle = compact ? 16 : 19;
  const angleStep = total > 1 ? Math.min(3.6, maxFanAngle / total) : 0;
  const thetaDeg = delta * angleStep;
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const arcRadius = compact ? 420 : 720;

  let x = delta * baseSpacing;
  let y = arcRadius * (1 - Math.cos(thetaRad));
  let rotate = thetaDeg;
  let scale = 1;
  let zIndex = 10 + index;

  // Gaussian neighbor repulsion around hovered card
  if (hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < total) {
    if (index === hoveredIndex) {
      y -= compact ? 22 : 34;
      rotate = 0;
      scale = compact ? 1.08 : 1.12;
      zIndex = 60;
    } else {
      const dist = index - hoveredIndex;
      const sigma = 1.45;
      const amplitude = compact ? 24 : 36;
      const push =
        Math.sign(dist) * amplitude * Math.exp(-(dist * dist) / (2 * sigma * sigma));
      x += push;
    }
  }

  if (selectedIndex !== null && index === selectedIndex) {
    y -= compact ? 28 : 42;
    rotate = 0;
    scale = compact ? 1.1 : 1.14;
    zIndex = 70;
  }

  return { x, y, rotate, scale, zIndex };
}

/**
 * Decayed quadratic trauma shake: offset = trauma^2 * maxAmplitude * sin(omega * t)
 */
export function computeTraumaShake(
  trauma: number,
  timeSec: number,
  maxPx: number = 14
): { x: number; y: number; rot: number } {
  const t2 = Math.max(0, Math.min(1, trauma)) ** 2;
  if (t2 < 0.001) return { x: 0, y: 0, rot: 0 };
  return {
    x: t2 * maxPx * Math.sin(timeSec * 58.3),
    y: t2 * maxPx * 0.75 * Math.cos(timeSec * 49.7),
    rot: t2 * 1.4 * Math.sin(timeSec * 41.1),
  };
}

/**
 * Computes area-preserving squash-and-stretch scale from velocity.
 */
export function computeVelocitySquash(
  vx: number,
  vy: number
): { sx: number; sy: number } {
  const speed = Math.hypot(vx, vy);
  const stretch = Math.min(0.22, speed * 0.0004);
  const sy = 1 + stretch;
  const sx = 1 / sy;
  return { sx, sy };
}

/**
 * Smooth cubic Bezier point evaluator for curved card trajectories.
 */
export function evalCubicBezier(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
}
