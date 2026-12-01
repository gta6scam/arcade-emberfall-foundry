// Static data for Emberfall Foundry: ember colours, furnace realms,
// the twelve draftable relics, difficulty tiers, boss definitions and
// grade bands. No logic lives here, only tables the game reads.

// The five molten ember kinds. Catching the same kind in a row builds
// a chain; a chain of five forges an alloy worth a large bonus.
export const EMBER_KINDS = [
  { id: 'copper', name: 'COPPER', color: '#ff7a1a', glow: '#ffb347', points: 100 },
  { id: 'brass', name: 'BRASS', color: '#ffd23f', glow: '#fff3a0', points: 120 },
  { id: 'glass', name: 'GLASS', color: '#39d5ff', glow: '#a5ecff', points: 150 },
  { id: 'star', name: 'STARMETAL', color: '#b78cff', glow: '#e3ccff', points: 200 },
  { id: 'sun', name: 'SUNFORGE', color: '#fff1c9', glow: '#ffffff', points: 300 },
];

export function emberKindById(id) {
  return EMBER_KINDS.find((k) => k.id === id) || EMBER_KINDS[0];
}

// Five furnace realms. Waves 1-2 Coal, 3-4 Brass, 5-6 Glass,
// 7-8 Starmetal, 9+ Sunforge. Each realm tints the background and
// decides which ember kinds rain down.
export const REALMS = [
  { id: 'coal', name: 'COAL', waves: [1, 2], kinds: ['copper', 'brass'], bgTop: '#120802', bgMid: '#1e0d04', bgBot: '#070302', floor: '#3a1c0c' },
  { id: 'brass', name: 'BRASS', waves: [3, 4], kinds: ['copper', 'brass', 'glass'], bgTop: '#180c02', bgMid: '#2a1603', bgBot: '#090402', floor: '#4d2a08' },
  { id: 'glass', name: 'GLASS', waves: [5, 6], kinds: ['brass', 'glass', 'star'], bgTop: '#040d14', bgMid: '#071826', bgBot: '#020507', floor: '#0e2f45' },
  { id: 'star', name: 'STARMETAL', waves: [7, 8], kinds: ['glass', 'star', 'sun'], bgTop: '#0e0619', bgMid: '#190c30', bgBot: '#05020a', floor: '#2c1a55' },
  { id: 'sun', name: 'SUNFORGE', waves: [9, 99], kinds: ['copper', 'brass', 'glass', 'star', 'sun'], bgTop: '#1e0e02', bgMid: '#331806', bgBot: '#0c0501', floor: '#5c2f07' },
];

export function realmForWave(wave) {
  for (const r of REALMS) {
    if (wave >= r.waves[0] && wave <= r.waves[1]) return r;
  }
  return REALMS[REALMS.length - 1];
}

// Twelve relics offered three at a time between waves.
export const RELICS = [
  { id: 'magnet', name: 'WIDE MAGNET', desc: 'Crucible catches 40% wider.', tag: 'CATCH' },
  { id: 'coolant', name: 'COOLANT COILS', desc: 'Every catch heats 40% less.', tag: 'HEAT' },
  { id: 'double-alloy', name: 'DOUBLE ALLOY', desc: 'Alloy forge bonus doubled.', tag: 'SCORE' },
  { id: 'crack-shield', name: 'CRACK SHIELD', desc: 'Survive one crack each wave.', tag: 'GUARD' },
  { id: 'ember-net', name: 'EMBER NET', desc: 'Missed embers fall slower.', tag: 'CATCH' },
  { id: 'golden-tongs', name: 'GOLDEN TONGS', desc: 'All points +25%.', tag: 'SCORE' },
  { id: 'slag-filter', name: 'SLAG FILTER', desc: 'Slag only every 2nd miss.', tag: 'GUARD' },
  { id: 'vent-master', name: 'VENT MASTER', desc: 'Perfect vent window opens at 80 heat.', tag: 'HEAT' },
  { id: 'chain-keeper', name: 'CHAIN KEEPER', desc: 'Venting keeps your full chain.', tag: 'CHAIN' },
  { id: 'molten-heart', name: 'MOLTEN HEART', desc: 'Heat cools twice as fast.', tag: 'HEAT' },
  { id: 'golem-bane', name: 'GOLEM BANE', desc: 'Core embers hit the boss twice.', tag: 'BOSS' },
  { id: 'phoenix', name: 'PHOENIX CRUCIBLE', desc: '+1 life, up to 5.', tag: 'LIVES' },
];

export function relicById(id) {
  return RELICS.find((r) => r.id === id);
}

// Three difficulty tiers plus endless (endless continues past wave 10
// with ever-rising speed instead of ending the run in victory).
export const DIFFICULTIES = [
  { id: 'apprentice', name: 'APPRENTICE', fall: 0.8, heat: 4, spawn: 1.15, desc: 'Slow rain, cool crucible.' },
  { id: 'journeyman', name: 'JOURNEYMAN', fall: 1.0, heat: 6, spawn: 1.0, desc: 'The intended forge.' },
  { id: 'master', name: 'MASTER', fall: 1.3, heat: 8, spawn: 0.8, desc: 'Fast rain, hot crucible.' },
];

// The Slag Golem: one boss every third wave, three phases.
// A phase ends when its core embers are all caught.
export const BOSS = {
  name: 'SLAG GOLEM',
  phases: 3,
  coreHitsPerPhase: 3,
  throwInterval: [2.4, 1.9, 1.5],
  pattern: ['fan', 'spiral', 'rain'],
};

// Grade bands for the game-over screen, by final score.
export const GRADES = [
  { min: 150000, grade: 'S', label: 'MASTER SMITH' },
  { min: 90000, grade: 'A', label: 'FORGE ADEPT' },
  { min: 45000, grade: 'B', label: 'JOURNEY SMITH' },
  { min: 15000, grade: 'C', label: 'APPRENTICE' },
  { min: 0, grade: 'D', label: 'COLD CRUCIBLE' },
];

export function gradeForScore(score) {
  for (const g of GRADES) {
    if (score >= g.min) return g;
  }
  return GRADES[GRADES.length - 1];
}

// Fixed seed: the same seed replays the same run for the same inputs.
export const FIXED_SEED = 20261201;
