// The world: sky, hills, barn, pumpkins, kitchen, ground and particles.
// One clear job: drawing the scene the turkey runs through.
import { GROUND_Y, VIEW_HEIGHT } from './config.js';

// A drifting cloud, pumpkin or leaf: pure scenery with a parallax factor.
export class Scenery {
  constructor(rng, viewWidth) {
    this.rng = rng;
    this.viewWidth = viewWidth;
    this.clouds = [];
    this.pumpkins = [];
    this.leaves = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({ x: rng() * viewWidth, y: 40 + rng() * 110, scale: 0.7 + rng() * 0.8, speed: 12 + rng() * 18 });
    }
    for (let i = 0; i < 5; i++) {
      this.pumpkins.push({ x: rng() * viewWidth, size: 14 + rng() * 14 });
    }
    for (let i = 0; i < 14; i++) {
      this.leaves.push({ x: rng() * viewWidth, y: rng() * VIEW_HEIGHT, speed: 20 + rng() * 40, sway: rng() * 6, size: 4 + rng() * 5 });
    }
  }

  update(dt, speed, distanceMetres) {
    for (const cloud of this.clouds) {
      cloud.x -= (speed * 0.08 + cloud.speed) * dt;
      if (cloud.x < -90) {
        cloud.x = this.viewWidth + 60;
        cloud.y = 40 + this.rng() * 110;
      }
    }
    for (const pumpkin of this.pumpkins) {
      pumpkin.x -= speed * 0.55 * dt;
      if (pumpkin.x < -30) pumpkin.x = this.viewWidth + 40 + this.rng() * 120;
    }
    for (const leaf of this.leaves) {
      leaf.x -= (speed * 0.35 + leaf.speed) * dt;
      leaf.y += 26 * dt;
      if (leaf.x < -12) leaf.x = this.viewWidth + 10;
      if (leaf.y > VIEW_HEIGHT) leaf.y = -10;
    }
  }

  drawSky(ctx, stage, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.viewWidth, VIEW_HEIGHT);
    // Sun
    ctx.fillStyle = stage.sun;
    ctx.beginPath();
    ctx.arc(this.viewWidth - 130, 84, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(this.viewWidth - 130, 84, 54, 0, Math.PI * 2);
    ctx.fill();
    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const cloud of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y, 42 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x + 28 * cloud.scale, cloud.y + 4, 30 * cloud.scale, 12 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x - 30 * cloud.scale, cloud.y + 5, 26 * cloud.scale, 11 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHills(ctx, stage, distanceMetres) {
    const offset = (distanceMetres * 8) % 320;
    ctx.fillStyle = stage.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 40);
    for (let x = -320; x <= this.viewWidth + 320; x += 160) {
      ctx.quadraticCurveTo(x + 80 - offset, GROUND_Y - 130, x + 160 - offset, GROUND_Y - 40);
    }
    ctx.lineTo(this.viewWidth, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = stage.hill;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 10);
    for (let x = -320; x <= this.viewWidth + 320; x += 200) {
      ctx.quadraticCurveTo(x + 100 - ((distanceMetres * 14) % 400), GROUND_Y - 84, x + 200 - ((distanceMetres * 14) % 400), GROUND_Y - 10);
    }
    ctx.lineTo(this.viewWidth, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  drawBarn(ctx, stage, distanceMetres, stageIndex) {
    if (stageIndex >= 2) {
      // Kitchen stage: a big window and a hanging pan instead of the barn.
      ctx.fillStyle = 'rgba(255,233,176,0.9)';
      ctx.fillRect(60, 60, 150, 110);
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(60, 60, 150, 8);
      ctx.fillRect(60, 162, 150, 8);
      ctx.fillRect(60, 60, 8, 110);
      ctx.fillRect(202, 60, 8, 110);
      ctx.fillRect(131, 60, 8, 110);
      ctx.fillStyle = '#7ec8ee';
      ctx.fillRect(68, 68, 63, 94);
      ctx.fillRect(139, 68, 63, 94);
      ctx.fillStyle = '#3d3d3d';
      ctx.beginPath();
      ctx.arc(this.viewWidth - 90, 120, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a5a5a';
      ctx.beginPath();
      ctx.arc(this.viewWidth - 90, 120, 18, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Red barn, sliding by slowly on the far hill.
    const barnX = this.viewWidth - 190 - ((distanceMetres * 3) % (this.viewWidth + 400));
    const baseY = GROUND_Y - 18;
    ctx.fillStyle = '#a93226';
    ctx.fillRect(barnX, baseY - 110, 150, 110);
    ctx.fillStyle = '#7b241c';
    ctx.beginPath();
    ctx.moveTo(barnX - 12, baseY - 110);
    ctx.lineTo(barnX + 75, baseY - 150);
    ctx.lineTo(barnX + 162, baseY - 110);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f5d76e';
    ctx.fillRect(barnX + 55, baseY - 70, 40, 70);
    ctx.strokeStyle = '#7b241c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barnX + 55, baseY - 70);
    ctx.lineTo(barnX + 95, baseY);
    ctx.moveTo(barnX + 95, baseY - 70);
    ctx.lineTo(barnX + 55, baseY);
    ctx.stroke();
  }

  drawGround(ctx, stage, distanceMetres) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, this.viewWidth, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = stage.groundDark;
    const dashOffset = (distanceMetres * 22) % 46;
    for (let x = -46; x < this.viewWidth + 46; x += 46) {
      ctx.fillRect(x - dashOffset, GROUND_Y + 14, 26, 5);
    }
    // Grass tufts
    ctx.strokeStyle = '#4e7a2e';
    ctx.lineWidth = 2;
    for (let x = 20; x < this.viewWidth; x += 90) {
      const tuftX = x - ((distanceMetres * 22) % 90);
      ctx.beginPath();
      ctx.moveTo(tuftX, GROUND_Y);
      ctx.lineTo(tuftX - 4, GROUND_Y - 9);
      ctx.moveTo(tuftX, GROUND_Y);
      ctx.lineTo(tuftX + 4, GROUND_Y - 10);
      ctx.stroke();
    }
    // Pumpkins resting by the track
    for (const pumpkin of this.pumpkins) {
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.ellipse(pumpkin.x, GROUND_Y - pumpkin.size * 0.55, pumpkin.size, pumpkin.size * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e9a3d';
      ctx.fillRect(pumpkin.x - 2, GROUND_Y - pumpkin.size * 1.35, 4, 8);
    }
    // Falling leaves in the golden field
    ctx.fillStyle = '#e67e22';
    for (const leaf of this.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(leaf.y * 0.05 + leaf.sway) * 0.8);
      ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
      ctx.restore();
    }
  }
}

// Feathers, dust and sparkles: short-lived particles.
export class Particles {
  constructor() {
    this.list = [];
  }

  reset() {
    this.list = [];
  }

  burst(x, y, count, color, speed) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 60,
        life: 0.7 + Math.random() * 0.5,
        age: 0,
        size: 3 + Math.random() * 5,
        color,
        spin: Math.random() * 8 - 4,
      });
    }
  }

  dust(x, y) {
    this.list.push({
      x: x + (Math.random() * 20 - 10),
      y,
      vx: -30 - Math.random() * 40,
      vy: -10 - Math.random() * 20,
      life: 0.45,
      age: 0,
      size: 3 + Math.random() * 4,
      color: 'rgba(190,160,110,0.7)',
      spin: 0,
    });
  }

  update(dt) {
    for (const particle of this.list) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 260 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const particle of this.list) {
      const alpha = 1 - particle.age / particle.life;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.spin * particle.age);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, particle.size, particle.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

// Floating score popups: "+25", "CLOSE! +50", stage banners.
export class Popups {
  constructor() {
    this.list = [];
  }

  reset() {
    this.list = [];
  }

  add(text, x, y, color, big) {
    this.list.push({ text, x, y, color: color || '#ffffff', age: 0, life: big ? 1.6 : 1.0, big: !!big });
  }

  update(dt) {
    for (const popup of this.list) {
      popup.age += dt;
      popup.y -= 42 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(ctx) {
    for (const popup of this.list) {
      const alpha = popup.age < popup.life * 0.6 ? 1 : 1 - (popup.age - popup.life * 0.6) / (popup.life * 0.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = popup.big ? 'bold 30px Georgia, serif' : 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(60,30,5,0.85)';
      ctx.strokeText(popup.text, popup.x, popup.y);
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, popup.x, popup.y);
      ctx.restore();
    }
  }
}
