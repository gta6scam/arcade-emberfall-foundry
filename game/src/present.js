// Presentation variants for the duel ladder (§36).
// Four takes on the same game, all rendered by the same engine:
//   3D-A — deep perspective: embers scale and converge toward a
//          furnace horizon, floor grid in perspective, long glow.
//   3D-B — tilted forge: the whole playfield leans, embers cast
//          soft floor shadows, boss looms larger with depth haze.
//   2D-A — flat bold: crisp vector shapes, flat fills, hard
//          outlines, high-saturation palette on pure charcoal.
//   2D-B — flat neon: thin neon outlines, dark backdrop, glow
//          only on the ember cores, minimal floor detail.
//
// The duel picks one of these as the shipped default; the game
// reads its mode from the `present` URL param (or the default).

export const PRESENTATIONS = {
  '3da': {
    id: '3da', label: '3D-A DEEP PERSPECTIVE', depth: true, tilt: 0,
    emberScale: 1.15, glow: 1.0, floorGrid: true, shadows: false,
    haze: 0, outline: 2.5, bgBoost: 0,
  },
  '3db': {
    id: '3db', label: '3D-B TILTED FORGE', depth: true, tilt: 0.06,
    emberScale: 1.12, glow: 0.85, floorGrid: false, shadows: true,
    haze: 0.35, outline: 0, bgBoost: 0.15,
  },
  '2da': {
    id: '2da', label: '2D-A FLAT BOLD', depth: false, tilt: 0,
    emberScale: 1.08, glow: 0.35, floorGrid: false, shadows: false,
    haze: 0, outline: 4, bgBoost: 0,
  },
  '2db': {
    id: '2db', label: '2D-B FLAT NEON', depth: false, tilt: 0,
    emberScale: 1.0, glow: 0.9, floorGrid: false, shadows: false,
    haze: 0, outline: 1.5, bgBoost: -0.1,
  },
};

export const PRESENT_ORDER = ['3da', '3db', '2da', '2db'];

export function presentationById(id) {
  return PRESENTATIONS[id] || PRESENTATIONS['2da'];
}

// Perspective projection for a falling ember in 3D modes.
// Far embers (small z) drift toward the horizon centre and shrink;
// near embers fall true. In 2D modes the point is returned as-is.
export function projectEmber(present, x, y, z) {
  if (!present.depth) return { x, y, scale: present.emberScale };
  const horizonY = 150;
  const t = Math.max(0, Math.min(1, (y - horizonY) / (720 - horizonY)));
  const converge = 0.28 * (1 - t);
  const px = 640 + (x - 640) * (1 - converge * (1 - z));
  const py = horizonY + (y - horizonY) * (0.55 + 0.45 * z);
  const scale = (0.45 + 0.75 * z) * present.emberScale;
  return { x: px, y: py, scale };
}

// Floor shadow position for 3D-B: straight down, squashed.
export function floorShadow(present, x, y) {
  if (!present.shadows) return null;
  const t = Math.max(0, Math.min(1, y / 648));
  return { x, y: 648 + 6, rx: 26 * (0.4 + 0.6 * t), alpha: 0.22 * t };
}
