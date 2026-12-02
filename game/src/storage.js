// storage.js — EMBERFALL FOUNDRY: the workshop meta layer (permanent upgrades).
// One job: persist ingots + workshop levels in localStorage, guarded so a browser
// that blocks storage (private mode, file:// quirks) never breaks the game.
// Ingots are banked at game over: floor(total score / 10,000). Three permanent
// tracks, each level bought with ingots and applied at the start of every run.

const KEY = 'emberfall-workshop-v1';

export const WORKSHOP_TRACKS = [
  { id: 'heatsink', name: 'HEAT SINK', desc: 'Start every run with −8 max heat per level.', cost: [40, 90, 160], max: 3 },
  { id: 'magnet', name: 'MAGNET COIL', desc: 'Crucible +12% width per level, forever.', cost: [50, 110, 200], max: 3 },
  { id: 'press', name: 'ALLOY PRESS', desc: 'Alloy forge bonus +15% score per level.', cost: [60, 130, 240], max: 3 },
];

export function loadWorkshop() {
  const empty = { ingots: 0, levels: { heatsink: 0, magnet: 0, press: 0 } };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    const data = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return empty;
    return {
      ingots: Math.max(0, Math.floor(data.ingots || 0)),
      levels: {
        heatsink: clampLevel(data.levels && data.levels.heatsink),
        magnet: clampLevel(data.levels && data.levels.magnet),
        press: clampLevel(data.levels && data.levels.press),
      },
    };
  } catch {
    return empty;
  }
}

function clampLevel(v) {
  const n = Math.floor(Number(v) || 0);
  return Math.max(0, Math.min(3, n));
}

export function saveWorkshop(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable — the run still counts; nothing else breaks.
  }
}

// Bank ingots from a finished run. Returns the new workshop state.
export function bankIngots(score) {
  const ws = loadWorkshop();
  ws.ingots += Math.floor(score / 10000);
  saveWorkshop(ws);
  return ws;
}

// Buy one workshop level. Returns true when the purchase landed.
export function buyTrack(trackId) {
  const ws = loadWorkshop();
  const track = WORKSHOP_TRACKS.find((t) => t.id === trackId);
  if (!track) return { ok: false, ws };
  const level = ws.levels[trackId];
  if (level >= track.max) return { ok: false, ws };
  const cost = track.cost[level];
  if (ws.ingots < cost) return { ok: false, ws };
  ws.ingots -= cost;
  ws.levels[trackId] = level + 1;
  saveWorkshop(ws);
  return { ok: true, ws };
}
