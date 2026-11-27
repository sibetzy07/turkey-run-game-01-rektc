// The farmer: the chaser. His gap to the turkey, his lurches and his drawing
// live here and nowhere else.
import { GROUND_Y } from './config.js';

export class Farmer {
  constructor() {
    this.gap = 0.72;
    this.runPhase = 0;
    this.lurch = 0;
  }

  reset(gap) {
    this.gap = gap;
    this.runPhase = 0;
    this.lurch = 0;
  }

  // gap is 0 (on the turkey's tail) to 1 (far behind). Called every frame.
  update(dt, drift) {
    this.runPhase += dt * 11;
    this.gap += drift * dt;
    if (this.gap > 0.95) this.gap = 0.95;
    if (this.gap < 0) this.gap = 0;
    if (this.lurch > 0) this.lurch = Math.max(0, this.lurch - dt * 2.2);
  }

  hit() {
    this.gap -= 0.3;
    this.lurch = 1;
    if (this.gap < 0) this.gap = 0;
  }

  nearMiss() {
    this.gap = Math.min(0.95, this.gap + 0.14);
  }

  cornBonus() {
    this.gap = Math.min(0.95, this.gap + 0.02);
  }

  get caught() {
    return this.gap <= 0;
  }

  draw(ctx, turkeyX, time) {
    // The farmer trails behind the turkey: far gap = small and far left,
    // close gap = big and right on the turkey's tail feathers.
    const distance = 34 + this.gap * 150;
    const scale = 1.25 - this.gap * 0.45 + this.lurch * 0.25;
    const x = turkeyX - distance;
    const y = GROUND_Y;
    const legSwing = Math.sin(this.runPhase * 2) * 8;
    const bob = Math.abs(Math.sin(this.runPhase * 2)) * -3;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    // Legs: blue overalls, running hard
    ctx.strokeStyle = '#2c4a7c';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -26);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(5, -26);
    ctx.lineTo(5 - legSwing, 0);
    ctx.stroke();
    // Body: red shirt, blue overalls
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(0, -42, 15, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c4a7c';
    ctx.fillRect(-11, -52, 22, 26);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(-11, -52, 22, 4);
    // Arm reaching forward with a net
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(8, -48);
    ctx.lineTo(26, -58 + Math.sin(time * 6) * 3);
    ctx.stroke();
    // The butterfly net
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(34, -62, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(23, -62);
    ctx.lineTo(45, -62);
    ctx.moveTo(34, -73);
    ctx.lineTo(34, -51);
    ctx.stroke();
    // Other arm pumping
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.lineTo(-22, -36 - legSwing * 0.4);
    ctx.stroke();
    // Head with straw hat and angry mustache
    ctx.fillStyle = '#f0c08c';
    ctx.beginPath();
    ctx.arc(4, -66, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.ellipse(4, -58, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.ellipse(4, -72, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(4, -76, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes: fixed on the turkey
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(9, -68, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Shout when he lurches close.
    if (this.lurch > 0.45) {
      ctx.save();
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#7b2d0e';
      ctx.lineWidth = 4;
      const text = 'GET BACK HERE!';
      const tx = x - 30;
      const ty = y - 118 * scale;
      ctx.strokeText(text, tx, ty);
      ctx.fillText(text, tx, ty);
      ctx.restore();
    }
  }
}
