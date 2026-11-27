// Obstacles and pickups: fences, hay bales, the oven, falling carving knives
// and corn. Spawning, movement, collision and drawing live here.
import { CONFIG, GROUND_Y, stageIndexForDistance } from './config.js';
import { chance, pick, range } from './rng.js';

export const OBSTACLE_KINDS = {
  fence: { width: 46, height: 52, jump: true },
  hay: { width: 62, height: 66, jump: true },
  oven: { width: 96, height: 92, jump: true },
};

export class Obstacle {
  constructor(kind, x) {
    this.kind = kind;
    this.x = x;
    this.width = OBSTACLE_KINDS[kind].width;
    this.height = OBSTACLE_KINDS[kind].height;
    this.passed = false;
    this.nearMissed = false;
    this.smokePhase = Math.random() * 6;
  }

  get left() {
    return this.x - this.width / 2;
  }

  get right() {
    return this.x + this.width / 2;
  }

  get top() {
    return GROUND_Y - this.height;
  }

  update(dt, speed) {
    this.x -= speed * dt;
    this.smokePhase += dt;
  }

  get offScreen() {
    return this.right < -40;
  }

  // Axis-aligned overlap with the turkey's body box.
  hitsTurkey(turkey) {
    if (turkey.invulnerableTimer > 0) return false;
    const overlapX = turkey.rightX - 8 > this.left + 4 && turkey.leftX + 8 < this.right - 4;
    const overlapY = turkey.topY + 6 < GROUND_Y - 2 && turkey.feetY > this.top + 8;
    return overlapX && overlapY;
  }

  draw(ctx, time) {
    if (this.kind === 'fence') this.drawFence(ctx);
    else if (this.kind === 'hay') this.drawHay(ctx);
    else this.drawOven(ctx, time);
  }

  drawFence(ctx) {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(this.left + 4, GROUND_Y - 52, 8, 52);
    ctx.fillRect(this.right - 12, GROUND_Y - 52, 8, 52);
    ctx.fillStyle = '#9c6b30';
    ctx.fillRect(this.left - 2, GROUND_Y - 46, this.width + 4, 8);
    ctx.fillRect(this.left - 2, GROUND_Y - 28, this.width + 4, 8);
    ctx.fillStyle = '#c98d4e';
    ctx.fillRect(this.left - 2, GROUND_Y - 46, this.width + 4, 2);
  }

  drawHay(ctx) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(this.x, GROUND_Y - 30, 32, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9822e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(this.x, GROUND_Y - 30, 24, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(this.x, GROUND_Y - 30, 14, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8a5f1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x - 28, GROUND_Y - 42);
    ctx.lineTo(this.x - 18, GROUND_Y - 52);
    ctx.moveTo(this.x + 20, GROUND_Y - 48);
    ctx.lineTo(this.x + 30, GROUND_Y - 56);
    ctx.stroke();
  }

  drawOven(ctx, time) {
    // A little oven on wheels, rattling after the turkey, door glowing.
    const wobble = Math.sin(time * 9 + this.smokePhase) * 1.5;
    ctx.save();
    ctx.translate(this.x + wobble, 0);
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(this.left, GROUND_Y - 92, 96, 92);
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(this.left + 4, GROUND_Y - 92, 88, 10);
    // Door with fire glow
    const glow = 0.55 + Math.sin(time * 7 + this.smokePhase) * 0.25;
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + glow * 60)}, 30, ${glow})`;
    ctx.fillRect(this.left + 14, GROUND_Y - 70, 68, 40);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(this.left + 14, GROUND_Y - 70, 68, 6);
    ctx.fillRect(this.left + 14, GROUND_Y - 36, 68, 6);
    // Knobs and handle
    ctx.fillStyle = '#e0e0e0';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(this.left + 26 + i * 22, GROUND_Y - 82, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(this.left + 10, GROUND_Y - 74, 76, 4);
    // Wheels
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(this.left + 18, GROUND_Y - 4, 8, 0, Math.PI * 2);
    ctx.arc(this.right - 18, GROUND_Y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    // Smoke puffs
    ctx.fillStyle = 'rgba(220,220,220,0.5)';
    for (let i = 0; i < 3; i++) {
      const phase = (this.smokePhase * 0.7 + i * 0.33) % 1;
      ctx.beginPath();
      ctx.arc(this.left + 48 + Math.sin(phase * 9) * 6, GROUND_Y - 100 - phase * 34, 4 + phase * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export class Knife {
  constructor(x, rng) {
    this.x = x;
    this.y = -70;
    this.vy = 0;
    this.fallSpeed = range(rng, 620, 760);
    this.rotation = range(rng, -0.25, 0.25);
    this.landed = false;
    this.landTimer = 0;
    this.warned = false;
  }

  update(dt) {
    if (this.landed) {
      this.landTimer += dt;
      return;
    }
    this.vy = this.fallSpeed;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y - 14) {
      this.y = GROUND_Y - 14;
      this.landed = true;
    }
  }

  get done() {
    return this.landed && this.landTimer > 1.1;
  }

  get offScreen() {
    return this.x < -60;
  }

  moveWithWorld(dt, speed) {
    this.x -= speed * dt;
  }

  hitsTurkey(turkey) {
    if (turkey.invulnerableTimer > 0) return false;
    if (this.landed) {
      // A stuck knife is a low blade to jump over, not a hit.
      return false;
    }
    const bladeTop = this.y - 26;
    const bladeBottom = this.y + 30;
    const overlapX = turkey.rightX - 10 > this.x - 8 && turkey.leftX + 10 < this.x + 8;
    const overlapY = turkey.topY + 4 < bladeBottom && turkey.feetY > bladeTop;
    return overlapX && overlapY;
  }

  draw(ctx, time) {
    if (!this.landed) {
      // Telegraph: a red target ring on the ground where it will land.
      const pulse = 0.35 + Math.sin(time * 12) * 0.15;
      ctx.strokeStyle = `rgba(192, 57, 43, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(this.x, GROUND_Y + 4, 26, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(192, 57, 43, ${pulse * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(this.x, GROUND_Y + 4, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    // Handle
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-5, -34, 10, 22);
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(-7, -14, 14, 4);
    // Blade
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.moveTo(-7, -10);
    ctx.lineTo(7, -10);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9a9a9a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 30);
    ctx.stroke();
    // Glint
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(-1, 12);
    ctx.stroke();
    ctx.restore();
  }
}

export class Corn {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.taken = false;
    this.phase = Math.random() * 6;
  }

  update(dt, speed) {
    this.x -= speed * dt;
    this.phase += dt * 5;
  }

  get offScreen() {
    return this.x < -30;
  }

  collects(turkey) {
    if (this.taken) return false;
    const dx = this.x - turkey.x;
    const dy = this.y - (turkey.y - 32);
    return dx * dx + dy * dy < 42 * 42;
  }

  draw(ctx) {
    const bob = Math.sin(this.phase) * 3;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    ctx.rotate(-0.5);
    // Husk leaves
    ctx.fillStyle = '#4e9a3d';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(-16, 22);
    ctx.lineTo(-2, 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(16, 22);
    ctx.lineTo(2, 16);
    ctx.closePath();
    ctx.fill();
    // Cob
    ctx.fillStyle = '#f5c542';
    ctx.beginPath();
    ctx.ellipse(0, -6, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let row = -18; row <= 4; row += 7) {
      ctx.beginPath();
      ctx.ellipse(0, row, 9, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// Decides what spawns next, how far apart, and where the corn arcs go.
export class Spawner {
  constructor(rng) {
    this.rng = rng;
    this.nextAtMetres = CONFIG.firstObstacleAtMetres;
    this.nextKnifeAtMetres = CONFIG.knifeFromMetres;
  }

  reset() {
    this.nextAtMetres = CONFIG.firstObstacleAtMetres;
    this.nextKnifeAtMetres = CONFIG.knifeFromMetres;
  }

  update(distanceMetres, viewWidth, obstacles, knives, corns) {
    const stage = stageIndexForDistance(distanceMetres);
    while (distanceMetres >= this.nextAtMetres) {
      const kind = this.pickKind(stage);
      const x = viewWidth + range(this.rng, 60, 220);
      obstacles.push(new Obstacle(kind, x));
      if (chance(this.rng, CONFIG.cornChance)) this.spawnCornArc(x, corns);
      const gap = range(this.rng, CONFIG.spawnGapMin, CONFIG.spawnGapMax) * (1 - stage * 0.12);
      // Gap is in pixels of travel; convert it to metres.
      this.nextAtMetres = distanceMetres + gap * CONFIG.metresPerPixel;
    }
    if (distanceMetres >= CONFIG.knifeFromMetres) {
      while (distanceMetres >= this.nextKnifeAtMetres) {
        const x = range(this.rng, viewWidth * 0.35, viewWidth * 0.95);
        knives.push(new Knife(x, this.rng));
        this.nextKnifeAtMetres += range(this.rng, 90, 170) * CONFIG.metresPerPixel * 18;
      }
    }
  }

  pickKind(stage) {
    const roll = this.rng();
    if (stage >= 2) {
      if (roll < 0.34) return 'oven';
      if (roll < 0.67) return 'hay';
      return 'fence';
    }
    if (stage === 1) {
      if (roll < 0.45) return 'hay';
      return 'fence';
    }
    if (roll < 0.6) return 'fence';
    return 'hay';
  }

  spawnCornArc(beforeX, corns) {
    const baseX = beforeX - 170;
    const count = 3 + Math.floor(this.rng() * 3);
    for (let i = 0; i < count; i++) {
      const x = baseX + i * 42;
      const arc = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
      corns.push(new Corn(x, GROUND_Y - 78 - arc * 62));
    }
  }
}
