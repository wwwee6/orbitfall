// Screenshot staging: ?shot=start|play|end&seed=1 freezes the game in a
// composed, deterministic scene so the maker's screenshots are real renders
// of the game's own code (the kit's shots.json drives the same URLs).

import { CENTER_X, CENTER_Y, POWER_KINDS } from './config.js';

function place(world, kind, angle, radius, hp) {
  const shard = world.makeShard(kind);
  shard.angle = angle;
  shard.radius = radius;
  if (hp) shard.hp = hp;
  world.placeShard(shard);
  world.shards.push(shard);
  return shard;
}

export function stageShot(world, name) {
  world.time = 2.5;
  if (name === 'start') {
    world.mode = 'title';
    world.best = 18730;
    world.shipAngle = 2.25;
    world.seedAmbient();
    return;
  }
  if (name === 'play') {
    world.mode = 'play';
    world.score = 12450;
    world.best = 18730;
    world.lives = 2;
    world.wave = 4;
    world.combo = 17;
    world.phase = 'active';
    world.spawnLeft = 9;
    world.shipAngle = -0.9;
    world.powers.spread = 9;
    world.shards = [];
    place(world, 'drifter', 0.6, 305);
    place(world, 'weaver', 2.4, 385);
    place(world, 'dart', -1.8, 255);
    place(world, 'splitter', 1.5, 430, 2);
    place(world, 'bulwark', -2.7, 465, 3);
    const doomed = place(world, 'drifter', 3.6, 188);
    place(world, 'mini', 5.5, 340);
    place(world, 'drifter', 5.0, 252);
    place(world, 'weaver', -0.35, 425);
    // bullets streaming outward from the guardian
    const ship = world.shipPos();
    for (let i = 0; i < 4; i++) {
      const d = 34 + i * 42;
      world.bullets.push({
        x: ship.x + Math.cos(world.shipAngle) * d,
        y: ship.y + Math.sin(world.shipAngle) * d,
        vx: Math.cos(world.shipAngle) * 640,
        vy: Math.sin(world.shipAngle) * 640,
      });
    }
    // a spread capsule drifting in
    const def = POWER_KINDS[1];
    const capsule = { def, angle: 2.95, radius: 330, x: 0, y: 0 };
    capsule.x = CENTER_X + Math.cos(capsule.angle) * capsule.radius;
    capsule.y = CENTER_Y + Math.sin(capsule.angle) * capsule.radius;
    world.capsules = [capsule];
    // a kill has just popped inside the danger ring
    world.burst(doomed.x + 26, doomed.y - 10, '#35f1ff', 14, 240);
    world.addFloater(doomed.x + 34, doomed.y - 38, '+135', '#ff3860', 21);
    world.addFloater(doomed.x + 34, doomed.y + 34, 'DANGER x3', '#ff3860', 13);
    return;
  }
  if (name === 'end') {
    world.mode = 'over';
    world.score = 18730;
    world.best = 18730;
    world.lives = 0;
    world.wave = 6;
    world.combo = 0;
    world.shards = [];
    place(world, 'bulwark', 0.8, 300, 4);
    place(world, 'weaver', 2.8, 390);
    place(world, 'drifter', -2.1, 350);
    place(world, 'dart', 4.4, 270);
    world.burst(CENTER_X, CENTER_Y, '#ffd75e', 40, 300);
    world.burst(CENTER_X, CENTER_Y, '#ff5d73', 26, 200);
  }
}
