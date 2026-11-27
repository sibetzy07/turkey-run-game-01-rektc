// The turkey: the player. Drawing, physics and poses live here and nowhere else.
import { CONFIG, GROUND_Y } from './config.js';

export const TURKEY_WIDTH = 74;
export const TURKEY_HEIGHT = 62;
export const TURKEY_SLIDE_HEIGHT = 38;

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CONFIG.turkeyX;
    this.y = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.runPhase = 0;
    this.invulnerableTimer = 0;
    this.squash = 0;
  }

  get feetY() {
    return this.y;
  }

  get height() {
    return this.sliding ? TURKEY_SLIDE_HEIGHT : TURKEY_HEIGHT;
  }

  get topY() {
    return this.y - this.height;
  }

  get leftX() {
    return this.x - TURKEY_WIDTH / 2;
  }

  get rightX() {
    return this.x + TURKEY_WIDTH / 2;
  }

  get airborne() {
    return !this.onGround;
  }

  jump() {
    if (!this.onGround) return false;
    this.vy = CONFIG.jumpVelocity;
    this.onGround = false;
    this.sliding = false;
    this.slideTimer = 0;
    this.squash = -0.18;
    return true;
  }

  slide() {
    if (!this.onGround || this.sliding) return false;
    this.sliding = true;
    this.slideTimer = CONFIG.slideSeconds;
    return true;
  }

  move(direction, dt) {
    this.x += direction * CONFIG.turkeyMoveSpeed * dt;
    if (this.x < CONFIG.turkeyMinX) this.x = CONFIG.turkeyMinX;
    if (this.x > CONFIG.turkeyMaxX) this.x = CONFIG.turkeyMaxX;
  }

  update(dt, speed) {
    this.runPhase += dt * (6 + speed / 60);
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    if (!this.onGround) {
      this.vy += CONFIG.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.squash = 0.22;
      }
    }
    if (this.squash !== 0) this.squash *= Math.pow(0.001, dt);
    if (Math.abs(this.squash) < 0.01) this.squash = 0;
  }

  draw(ctx, time) {
    const blink = this.invulnerableTimer > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(this.x, this.y);
    const squashX = 1 + this.squash;
    const squashY = 1 - this.squash;
    ctx.scale(squashX, squashY);
    if (this.sliding) this.drawSliding(ctx, time);
    else if (!this.onGround) this.drawFlying(ctx, time);
    else this.drawRunning(ctx, time);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawRunning(ctx, time) {
    const bob = Math.sin(this.runPhase * 2) * 2;
    const legSwing = Math.sin(this.runPhase * 2) * 9;
    this.drawLegs(ctx, legSwing, -legSwing, 0);
    this.drawTail(ctx, -34, -34, 1);
    this.drawBody(ctx, 0, -30 + bob);
    this.drawWing(ctx, -6, -32 + bob, Math.sin(this.runPhase * 2) * 0.35);
    this.drawHead(ctx, 26, -58 + bob);
  }

  drawFlying(ctx, time) {
    const flap = Math.sin(time * 22) * 0.7;
    this.drawLegs(ctx, 6, -4, 0);
    this.drawTail(ctx, -34, -30, 1);
    this.drawBody(ctx, 0, -30);
    this.drawWing(ctx, -6, -34, -0.9 + flap);
    this.drawHead(ctx, 26, -58);
  }

  drawSliding(ctx, time) {
    ctx.translate(0, 10);
    this.drawLegs(ctx, 14, 18, 0);
    this.drawTail(ctx, -38, -14, 0.7);
    // Long low body, stretched forward.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -16, 40, 15, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(6, -11, 26, 9, -0.08, 0, Math.PI * 2);
    ctx.fill();
    this.drawHead(ctx, 38, -30);
  }

  drawLegs(ctx, swingA, swingB, lift) {
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-8 + swingA, 0);
    ctx.moveTo(8, -8);
    ctx.lineTo(8 + swingB, 0);
    ctx.stroke();
    // Feet
    ctx.strokeStyle = '#d96f1e';
    ctx.beginPath();
    ctx.moveTo(-8 + swingA, 0);
    ctx.lineTo(-14 + swingA, 0);
    ctx.moveTo(-8 + swingA, 0);
    ctx.lineTo(-3 + swingA, 0);
    ctx.moveTo(8 + swingB, 0);
    ctx.lineTo(2 + swingB, 0);
    ctx.moveTo(8 + swingB, 0);
    ctx.lineTo(13 + swingB, 0);
    ctx.stroke();
  }

  drawTail(ctx, x, y, spread) {
    const colors = ['#c0392b', '#e67e22', '#a0522d', '#d35400', '#7e5109'];
    for (let i = 0; i < 5; i++) {
      const angle = (-1.15 + i * 0.55) * spread;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.beginPath();
      ctx.ellipse(-26, 0, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawBody(ctx, x, y) {
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(x, y, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 8, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Back speckle
    ctx.fillStyle = '#6e4420';
    ctx.beginPath();
    ctx.ellipse(x - 12, y - 8, 6, 4, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x - 2, y - 14, 5, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWing(ctx, x, y, flapAngle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(flapAngle * 0.5);
    ctx.fillStyle = '#6e4420';
    ctx.beginPath();
    ctx.ellipse(-4, 4, 18, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 13, 7, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHead(ctx, x, y) {
    // Neck
    ctx.strokeStyle = '#c98d4e';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 12);
    ctx.lineTo(x, y + 2);
    ctx.stroke();
    // Head
    ctx.fillStyle = '#d96f4e';
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 3);
    ctx.lineTo(x + 20, y + 2);
    ctx.lineTo(x + 8, y + 6);
    ctx.closePath();
    ctx.fill();
    // Wattle
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 9, 4, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye, wide with panic
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 3, y - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(x + 4.5, y - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Snood
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(x + 12, y - 6, 2.5, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
