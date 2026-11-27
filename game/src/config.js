// Gobble Run tuning: every number that decides how the escape feels.
// One clear job: constants and stage definitions. No logic lives here.

export const VIEW_HEIGHT = 540;
export const GROUND_Y = 472;

export const CONFIG = {
  // Player
  turkeyX: 220,
  turkeyMinX: 70,
  turkeyMaxX: 430,
  turkeyMoveSpeed: 340,
  jumpVelocity: -820,
  gravity: 2300,
  slideSeconds: 0.55,
  startLives: 3,
  invulnerableSeconds: 1.2,
  // Run
  startSpeed: 265,
  speedPerMetre: 0.16,
  maxSpeed: 540,
  metresPerPixel: 0.055,
  escapeDistanceMetres: 1200,
  // Farmer chase
  farmerGapStart: 0.72,
  farmerGapHitLoss: 0.30,
  farmerGapNearMissGain: 0.14,
  farmerGapCornGain: 0.02,
  farmerGapDrift: 0.012,
  // Scoring
  cornPoints: 25,
  nearMissPoints: 50,
  // Spawning
  firstObstacleAtMetres: 55,
  spawnGapMin: 300,
  spawnGapMax: 560,
  knifeFromMetres: 260,
  cornChance: 0.55,
};

// Stages the turkey runs through: farmyard -> golden field -> farmhouse kitchen.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    fromMetres: 0,
    skyTop: '#7ec8ee',
    skyBottom: '#fde9b8',
    sun: '#ffd94d',
    hill: '#7fae4c',
    hillFar: '#a5c97a',
    ground: '#b98a4e',
    groundDark: '#9a6f38',
    accent: '#e2703a',
    label: 'Stage 1 — The Farmyard',
  },
  {
    name: 'THE GOLDEN FIELD',
    fromMetres: 400,
    skyTop: '#f7a54d',
    skyBottom: '#ffe3a1',
    sun: '#ff8c42',
    hill: '#c98a3d',
    hillFar: '#e0aa5e',
    ground: '#c99a4a',
    groundDark: '#a87c33',
    accent: '#b34724',
    label: 'Stage 2 — The Golden Field',
  },
  {
    name: 'THE FARMHOUSE KITCHEN',
    fromMetres: 800,
    skyTop: '#8a5a3b',
    skyBottom: '#d9a066',
    sun: '#ffe9b0',
    hill: '#6e4a2f',
    hillFar: '#8a6242',
    ground: '#a8763e',
    groundDark: '#7d5a2e',
    accent: '#c0392b',
    label: 'Stage 3 — The Farmhouse Kitchen',
  },
];

export function stageForDistance(metres) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (metres >= candidate.fromMetres) stage = candidate;
  }
  return stage;
}

export function stageIndexForDistance(metres) {
  return STAGES.indexOf(stageForDistance(metres));
}
