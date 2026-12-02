// data-relics.js — EMBERFALL FOUNDRY: the 14 draftable relics.
// One job: static relic data. Draft picks come from here; game.js applies the effects
// by relic id, so a relic is never a hidden rule — its text says exactly what it does.

export const RELICS = [
  { id: 'wide-magnet', name: 'WIDE MAGNET', icon: '◉', desc: 'Crucible +46% wider. Catch what you would have missed.', flavor: 'The foundry floor hums and pulls.' },
  { id: 'coolant-coil', name: 'COOLANT COIL', icon: '❄', desc: 'Heat gain −30%. Catch longer before the gauge screams.', flavor: 'Cold water, old pipes, steady hands.' },
  { id: 'double-alloy', name: 'DOUBLE ALLOY', icon: '✦', desc: 'Every forged alloy pays DOUBLE score.', flavor: 'Two ingots where one was poured.' },
  { id: 'crack-shield', name: 'CRACK SHIELD', icon: '⛨', desc: 'Ignore the first CRACK of every wave.', flavor: 'A hairline that never spreads.' },
  { id: 'quick-vent', name: 'QUICK VENT', icon: '≋', desc: 'VENT keeps your full chain. No sacrifice.', flavor: 'Steam out, embers stay.' },
  { id: 'chain-keeper', name: 'CHAIN KEEPER', icon: '⛓', desc: 'A missed ember no longer breaks your chain.', flavor: 'The link holds even when you drop one.' },
  { id: 'hot-hands', name: 'HOT HANDS', icon: '♨', desc: 'Heat cools 2× faster between catches.', flavor: 'Gloves woven from salamander silk.' },
  { id: 'ember-sight', name: 'EMBER SIGHT', icon: '◐', desc: 'Next ember colour shown above the crucible.', flavor: 'See the fall before it falls.' },
  { id: 'golden-touch', name: 'GOLDEN TOUCH', icon: '◆', desc: 'BRASS and STAR embers pay +50% score.', flavor: 'Midas left a fingerprint here.' },
  { id: 'bellows', name: 'FORGE BELLOWS', icon: '≫', desc: 'Embers fall 25% faster — but every catch pays +25%.', flavor: 'More fire, more fortune.' },
  { id: 'phase-lens', name: 'PHASE LENS', icon: '◎', desc: 'Boss weak point stays open 50% longer.', flavor: 'The flaw cannot hide from glass.' },
  { id: 'sun-ingot', name: 'SUN INGOT', icon: '☀', desc: 'Every wave starts with chain ×3 already burning.', flavor: 'Yesterday’s sun, banked for today.' },
  { id: 'slag-plating', name: 'SLAG PLATING', icon: '▣', desc: 'A slag hit costs heat instead of a life, once per wave.', flavor: 'Plate it, shrug it off, keep pouring.' },
  { id: 'heavy-crucible', name: 'HEAVY CRUCIBLE', icon: '▽', desc: 'Move slower, but catches pay +40% and heat +10% less.', flavor: 'Slow iron, deep pour.' },
];

// Relics are drafted in threes between waves; a relic can stack (level 2 = stronger).
export function relicById(id) {
  return RELICS.find((r) => r.id === id) || null;
}

// Roll three distinct draft offers, favouring relics the player does not own yet.
export function rollDraft(rng, ownedIds) {
  const pool = rng.shuffle(RELICS);
  const fresh = pool.filter((r) => !ownedIds.includes(r.id));
  const rest = pool.filter((r) => ownedIds.includes(r.id));
  return [...fresh, ...rest].slice(0, 3);
}
