// draft.js — EMBERFALL FOUNDRY: the between-wave relic draft.
// One job: build the 3-card draft offer after each wave and apply the pick.
// A draft is a real choice: three different relics, one pick, the wave resumes
// only after the player commits. Stacking the same relic twice levels it up.

import { rollDraft } from './data-relics.js';

export class Draft {
  constructor() {
    this.offers = [];
    this.wave = 0;
  }

  // Roll a fresh offer for the wave just cleared.
  open(rng, ownedIds, wave) {
    this.offers = rollDraft(rng, ownedIds);
    this.wave = wave;
    return this.offers;
  }

  // Apply the chosen relic (index 0-2). Returns the relic or null.
  pick(index, game) {
    const relic = this.offers[index];
    if (!relic) return null;
    game.ownedRelics.push(relic.id);
    game.relicLevels[relic.id] = (game.relicLevels[relic.id] || 0) + 1;
    // Wide magnet and heavy crucible change the crucible itself — rebuild it.
    if (relic.id === 'wide-magnet' || relic.id === 'heavy-crucible') {
      game.rebuildCrucible();
    }
    this.offers = [];
    return relic;
  }
}
