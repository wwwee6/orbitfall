// ORBITFALL tuning: field geometry, palette, shard types and wave growth.
// Everything the other modules need to agree on lives here.

export const VIEW_W = 960;
export const VIEW_H = 720;
export const CENTER_X = VIEW_W / 2;
export const CENTER_Y = VIEW_H / 2;

export const CORE_RADIUS = 26;      // the reactor core you defend
export const RING_RADIUS = 118;     // the guardian ship rides this orbit
export const SPAWN_RADIUS = 545;    // shards appear on this circle
export const KILL_RADIUS = 580;     // bullets die past this radius

export const START_LIVES = 3;
export const DANGER_NEAR = 200;     // kills inside this radius pay x3
export const DANGER_MID = 300;      // kills inside this radius pay x2

export const COLORS = {
  void: '#04060e',
  grid: 'rgba(64, 110, 190, 0.13)',
  ring: 'rgba(90, 200, 255, 0.35)',
  core: '#ffd75e',
  coreHot: '#fff3b0',
  ship: '#7df9ff',
  bullet: '#ffe66d',
  heart: '#ff5d73',
  text: '#eaf6ff',
  dim: '#8fb8d8',
  danger: '#ff3860',
  combo: '#c792ff',
  capsule: '#ffe66d',
};

// Shard kinds. `unlock` is the first wave the kind may appear; `weight` is
// its share of the spawn table once unlocked.
export const SHARD_TYPES = {
  drifter:  { radius: 14, hp: 1, speed: 34, score: 10, color: '#35f1ff', sides: 4, weight: 10, unlock: 1 },
  weaver:   { radius: 12, hp: 1, speed: 47, score: 15, color: '#ff5df2', sides: 3, weight: 6,  unlock: 2 },
  dart:     { radius: 9,  hp: 1, speed: 98, score: 25, color: '#ffe66d', sides: 4, weight: 5,  unlock: 3 },
  splitter: { radius: 18, hp: 2, speed: 30, score: 20, color: '#5eff8a', sides: 6, weight: 5,  unlock: 4 },
  mini:     { radius: 8,  hp: 1, speed: 62, score: 5,  color: '#a4ffc0', sides: 6, weight: 0,  unlock: 99 },
  bulwark:  { radius: 22, hp: 4, speed: 21, score: 40, color: '#ff9f43', sides: 5, weight: 4,  unlock: 5 },
};

export const POWER_KINDS = [
  { id: 'rapid',  label: 'R', name: 'RAPID FIRE', color: '#ffe66d', seconds: 12 },
  { id: 'spread', label: 'S', name: 'SPREAD SHOT', color: '#7df9ff', seconds: 12 },
  { id: 'aegis',  label: 'A', name: 'AEGIS SHIELD', color: '#5eff8a', seconds: 0 },
];

// Wave shape: how many shards, how fast they arrive, how fast they fall.
export function wavePlan(wave) {
  return {
    quota: 7 + wave * 3,
    interval: Math.max(0.34, 1.15 - wave * 0.07),
    speedScale: 1 + (wave - 1) * 0.06,
    clearBonus: 100 + 25 * wave,
  };
}
