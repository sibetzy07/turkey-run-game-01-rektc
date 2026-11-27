// Gobble Run sounds: every effect is synthesized with WebAudio, no audio files.
// One clear job: the SoundBank and nothing else.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    } catch (error) {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(frequency, seconds, type, slideTo) {
    if (!this.context || this.muted || !this.master) return;
    try {
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type || 'sine';
      oscillator.frequency.setValueAtTime(frequency, now);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + seconds);
      gain.gain.setValueAtTime(0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + seconds + 0.02);
    } catch (error) {
      // Sound is garnish; a failure must never break the game.
    }
  }

  gobble() {
    // Two quick descending clucks, like a nervous turkey.
    this.tone(420, 0.09, 'square', 240);
    window.setTimeout(() => this.tone(360, 0.11, 'square', 200), 90);
  }

  jump() {
    this.tone(300, 0.16, 'sine', 620);
  }

  pickup() {
    this.tone(880, 0.09, 'sine', 1320);
  }

  nearMiss() {
    this.tone(1200, 0.08, 'triangle', 1800);
    window.setTimeout(() => this.tone(1500, 0.08, 'triangle', 2100), 70);
  }

  hit() {
    this.tone(220, 0.28, 'sawtooth', 70);
  }

  caught() {
    this.tone(392, 0.22, 'triangle', 370);
    window.setTimeout(() => this.tone(311, 0.22, 'triangle', 290), 200);
    window.setTimeout(() => this.tone(233, 0.5, 'triangle', 180), 400);
  }

  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((note, index) => {
      window.setTimeout(() => this.tone(note, 0.22, 'triangle'), index * 130);
    });
  }

  stageUp() {
    this.tone(660, 0.12, 'triangle', 880);
    window.setTimeout(() => this.tone(880, 0.16, 'triangle', 1100), 110);
  }
}
