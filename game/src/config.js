export const PALETTE = {
  zenith: 0x16223e,
  midSky: 0x623b5e,
  horizon: 0xf08c4b,
  sunGlow: 0xffe29a,
  fog: 0xd97b4a,
  seaDeep: 0x15344d,
  seaShallow: 0x266576,
  sand: 0xd7b377,
  grass: 0x456e43,
  rock: 0x5c5358,
  peak: 0x92827c,
  ivory: 0xf2ead9,
  cobalt: 0x224c85,
  amber: 0xf59e28,
  cyanGlow: 0x5be6d8,
  emeraldGlow: 0x5ae68a,
  crimsonGlow: 0xff4d4d,
};

export const RUNWAY = {
  centerX: -1200,
  centerZ: 0,
  elevation: 4.5,
  length: 540,
  width: 34,
  headingDeg: 90,
  spawnX: -1410,
  spawnZ: 0,
};

export const LIGHTHOUSE_POS = {
  x: 1580,
  z: -820,
  radius: 170,
};

export const ISLANDS = [
  { name: 'Solstice Airfield', x: -1200, z: 0, rx: 430, rz: 220, height: 14, flatRunway: true, seed: 11 },
  { name: 'Amber Spire', x: -180, z: -640, rx: 330, rz: 290, height: 195, seed: 23 },
  { name: 'Twin Gate North', x: 520, z: 240, rx: 360, rz: 280, height: 220, seed: 37 },
  { name: 'Twin Gate South', x: 640, z: 760, rx: 310, rz: 260, height: 185, seed: 41 },
  { name: 'Caldera Crown', x: 1420, z: 360, rx: 520, rz: 450, height: 325, crater: true, seed: 53 },
  { name: 'Beacon Reef', x: 1580, z: -820, rx: 220, rz: 195, height: 48, lighthouse: true, seed: 67 },
  { name: 'Crescent Atoll', x: 2450, z: -260, rx: 460, rz: 360, height: 165, seed: 79 },
  { name: 'Outer Ridge', x: 2680, z: 980, rx: 490, rz: 390, height: 260, seed: 97 },
  { name: 'West Sentinel', x: -2150, z: 680, rx: 340, rz: 310, height: 170, seed: 109 },
];

export const PHYSICS = {
  gravity: 9.81,
  mass: 920,
  maxThrust: 5800,
  idleThrust: 420,
  minSpeed: 0,
  maxSpeed: 106,
  stallSpeedClean: 24,
  stallSpeedFlaps: 19,
  safeTouchdownFpm: 420,
  hardTouchdownFpm: 680,
  fuelBurnBase: 0.22,
  fuelBurnThrottle: 0.88,
  pitchRate: 1.55,
  rollRate: 2.35,
  yawRate: 0.85,
};

export const SORTIES = [
  {
    id: 'slalom',
    code: 'SORTIE 01',
    name: 'RING SLALOM',
    subtitle: 'Thread 6 archipelago rings & return to Runway 27',
    windKnots: 4,
    windDirDeg: 340,
    startFuel: 100,
    ringFuelBonus: 8,
    rings: [
      { x: -640, y: 78, z: -120, heading: 76, radius: 30, label: 'GATE 1' },
      { x: -160, y: 128, z: -420, heading: 62, radius: 29, label: 'SPIRE PASS' },
      { x: 460, y: 118, z: 120, heading: 114, radius: 28, label: 'TWIN GAP' },
      { x: 1180, y: 165, z: 320, heading: 78, radius: 28, label: 'CALDERA RIM' },
      { x: 1480, y: 108, z: -480, heading: 330, radius: 29, label: 'BEACON TURN' },
      { x: -240, y: 92, z: 60, heading: 268, radius: 32, label: 'FINAL ALIGN' },
    ],
  },
  {
    id: 'lighthouse',
    code: 'SORTIE 02',
    name: 'LIGHTHOUSE RUN',
    subtitle: 'Conserve fuel, buzz the beacon & drop supply crate [G]',
    windKnots: 8,
    windDirDeg: 25,
    startFuel: 76,
    ringFuelBonus: 12,
    rings: [
      { x: -580, y: 84, z: -180, heading: 68, radius: 30, label: 'DEPARTURE' },
      { x: 260, y: 98, z: -520, heading: 72, radius: 28, label: 'NORTH CHANNEL' },
      { x: 1160, y: 88, z: -760, heading: 84, radius: 28, label: 'REEF APPROACH' },
      { x: 1580, y: 84, z: -820, heading: 145, radius: 34, label: 'LIGHTHOUSE BUZZ' },
      { x: 1980, y: 132, z: -220, heading: 215, radius: 29, label: 'ATOLL SWEEP' },
      { x: 340, y: 112, z: 220, heading: 260, radius: 30, label: 'HOME VECTOR' },
      { x: -320, y: 74, z: 30, heading: 270, radius: 32, label: 'RWY 27 FINAL' },
    ],
  },
  {
    id: 'crosswind',
    code: 'SORTIE 03',
    name: 'CROSSWIND APPROACH',
    subtitle: 'Hold crab angle in 16 kt crosswind onto Runway 09',
    windKnots: 16,
    windDirDeg: 185,
    startFuel: 88,
    ringFuelBonus: 6,
    airborneStart: { x: -2420, y: 185, z: -240, headingDeg: 96, speed: 56, throttle: 0.62 },
    rings: [
      { x: -2040, y: 142, z: -120, heading: 95, radius: 30, label: 'OUTER MARKER' },
      { x: -1780, y: 92, z: -38, heading: 92, radius: 28, label: 'GLIDE GATE' },
      { x: -1580, y: 46, z: -8, heading: 90, radius: 26, label: 'SHORT FINAL' },
    ],
  },
];

export const M_TO_FT = 3.28084;
export const MS_TO_KT = 1.94384;
export const MS_TO_FPM = 196.8504;
