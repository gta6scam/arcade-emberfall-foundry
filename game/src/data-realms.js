// data-realms.js — EMBERFALL FOUNDRY: the 5 furnace realms + ember colours + alloy codex.
// One job: static data only. No logic, no drawing — game.js and render.js read this.

// The five realms. Three waves each: 1–3 Coal, 4–6 Brass, 7–9 Glass, 10–12 Starmetal,
// 13–15 Sunforge, then the cycle repeats hotter (endless). Each realm tints the furnace.
export const REALMS = [
  { name: 'COAL', tag: 'the black furnace', bg0: '#241708', bg1: '#33200d', glow: '#ff7a1a', accent: '#ffb347', floor: '#4a2c12' },
  { name: 'BRASS', tag: 'the golden bellows', bg0: '#261d08', bg1: '#38280c', glow: '#ffc233', accent: '#ffe08a', floor: '#54401a' },
  { name: 'GLASS', tag: 'the molten window', bg0: '#12222e', bg1: '#1c3648', glow: '#59d8ff', accent: '#a8ecff', floor: '#2c4a5a' },
  { name: 'STARMETAL', tag: 'the sky anvil', bg0: '#1d1830', bg1: '#2c2348', glow: '#c9a7ff', accent: '#e8d5ff', floor: '#463a68' },
  { name: 'SUNFORGE', tag: 'the heart of noon', bg0: '#2c1607', bg1: '#44200a', glow: '#ff4d00', accent: '#ffd23e', floor: '#5e3010' },
];

// Which realm a wave belongs to (endless cycles back through the list, hotter each lap).
export function realmForWave(wave) {
  const lap = Math.floor((wave - 1) / 15);
  const idx = Math.floor(((wave - 1) % 15) / 3);
  return { ...REALMS[idx], lap };
}

// The four ember colours. Catching the same colour twice in a row grows the chain;
// a different colour restarts it. Each colour has a score weight (rarer = richer).
export const EMBER_COLORS = [
  { id: 'copper', name: 'COPPER', color: '#ff6a00', core: '#ffd23e', weight: 10, odds: 0.34 },
  { id: 'brass', name: 'BRASS', color: '#ffc233', core: '#fff3c4', weight: 12, odds: 0.30 },
  { id: 'glass', name: 'GLASS', color: '#35c8ff', core: '#c9f2ff', weight: 16, odds: 0.22 },
  { id: 'star', name: 'STAR', color: '#ff4dd2', core: '#ffd6f2', weight: 24, odds: 0.14 },
];

// Slag is not a colour to chain — it is the hazard. Catch it and the crucible takes a hit.
export const SLAG = { id: 'slag', name: 'SLAG', color: '#6b6259', core: '#8f857a', weight: 0 };

// Alloy codex: what a chain forges. Tier by chain length; name by colour + tier.
// The codex panel lists every alloy forged this run, with a count — proof of depth.
export const ALLOY_TIERS = [
  { min: 3, suffix: 'BOND' },
  { min: 5, suffix: 'ALLOY' },
  { min: 7, suffix: 'STEEL' },
  { min: 10, suffix: 'MASTERWORK' },
];

export function alloyName(colorId, chain) {
  const color = EMBER_COLORS.find((c) => c.id === colorId);
  const base = color ? color.name : 'EMBER';
  let suffix = 'SPARK';
  for (const tier of ALLOY_TIERS) {
    if (chain >= tier.min) suffix = tier.suffix;
  }
  return `${base} ${suffix}`;
}

// Score for one catch: base weight x chain multiplier, plus a forge bonus on alloy tiers.
export function catchScore(colorId, chain) {
  const color = EMBER_COLORS.find((c) => c.id === colorId);
  const base = color ? color.weight : 10;
  const tierBonus = chain >= 10 ? 120 : chain >= 7 ? 60 : chain >= 5 ? 30 : chain >= 3 ? 10 : 0;
  return base * chain + tierBonus;
}
