// data-bosses.js — EMBERFALL FOUNDRY: the 3 phased bosses.
// One job: static boss data. Boss waves land every 3rd wave starting at wave 2:
// wave 2 = SLAG GOLEM, wave 5 = CINDER WARDEN, wave 8 = SUNFORGE TITAN,
// then the cycle repeats hotter (wave 11, 14, 17 …). Each boss fight has 3 phases:
// at each third of its HP the pattern speeds up, the weak point moves faster,
// and the throw pattern changes. The weak point glows one ember colour —
// catch THAT colour while it is open and the boss takes a hit.

// Boss wave numbers: every 3rd wave, offset so the 3rd boss crowns wave 8.
export function bossForWave(wave) {
  if ((wave - 2) % 3 !== 0) return null;
  const cycle = Math.floor((wave - 2) / 3) % 3;
  const tier = Math.floor((wave - 2) / 9) + 1;
  return { ...BOSSES[cycle], tier, wave };
}

export const BOSSES = [
  {
    id: 'slag-golem',
    name: 'SLAG GOLEM',
    title: 'the first furnace wakes',
    hp: 12,
    color: '#8f857a',
    face: '#ffb347',
    weakColors: ['copper', 'brass'],
    pattern: 'fan',
    taunt: 'STONE DOES NOT BURN. YOU WILL.',
  },
  {
    id: 'cinder-warden',
    name: 'CINDER WARDEN',
    title: 'keeper of the brass bellows',
    hp: 16,
    color: '#b08d2e',
    face: '#ffe08a',
    weakColors: ['brass', 'glass'],
    pattern: 'spiral',
    taunt: 'EVERY EMBER ANSWERS TO ME.',
  },
  {
    id: 'sunforge-titan',
    name: 'SUNFORGE TITAN',
    title: 'the heart of noon, unchained',
    hp: 20,
    color: '#ff4d00',
    face: '#ffd23e',
    weakColors: ['glass', 'star'],
    pattern: 'rain',
    taunt: 'I AM THE NOON THAT NEVER SETS.',
  },
];

// Phase from remaining HP: 1 (fresh) → 3 (cornered). Phase 3 is the cover moment.
export function phaseFor(boss, hp) {
  const frac = hp / boss.hp;
  if (frac > 0.66) return 1;
  if (frac > 0.33) return 2;
  return 3;
}

// Throw interval (seconds) per phase — faster as the boss gets desperate.
export function throwInterval(phase) {
  return [0.95, 0.72, 0.5][phase - 1];
}
