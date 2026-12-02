// particles.js — EMBERFALL FOUNDRY: sparks, bursts and embers' glowing trails.
// One job: a small pooled particle system. Particles are presentation only —
// they never change score, heat or lives. Discipline matters here: the cover
// must read as a furnace, not a soup, so every burst is capped and short-lived.

export class Particles {
  constructor() {
    this.list = [];
    this.max = 420;
  }

  // A catch burst: bright core sparks + a few slow embers of light.
  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      if (this.list.length >= this.max) return;
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 260;
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        age: 0,
        life: 0.35 + Math.random() * 0.45,
        size: 1.5 + Math.random() * 3.5,
        color,
        gravity: 320,
      });
    }
  }

  // A vent jet: steam sparks shooting down and out from the crucible rim.
  ventJet(x, y) {
    for (let i = 0; i < 26; i++) {
      if (this.list.length >= this.max) return;
      this.list.push({
        x: x + (Math.random() - 0.5) * 70,
        y,
        vx: (Math.random() - 0.5) * 240,
        vy: 120 + Math.random() * 220,
        age: 0,
        life: 0.5 + Math.random() * 0.4,
        size: 2 + Math.random() * 4,
        color: i % 3 === 0 ? '#ffd23e' : '#ff8c1a',
        gravity: -60,
      });
    }
  }

  // A crack explosion: the crucible shatters into hot shards.
  shatter(x, y) {
    for (let i = 0; i < 60; i++) {
      if (this.list.length >= this.max) return;
      const a = Math.random() * Math.PI * 2;
      const sp = 120 + Math.random() * 380;
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 140,
        age: 0,
        life: 0.5 + Math.random() * 0.6,
        size: 2 + Math.random() * 5,
        color: ['#ff6a00', '#ffc233', '#ff4d00', '#fff3c4'][i % 4],
        gravity: 520,
      });
    }
  }

  // A boss-hit flash: a ring of white-hot sparks at the weak point.
  bossFlash(x, y) {
    for (let i = 0; i < 34; i++) {
      if (this.list.length >= this.max) return;
      const a = (i / 34) * Math.PI * 2;
      const sp = 200 + Math.random() * 120;
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        age: 0,
        life: 0.4 + Math.random() * 0.3,
        size: 2 + Math.random() * 3,
        color: '#fff3c4',
        gravity: 0,
      });
    }
  }

  // Ambient furnace motes rising from the floor — a few, slow, constant.
  ambient(dt) {
    if (this.list.length < 60 && Math.random() < dt * 14) {
      this.list.push({
        x: 60 + Math.random() * 1160,
        y: 700,
        vx: (Math.random() - 0.5) * 14,
        vy: -(18 + Math.random() * 30),
        age: 0,
        life: 2.5 + Math.random() * 2,
        size: 1 + Math.random() * 2,
        color: '#ff8c1a',
        gravity: -8,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = 1 - p.age / p.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}
