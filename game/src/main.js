// Gobble Run: the game itself. Loop, input, states, HUD, scoring and the
// ?shot= states used for screenshots. It wires together the modules in src/;
// it holds no drawing of the turkey, farmer or obstacles itself.
import { CONFIG, GROUND_Y, VIEW_HEIGHT, stageForDistance, stageIndexForDistance } from './config.js';
import { makeRng } from './rng.js';
import { SoundBank } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { Corn, Knife, Obstacle, Spawner } from './obstacles.js';
import { Particles, Popups, Scenery } from './world.js';

const SHOT_SEEDS = { title: 7, play: 7, chase: 11, end: 7, escaped: 7 };

class GobbleRun {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.viewWidth = 960;
    this.scale = 1;
    this.state = 'title';
    this.time = 0;
    this.lastNow = 0;
    this.paused = false;
    this.shakeTimer = 0;
    this.bestScore = 0;

    const params = new URLSearchParams(window.location.search);
    this.shotMode = params.get('shot');
    const seed = Number.parseInt(params.get('seed') || '', 10);
    this.rng = makeRng(Number.isFinite(seed) ? seed : 7);

    this.sound = new SoundBank();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.scenery = new Scenery(this.rng, 960);
    this.particles = new Particles();
    this.popups = new Popups();
    this.spawner = new Spawner(this.rng);

    this.score = 0;
    this.distanceMetres = 0;
    this.speed = CONFIG.startSpeed;
    this.lives = CONFIG.startLives;
    this.cornCount = 0;
    this.stageIndex = 0;
    this.obstacles = [];
    this.knives = [];
    this.corns = [];
    this.godMode = false;
    this.endAt = 0;
    this.buttons = [];
    this.shotFrozen = false;

    this.keys = new Set();
    this.pointerX = null;
    this.pointerOver = false;
    this.pointerMoved = false;

    this.resize();
    this.bindInput();
    this.applyShotMode();
    window.requestAnimationFrame((now) => this.frame(now));
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.max(320, width);
    this.canvas.height = Math.max(240, height);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.scale = this.canvas.height / VIEW_HEIGHT;
    this.viewWidth = this.canvas.width / this.scale;
    this.scenery.viewWidth = this.viewWidth;
  }

  bindInput() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.sound.ensure();
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        event.preventDefault();
        this.pressJump();
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.pressSlide();
      if (event.code === 'Enter') this.pressConfirm();
      if (event.code === 'KeyR') this.pressRestart();
      if (event.code === 'KeyM') {
        const muted = this.sound.toggleMute();
        this.popups.add(muted ? 'SOUND OFF' : 'SOUND ON', this.viewWidth / 2, 120, '#ffffff', false);
      }
      if (event.code === 'KeyP' || event.code === 'Escape') {
        if (this.state === 'play') this.paused = !this.paused;
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    this.canvas.addEventListener('pointermove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerX = (event.clientX - rect.left) / this.scale;
      this.pointerOver = true;
      this.pointerMoved = true;
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.pointerOver = false;
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      this.sound.ensure();
      const rect = this.canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / this.scale;
      const y = (event.clientY - rect.top) / this.scale;
      this.pointerX = x;
      this.pointerOver = true;
      this.pointerMoved = true;
      this.clickAt(x, y);
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.lastNow = 0;
    });
  }

  // -- state transitions -------------------------------------------------

  startRun() {
    this.state = 'play';
    this.paused = false;
    this.score = 0;
    this.distanceMetres = 0;
    this.speed = CONFIG.startSpeed;
    this.lives = CONFIG.startLives;
    this.cornCount = 0;
    this.stageIndex = 0;
    this.obstacles = [];
    this.knives = [];
    this.corns = [];
    this.turkey.reset();
    this.farmer.reset(CONFIG.farmerGapStart);
    this.particles.reset();
    this.popups.reset();
    this.spawner.reset();
    this.shakeTimer = 0;
    this.sound.gobble();
  }

  endRun(caught) {
    this.state = caught ? 'caught' : 'escaped';
    this.endAt = this.time;
    this.popups.reset();
    if (this.score > this.bestScore) this.bestScore = this.score;
    if (caught) this.sound.caught();
    else this.sound.escaped();
  }

  pressJump() {
    if (this.state === 'title') {
      this.startRun();
      return;
    }
    if (this.state === 'play' && !this.paused) {
      if (this.turkey.jump()) this.sound.jump();
    }
  }

  pressSlide() {
    if (this.state === 'play' && !this.paused) this.turkey.slide();
  }

  pressConfirm() {
    if (this.state === 'title') this.startRun();
    else if (this.state === 'caught' || this.state === 'escaped') this.startRun();
  }

  pressRestart() {
    if (this.state === 'caught' || this.state === 'escaped' || this.state === 'play') this.startRun();
  }

  clickAt(x, y) {
    for (const button of this.buttons) {
      if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
        if (button.action === 'start') this.startRun();
        return;
      }
    }
    if (this.state === 'title') {
      this.startRun();
      return;
    }
    if (this.state === 'play' && !this.paused) {
      if (this.turkey.jump()) this.sound.jump();
      return;
    }
    if ((this.state === 'caught' || this.state === 'escaped') && this.time - this.endAt > 0.5) {
      this.startRun();
    }
  }

  // -- screenshots ---------------------------------------------------------

  applyShotMode() {
    if (!this.shotMode) return;
    const seed = SHOT_SEEDS[this.shotMode] || 7;
    this.rng = makeRng(seed);
    this.scenery = new Scenery(this.rng, this.viewWidth);
    this.spawner = new Spawner(this.rng);
    if (this.shotMode === 'title') {
      this.state = 'title';
      return;
    }
    if (this.shotMode === 'play' || this.shotMode === 'chase') {
      this.startRun();
      this.godMode = true;
      this.simulateSeconds(7);
      this.godMode = false;
      if (this.shotMode === 'play') {
        // A corn arc in view ahead of the turkey, so the cover shows a pickup.
        const arcBase = this.turkey.x + 190;
        for (let i = 0; i < 4; i++) {
          const arc = Math.sin((i / 3) * Math.PI);
          this.corns.push(new Corn(arcBase + i * 44, GROUND_Y - 80 - arc * 60));
        }
      }
      if (this.shotMode === 'chase') {
        this.lives = 1;
        this.farmer.gap = 0.16;
        this.farmer.lurch = 0.8;
        const knife = new Knife(this.turkey.x + 46, this.rng);
        knife.y = 130;
        this.knives.push(knife);
        this.nearMissBonus = CONFIG.nearMissPoints;
        this.popups.reset();
        this.popups.add('CLOSE! +50', this.turkey.x + 40, this.turkey.y - 130, '#ffd94d', true);
      }
      // Freeze the staged frame: no live update runs after the screenshot
      // state is set, so the capture is the same every time.
      this.shotFrozen = true;
      return;
    }
    if (this.shotMode === 'end') {
      this.startRun();
      this.score = 1840;
      this.bestScore = 1840;
      this.distanceMetres = 612;
      this.cornCount = 14;
      this.lives = 0;
      this.farmer.gap = 0;
      this.state = 'caught';
      this.endAt = 0;
      return;
    }
    if (this.shotMode === 'escaped') {
      this.startRun();
      this.score = 3420;
      this.bestScore = 3420;
      this.distanceMetres = CONFIG.escapeDistanceMetres;
      this.cornCount = 31;
      this.lives = 2;
      this.state = 'escaped';
      this.endAt = 0;
    }
  }

  // Deterministic autopilot: used only to stage ?shot=play / ?shot=chase.
  simulateSeconds(seconds) {
    const steps = Math.round(seconds * 60);
    for (let step = 0; step < steps; step++) {
      const obstacle = this.obstacles.find((o) => o.right > this.turkey.leftX - 10 && o.left < this.turkey.x + 260);
      if (obstacle && obstacle.left - this.turkey.rightX < 210 && this.turkey.onGround) {
        this.turkey.jump();
      }
      // Jump for a high corn arc, too: the screenshots should show corn being grabbed.
      const highCorn = this.corns.find((c) => !c.taken && c.x > this.turkey.x && c.x < this.turkey.x + 170 && c.y < GROUND_Y - 110);
      if (highCorn && this.turkey.onGround) {
        this.turkey.jump();
      }
      const corn = this.corns.find((c) => !c.taken && c.x > this.turkey.x);
      if (corn) {
        const direction = corn.x > this.turkey.x + 12 ? 1 : corn.x < this.turkey.x - 12 ? -1 : 0;
        this.turkey.move(direction, 1 / 60);
      }
      this.update(1 / 60);
    }
  }

  // -- update ---------------------------------------------------------------

  frame(now) {
    window.requestAnimationFrame((next) => this.frame(next));
    if (!this.lastNow) this.lastNow = now;
    const dt = Math.min(0.033, (now - this.lastNow) / 1000);
    this.lastNow = now;
    this.time += dt;
    if (!this.paused) this.update(dt);
    this.draw();
  }

  update(dt) {
    if (this.shotFrozen) return;
    this.scenery.update(dt, this.state === 'play' ? this.speed : 30, this.distanceMetres);
    this.particles.update(dt);
    this.popups.update(dt);
    if (this.state !== 'play') return;

    this.speed = Math.min(CONFIG.maxSpeed, CONFIG.startSpeed + this.distanceMetres * CONFIG.speedPerMetre);
    this.distanceMetres += this.speed * dt * CONFIG.metresPerPixel;
    this.score = Math.floor(this.distanceMetres) + this.cornCount * CONFIG.cornPoints + this.nearMissBonus;

    const nextStage = stageIndexForDistance(this.distanceMetres);
    if (nextStage !== this.stageIndex) {
      this.stageIndex = nextStage;
      this.popups.add(stageForDistance(this.distanceMetres).label, this.viewWidth / 2, 150, '#ffd94d', true);
      this.sound.stageUp();
    }

    // Steering: keyboard first, then the mouse.
    let direction = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) direction -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) direction += 1;
    if (direction !== 0) {
      this.turkey.move(direction, dt);
    } else if (this.pointerMoved && this.pointerOver && this.pointerX !== null) {
      const delta = this.pointerX - this.turkey.x;
      if (Math.abs(delta) > 14) this.turkey.move(Math.sign(delta), dt);
    }

    this.turkey.update(dt, this.speed);
    this.farmer.update(dt, CONFIG.farmerGapDrift);
    if (this.farmer.caught && !this.godMode) {
      this.endRun(true);
      return;
    }

    this.spawner.update(this.distanceMetres, this.viewWidth, this.obstacles, this.knives, this.corns);

    if (Math.random() < dt * 2.2 && this.turkey.onGround) {
      this.particles.dust(this.turkey.x - 30, GROUND_Y);
    }

    for (const obstacle of this.obstacles) obstacle.update(dt, this.speed);
    for (const knife of this.knives) {
      knife.moveWithWorld(dt, this.speed);
      knife.update(dt);
    }
    for (const corn of this.corns) corn.update(dt, this.speed);

    if (!this.godMode) this.checkCollisions();
    this.checkNearMisses();
    this.checkCorn();

    this.obstacles = this.obstacles.filter((o) => !o.offScreen);
    this.knives = this.knives.filter((k) => !k.offScreen && !k.done);
    this.corns = this.corns.filter((c) => !c.offScreen && !c.taken);

    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.distanceMetres >= CONFIG.escapeDistanceMetres) this.endRun(false);
  }

  get nearMissBonus() {
    return this._nearMissBonus || 0;
  }

  set nearMissBonus(value) {
    this._nearMissBonus = value;
  }

  checkCollisions() {
    for (const obstacle of this.obstacles) {
      if (obstacle.hitsTurkey(this.turkey)) {
        obstacle.passed = true;
        this.loseLife(obstacle.x, this.turkey.y - 40);
        if (this.state !== 'play') return;
      }
    }
    for (const knife of this.knives) {
      if (knife.hitsTurkey(this.turkey)) {
        this.loseLife(knife.x, this.turkey.y - 40);
        if (this.state !== 'play') return;
      }
    }
  }

  loseLife(x, y) {
    this.lives -= 1;
    this.turkey.invulnerableTimer = CONFIG.invulnerableSeconds;
    this.farmer.hit();
    this.shakeTimer = 0.35;
    this.particles.burst(x, y, 14, '#8b5a2b', 260);
    this.particles.burst(x, y, 8, '#c0392b', 200);
    this.popups.add('OUCH!', x, y - 30, '#ff6b4a', false);
    this.sound.hit();
    if (this.lives <= 0) this.endRun(true);
  }

  checkNearMisses() {
    for (const obstacle of this.obstacles) {
      if (!obstacle.passed && obstacle.right < this.turkey.leftX) {
        obstacle.passed = true;
      }
      if (!obstacle.nearMissed && obstacle.right < this.turkey.leftX + 6 && obstacle.right > this.turkey.leftX - 60) {
        const gap = this.turkey.topY - obstacle.top;
        if (this.turkey.airborne && gap > -14 && gap < 46) {
          obstacle.nearMissed = true;
          this.nearMissBonus = this.nearMissBonus + CONFIG.nearMissPoints;
          this.farmer.nearMiss();
          this.popups.add(`CLOSE! +${CONFIG.nearMissPoints}`, this.turkey.x + 30, this.turkey.y - 120, '#ffd94d', false);
          this.sound.nearMiss();
        }
      }
    }
  }

  checkCorn() {
    for (const corn of this.corns) {
      if (corn.collects(this.turkey)) {
        corn.taken = true;
        this.cornCount += 1;
        this.farmer.cornBonus();
        this.particles.burst(corn.x, corn.y, 8, '#f5c542', 150);
        this.popups.add(`+${CONFIG.cornPoints}`, corn.x, corn.y - 24, '#ffe27a', false);
        this.sound.pickup();
      }
    }
  }

  // -- drawing ---------------------------------------------------------------

  draw() {
    const ctx = this.ctx;
    const stage = stageForDistance(this.distanceMetres);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * this.shakeTimer, (Math.random() - 0.5) * 8 * this.shakeTimer);
    }

    this.scenery.drawSky(ctx, stage, this.time);
    this.scenery.drawHills(ctx, stage, this.distanceMetres);
    this.scenery.drawBarn(ctx, stage, this.distanceMetres, this.stageIndex);
    this.scenery.drawGround(ctx, stage, this.distanceMetres);

    for (const corn of this.corns) corn.draw(ctx);
    for (const obstacle of this.obstacles) obstacle.draw(ctx, this.time);
    for (const knife of this.knives) knife.draw(ctx, this.time);
    this.farmer.draw(ctx, this.turkey.x, this.time);
    if (this.state !== 'title') this.turkey.draw(ctx, this.time);
    this.particles.draw(ctx);
    this.popups.draw(ctx);

    if (this.state === 'play') this.drawHud(ctx, stage);
    if (this.state === 'title') this.drawTitle(ctx);
    if (this.state === 'caught') this.drawEnd(ctx, true);
    if (this.state === 'escaped') this.drawEnd(ctx, false);
    if (this.paused && this.state === 'play') this.drawPaused(ctx);
  }

  drawHud(ctx, stage) {
    this.buttons = [];
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Score block
    ctx.font = 'bold 26px Georgia, serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(60,30,5,0.8)';
    ctx.strokeText(`SCORE ${this.score}`, 16, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SCORE ${this.score}`, 16, 36);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.strokeText(`${Math.floor(this.distanceMetres)}m  •  ${stage.label.toUpperCase()}`, 16, 60);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`${Math.floor(this.distanceMetres)}m  •  ${stage.label.toUpperCase()}`, 16, 60);
    // Farmer bar, centred
    const barWidth = 170;
    const barX = this.viewWidth / 2 - barWidth / 2;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeText('FARMER', this.viewWidth / 2, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FARMER', this.viewWidth / 2, 22);
    ctx.fillStyle = 'rgba(60,30,5,0.65)';
    ctx.fillRect(barX, 28, barWidth, 12);
    const gapColor = this.farmer.gap > 0.45 ? '#7bc043' : this.farmer.gap > 0.22 ? '#f5a623' : '#e74c3c';
    ctx.fillStyle = gapColor;
    ctx.fillRect(barX, 28, barWidth * this.farmer.gap, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, 28, barWidth, 12);
    // Lives and corn, right side
    ctx.textAlign = 'right';
    this.drawHearts(ctx, this.viewWidth - 16, 30);
    ctx.font = 'bold 16px Georgia, serif';
    ctx.strokeStyle = 'rgba(60,30,5,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeText(`CORN x${this.cornCount}`, this.viewWidth - 16, 62);
    ctx.fillStyle = '#ffe27a';
    ctx.fillText(`CORN x${this.cornCount}`, this.viewWidth - 16, 62);
    // Escape progress, bottom
    const progress = Math.min(1, this.distanceMetres / CONFIG.escapeDistanceMetres);
    ctx.fillStyle = 'rgba(60,30,5,0.55)';
    ctx.fillRect(16, VIEW_HEIGHT - 22, this.viewWidth - 32, 8);
    ctx.fillStyle = '#7bc043';
    ctx.fillRect(16, VIEW_HEIGHT - 22, (this.viewWidth - 32) * progress, 8);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('ESCAPE — reach the forest at 1200m', 16, VIEW_HEIGHT - 28);
    ctx.restore();
  }

  drawHearts(ctx, rightX, y) {
    for (let i = 0; i < CONFIG.startLives; i++) {
      const x = rightX - i * 30;
      const filled = i < this.lives;
      ctx.save();
      ctx.translate(x - 10, y - 8);
      ctx.fillStyle = filled ? '#e74c3c' : 'rgba(255,255,255,0.35)';
      ctx.strokeStyle = 'rgba(60,30,5,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-12, -4, -7, -12, 0, -5);
      ctx.bezierCurveTo(7, -12, 12, -4, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTitle(ctx) {
    this.buttons = [];
    ctx.save();
    // Warm overlay so the text reads over the farm scene.
    ctx.fillStyle = 'rgba(40,20,5,0.42)';
    ctx.fillRect(0, 0, this.viewWidth, VIEW_HEIGHT);
    // The turkey, front and centre, with the farmer lurking behind.
    this.turkey.x = this.viewWidth / 2 - 30;
    this.turkey.y = GROUND_Y;
    this.turkey.draw(ctx, this.time);
    this.farmer.gap = 0.85;
    this.farmer.draw(ctx, this.turkey.x, this.time);

    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#5a2d0c';
    ctx.strokeText('GOBBLE RUN', this.viewWidth / 2, 108);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('GOBBLE RUN', this.viewWidth / 2, 108);
    ctx.font = 'italic bold 24px Georgia, serif';
    ctx.lineWidth = 5;
    ctx.strokeText("A Turkey's Great Escape", this.viewWidth / 2, 144);
    ctx.fillStyle = '#ffffff';
    ctx.fillText("A Turkey's Great Escape", this.viewWidth / 2, 144);
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Thanksgiving is coming. The farmer is behind you, the oven is hot,', this.viewWidth / 2, 178);
    ctx.fillText('and the carving knife is falling. Run 1200m to the forest — or be dinner.', this.viewWidth / 2, 202);

    // Start button
    const button = { x: this.viewWidth / 2 - 150, y: 232, w: 300, h: 56, action: 'start' };
    this.buttons.push(button);
    const pulse = 1 + Math.sin(this.time * 4) * 0.03;
    ctx.save();
    ctx.translate(this.viewWidth / 2, 260);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#c0392b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-150, -28, 300, 56, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('START THE ESCAPE', 0, 8);
    ctx.restore();

    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Move:  A / D  or  Arrow keys  or  Mouse      Jump:  Space / Click', this.viewWidth / 2, 326);
    ctx.fillText('Slide under the blade:  S  or  Down      Mute:  M      Pause:  P', this.viewWidth / 2, 350);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('Dodge the oven and the falling knives  •  Grab corn for points  •  Near misses push the farmer back', this.viewWidth / 2, 384);
    if (this.bestScore > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`Best escape so far: ${this.bestScore} points`, this.viewWidth / 2, 414);
    }
    ctx.restore();
  }

  drawEnd(ctx, caught) {
    this.buttons = [];
    ctx.save();
    ctx.fillStyle = caught ? 'rgba(60,10,5,0.55)' : 'rgba(10,50,15,0.5)';
    ctx.fillRect(0, 0, this.viewWidth, VIEW_HEIGHT);
    const panelX = this.viewWidth / 2 - 260;
    const panelY = 92;
    ctx.fillStyle = 'rgba(255,248,230,0.96)';
    ctx.strokeStyle = '#5a2d0c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, 520, 330, 16);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillStyle = caught ? '#c0392b' : '#2e7d32';
    ctx.fillText(caught ? 'CAUGHT!' : 'ESCAPED!', this.viewWidth / 2, panelY + 66);
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = '#5a2d0c';
    ctx.fillText(
      caught ? 'The farmer got you. Thanksgiving dinner it is...' : 'You made it to the forest — no dinner today!',
      this.viewWidth / 2,
      panelY + 100,
    );
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'left';
    const rows = [
      ['Score', `${this.score}`],
      ['Distance', `${Math.floor(this.distanceMetres)}m / ${CONFIG.escapeDistanceMetres}m`],
      ['Corn grabbed', `${this.cornCount}`],
      ['Best score', `${this.bestScore}`],
    ];
    rows.forEach((row, index) => {
      const y = panelY + 150 + index * 34;
      ctx.fillStyle = '#5a2d0c';
      ctx.fillText(row[0], panelX + 48, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#1c1c1c';
      ctx.fillText(row[1], panelX + 472, y);
      ctx.textAlign = 'left';
    });
    const button = { x: this.viewWidth / 2 - 130, y: panelY + 258, w: 260, h: 48, action: 'start' };
    this.buttons.push(button);
    ctx.fillStyle = '#c0392b';
    ctx.strokeStyle = '#5a2d0c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.w, button.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('RUN AGAIN', this.viewWidth / 2, button.y + 32);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#5a2d0c';
    ctx.fillText('Press R or click RUN AGAIN', this.viewWidth / 2, panelY + 322);
    ctx.restore();
  }

  drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,10,5,0.55)';
    ctx.fillRect(0, 0, this.viewWidth, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#5a2d0c';
    ctx.strokeText('PAUSED', this.viewWidth / 2, VIEW_HEIGHT / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', this.viewWidth / 2, VIEW_HEIGHT / 2);
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Press P to keep running', this.viewWidth / 2, VIEW_HEIGHT / 2 + 36);
    ctx.restore();
  }
}

const canvas = document.getElementById('game');
if (canvas) {
  // Hide the no-JS fallback note once the game boots.
  const fallback = document.getElementById('fallback');
  if (fallback) fallback.style.display = 'none';
  new GobbleRun(canvas);
}
