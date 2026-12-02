// ORBITFALL simulation: the guardian ship rides a ring around the reactor
// core and shoots outward; shards spiral in from deep space to smash it.
// Kills close to the core pay a danger bonus, leaks cost a heart, and a
// combo multiplier rewards long streaks without a leak.

import {
  CENTER_X, CENTER_Y, CORE_RADIUS, RING_RADIUS, SPAWN_RADIUS, KILL_RADIUS,
  START_LIVES, DANGER_NEAR, DANGER_MID, SHARD_TYPES, POWER_KINDS, wavePlan,
} from './config.js';

const TAU = Math.PI * 2;

export class World {
  constructor(random, sfx) {
    this.random = random;
    this.sfx = sfx;
    this.mode = 'title'; // 'title' | 'play' | 'over'
    this.paused = false;
    this.time = 0;
    this.best = 0;
    try { this.best = Number(localStorage.getItem('orbitfall-best')) || 0; } catch { this.best = 0; }
    this.resetRun();
    this.seedAmbient();
  }

  resetRun() {
    this.score = 0;
    this.lives = START_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.shards = [];
    this.bullets = [];
    this.particles = [];
    this.floaters = [];
    this.capsules = [];
    this.shipAngle = -Math.PI / 2;
    this.fireTimer = 0;
    this.powers = { rapid: 0, spread: 0, aegis: false };
    this.phase = 'banner';
    this.phaseTimer = 1.6;
    this.spawnLeft = 0;
    this.spawnTimer = 0;
    this.capsuleTimer = 9;
    this.slowmo = 0;
    this.shake = 0;
    this.leakFlash = 0;
    this.corePulse = 0;
  }

  // Decorative shards that drift behind the title screen.
  seedAmbient() {
    this.shards = [];
    for (let i = 0; i < 7; i++) {
      const shard = this.makeShard(this.random.pick(['drifter', 'weaver', 'splitter', 'bulwark']));
      shard.radius = this.random.range(240, SPAWN_RADIUS);
      this.shards.push(shard);
    }
  }

  startGame() {
    this.resetRun();
    this.mode = 'play';
    this.beginWave(1);
    this.sfx.ensure();
    this.sfx.click();
    this.sfx.startMusic();
  }

  beginWave(wave) {
    this.wave = wave;
    const plan = wavePlan(wave);
    this.spawnLeft = plan.quota;
    this.spawnTimer = 0.4;
    this.phase = 'banner';
    this.phaseTimer = 1.6;
    this.sfx.waveStart();
  }

  gameOver() {
    this.mode = 'over';
    this.sfx.gameOver();
    this.sfx.stopMusic();
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem('orbitfall-best', String(this.best)); } catch { /* private mode */ }
    }
    this.burst(CENTER_X, CENTER_Y, '#ffd75e', 46, 320);
    this.burst(CENTER_X, CENTER_Y, '#ff5d73', 30, 220);
    this.shake = 16;
  }

  shipPos() {
    return {
      x: CENTER_X + Math.cos(this.shipAngle) * RING_RADIUS,
      y: CENTER_Y + Math.sin(this.shipAngle) * RING_RADIUS,
    };
  }

  makeShard(kind) {
    const def = SHARD_TYPES[kind];
    return {
      kind, def,
      angle: this.random.range(0, TAU),
      radius: SPAWN_RADIUS + this.random.range(0, 60),
      hp: def.hp,
      drift: this.random.range(-0.05, 0.05),
      spin: this.random.range(0, TAU),
      spinSpeed: this.random.range(-1.4, 1.4),
      wobble: this.random.range(0, TAU),
      x: 0, y: 0,
    };
  }

  placeShard(shard) {
    let x = CENTER_X + Math.cos(shard.angle) * shard.radius;
    let y = CENTER_Y + Math.sin(shard.angle) * shard.radius;
    if (shard.kind === 'weaver') {
      const off = Math.sin(this.time * 3.1 + shard.wobble) * 16;
      x += Math.cos(shard.angle + Math.PI / 2) * off;
      y += Math.sin(shard.angle + Math.PI / 2) * off;
    }
    shard.x = x;
    shard.y = y;
  }

  pickSpawnKind() {
    let total = 0;
    for (const def of Object.values(SHARD_TYPES)) {
      if (def.unlock <= this.wave && def.weight > 0) total += def.weight;
    }
    let roll = this.random.range(0, total);
    for (const [kind, def] of Object.entries(SHARD_TYPES)) {
      if (def.unlock > this.wave || def.weight === 0) continue;
      roll -= def.weight;
      if (roll <= 0) return kind;
    }
    return 'drifter';
  }

  fire() {
    const pos = this.shipPos();
    const angles = this.powers.spread > 0
      ? [this.shipAngle - 0.16, this.shipAngle, this.shipAngle + 0.16]
      : [this.shipAngle];
    for (const angle of angles) {
      this.bullets.push({
        x: pos.x + Math.cos(angle) * 20,
        y: pos.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * 640,
        vy: Math.sin(angle) * 640,
      });
    }
    this.sfx.shoot();
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const angle = this.random.range(0, TAU);
      const v = this.random.range(speed * 0.25, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0, maxLife: this.random.range(0.3, 0.8),
        color, size: this.random.range(1.5, 3.5),
      });
    }
  }

  addFloater(x, y, text, color, size = 17) {
    this.floaters.push({ x, y, text, color, size, life: 0, maxLife: 0.95 });
  }

  comboMult() {
    return 1 + Math.min(this.combo, 40) * 0.05;
  }

  killShard(shard) {
    const danger = shard.radius < DANGER_NEAR ? 3 : shard.radius < DANGER_MID ? 2 : 1;
    this.combo++;
    const points = Math.round(shard.def.score * danger * this.comboMult());
    this.score += points;
    this.addFloater(shard.x, shard.y - 14, `+${points}`, danger > 1 ? '#ff3860' : '#eaf6ff', danger > 1 ? 21 : 16);
    if (danger === 3) this.addFloater(shard.x, shard.y + 8, 'DANGER x3', '#ff3860', 13);
    this.burst(shard.x, shard.y, shard.def.color, shard.kind === 'bulwark' ? 26 : 14, 260);
    this.sfx.boom(shard.kind === 'bulwark' || shard.kind === 'splitter');
    if (shard.kind === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const mini = this.makeShard('mini');
        mini.angle = shard.angle + this.random.range(-0.14, 0.14);
        mini.radius = shard.radius + this.random.range(0, 10);
        mini.drift = shard.drift + this.random.range(-0.05, 0.05);
        this.placeShard(mini);
        this.shards.push(mini);
      }
    }
  }

  leak(shard) {
    if (this.powers.aegis) {
      this.powers.aegis = false;
      this.addFloater(CENTER_X, CENTER_Y - 52, 'AEGIS SAVED THE CORE', '#5eff8a', 20);
      this.burst(shard.x, shard.y, '#5eff8a', 22, 240);
      this.sfx.power();
      return;
    }
    this.lives--;
    this.combo = 0;
    this.slowmo = 0.45;
    this.shake = 14;
    this.leakFlash = 0.55;
    this.burst(shard.x, shard.y, '#ff5d73', 24, 280);
    this.sfx.leak();
    if (this.lives <= 0) this.gameOver();
  }

  grantCapsule(capsule) {
    const def = capsule.def;
    if (def.id === 'aegis') this.powers.aegis = true;
    else this.powers[def.id] = def.seconds;
    this.addFloater(capsule.x, capsule.y - 18, def.name, def.color, 19);
    this.burst(capsule.x, capsule.y, def.color, 18, 200);
    this.sfx.power();
  }

  update(dt, input) {
    this.time += dt;
    const scale = this.slowmo > 0 ? 0.3 : 1;
    this.slowmo = Math.max(0, this.slowmo - dt);
    this.leakFlash = Math.max(0, this.leakFlash - dt);
    this.shake = Math.max(0, this.shake - dt * 26);
    this.corePulse += dt;
    const step = dt * scale;

    if (this.mode === 'title') {
      this.shipAngle += dt * 0.35;
      for (const shard of this.shards) {
        shard.radius -= shard.def.speed * 0.35 * dt;
        shard.angle += shard.drift * dt;
        shard.spin += shard.spinSpeed * dt;
        if (shard.radius < 210) shard.radius = SPAWN_RADIUS;
        this.placeShard(shard);
      }
      this.updateFx(dt);
      return;
    }
    if (this.mode === 'over') {
      this.updateFx(dt);
      return;
    }
    if (this.paused) return;

    // --- ship movement: the pointer picks the orbit angle, keys rotate it.
    const dx = input.mouseX - CENTER_X;
    const dy = input.mouseY - CENTER_Y;
    if (Math.hypot(dx, dy) > 30) {
      const target = Math.atan2(dy, dx);
      let diff = target - this.shipAngle;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      const turn = 16 * step;
      this.shipAngle += Math.abs(diff) < turn ? diff : Math.sign(diff) * turn;
    }
    if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) this.shipAngle -= 3.4 * step;
    if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) this.shipAngle += 3.4 * step;

    // --- firing
    this.fireTimer -= step;
    const firing = input.mouseDown || input.keys.has('Space');
    if (firing && this.fireTimer <= 0) {
      this.fire();
      this.fireTimer = this.powers.rapid > 0 ? 0.075 : 0.13;
    }
    this.powers.rapid = Math.max(0, this.powers.rapid - step);
    this.powers.spread = Math.max(0, this.powers.spread - step);

    this.updateSpawning(step);
    this.updateEntities(step, input);
    this.updateFx(dt);
  }

  updateSpawning(step) {
    const plan = wavePlan(this.wave);
    if (this.phase === 'banner') {
      this.phaseTimer -= step;
      if (this.phaseTimer <= 0) this.phase = 'active';
      return;
    }
    if (this.phase === 'clear') {
      this.phaseTimer -= step;
      if (this.phaseTimer <= 0) this.beginWave(this.wave + 1);
      return;
    }
    // active
    if (this.spawnLeft > 0) {
      this.spawnTimer -= step;
      if (this.spawnTimer <= 0) {
        const shard = this.makeShard(this.pickSpawnKind());
        this.placeShard(shard);
        this.shards.push(shard);
        this.spawnLeft--;
        this.spawnTimer = plan.interval * this.random.range(0.7, 1.3);
      }
    } else if (this.shards.length === 0) {
      this.score += plan.clearBonus;
      this.addFloater(CENTER_X, CENTER_Y - 120, `WAVE ${this.wave} CLEAR  +${plan.clearBonus}`, '#ffd75e', 22);
      this.phase = 'clear';
      this.phaseTimer = 1.7;
    }
    // power capsules drift in on their own schedule
    this.capsuleTimer -= step;
    if (this.capsuleTimer <= 0) {
      this.capsuleTimer = this.random.range(13, 18);
      const def = this.random.pick(POWER_KINDS);
      const capsule = { def, angle: this.random.range(0, TAU), radius: 500, x: 0, y: 0 };
      capsule.x = CENTER_X + Math.cos(capsule.angle) * capsule.radius;
      capsule.y = CENTER_Y + Math.sin(capsule.angle) * capsule.radius;
      this.capsules.push(capsule);
    }
  }

  updateEntities(step) {
    const plan = wavePlan(this.wave);
    const ship = this.shipPos();

    for (const bullet of this.bullets) {
      bullet.x += bullet.vx * step;
      bullet.y += bullet.vy * step;
    }
    this.bullets = this.bullets.filter((b) =>
      Math.hypot(b.x - CENTER_X, b.y - CENTER_Y) < KILL_RADIUS);

    for (const shard of this.shards) {
      shard.radius -= shard.def.speed * plan.speedScale * step;
      shard.angle += shard.drift * step;
      shard.spin += shard.spinSpeed * step;
      this.placeShard(shard);
    }
    for (const capsule of this.capsules) {
      capsule.radius -= 13 * step;
      capsule.x = CENTER_X + Math.cos(capsule.angle) * capsule.radius;
      capsule.y = CENTER_Y + Math.sin(capsule.angle) * capsule.radius;
    }
    this.capsules = this.capsules.filter((c) => c.radius > CORE_RADIUS + 14);

    // bullets vs shards and capsules
    const deadShards = new Set();
    const deadCapsules = new Set();
    const spentBullets = new Set();
    this.bullets.forEach((bullet, bi) => {
      for (const shard of this.shards) {
        if (deadShards.has(shard)) continue;
        if (Math.hypot(bullet.x - shard.x, bullet.y - shard.y) < shard.def.radius + 5) {
          spentBullets.add(bi);
          shard.hp--;
          this.burst(bullet.x, bullet.y, shard.def.color, 3, 140);
          if (shard.hp <= 0) { deadShards.add(shard); this.killShard(shard); }
          return;
        }
      }
      for (const capsule of this.capsules) {
        if (Math.hypot(bullet.x - capsule.x, bullet.y - capsule.y) < 17) {
          spentBullets.add(bi);
          deadCapsules.add(capsule);
          this.grantCapsule(capsule);
          return;
        }
      }
    });
    this.bullets = this.bullets.filter((_, bi) => !spentBullets.has(bi));
    this.capsules = this.capsules.filter((c) => !deadCapsules.has(c));
    this.shards = this.shards.filter((s) => !deadShards.has(s));

    // shards vs ship (blocked, no score) and vs core (a leak)
    const removed = new Set();
    for (const shard of this.shards) {
      if (Math.hypot(shard.x - ship.x, shard.y - ship.y) < shard.def.radius + 12) {
        removed.add(shard);
        this.addFloater(ship.x, ship.y - 20, 'BLOCKED', '#7df9ff', 13);
        this.burst(shard.x, shard.y, '#7df9ff', 8, 170);
        this.sfx.blocked();
      } else if (shard.radius < CORE_RADIUS + shard.def.radius * 0.4) {
        removed.add(shard);
        this.leak(shard);
        if (this.mode !== 'play') return;
      }
    }
    this.shards = this.shards.filter((s) => !removed.has(s));
  }

  updateFx(dt) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    for (const f of this.floaters) {
      f.life += dt;
      f.y -= 34 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life < f.maxLife);
  }
}
