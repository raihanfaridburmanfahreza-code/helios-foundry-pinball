// Core pinball simulation constants, scoring rules, and original selectable table themes.

export const LOGICAL_WIDTH = 1024;
export const LOGICAL_HEIGHT = 640;

export const TABLE_WIDTH = 540;
export const TABLE_HEIGHT = 900;
export const PLAYFIELD_RIGHT = 484;
export const PLAYFIELD_CENTER_X = 245;

export const FRAME_STEP = 1 / 60;
export const PHYSICS_SUBSTEPS = 8;
export const SUBSTEP_DT = FRAME_STEP / PHYSICS_SUBSTEPS;

export const BALL_RADIUS = 12.5;
export const BALL_GRAVITY = 940;
export const BALL_DRAG = 0.09;
export const MAX_BALL_SPEED = 1780;
export const PLUNGER_MAX_SPEED = 1660;
export const PLUNGER_MIN_SPEED = 940;
export const PLUNGER_CHARGE_RATE = 1.18;

export const BALLS_PER_GAME = 3;
export const BALL_SAVE_DURATION = 13.0;
export const MULTIBALL_SAVE_DURATION = 15.0;
export const COMBO_WINDOW = 5.4;
export const MULTIPLIER_STEPS = [1, 2, 3, 4, 6, 8];

export const TILT_WARNING_LIMIT = 3;
export const TILT_DECAY_RATE = 0.24;
export const NUDGE_COOLDOWN = 0.24;

export const BEST_SCORE_STORAGE_KEY = 'helios_foundry_pinball_best_v1';

export const SCORES = {
  bumper: 3500,
  slingshot: 1250,
  rollover: 2500,
  rolloverSweep: 15000,
  dropTarget: 4000,
  dropBankClear: 22000,
  standupTarget: 3000,
  standupBankClear: 18000,
  spinnerTurn: 600,
  orbitLoop: 12000,
  rampBase: 16000,
  lockVault: 25000,
  multiballStart: 50000,
  jackpotBase: 100000,
  superJackpotBase: 250000,
  skillShot: 30000,
  kickbackSave: 5000,
};

export const TABLES = [
  {
    id: 'helios',
    name: 'HELIOS FOUNDRY',
    subtitle: 'ART-DECO SOLAR OBSERVATORY',
    rolloverLetters: ['S', 'U', 'N'],
    missionNames: {
      bumpers: 'SOLAR BUMPERS',
      drops: 'FOUNDRY BANK',
      ramps: 'SKY-BRIDGE RAMP',
      multiball: 'REACTOR MULTIBALL',
    },
    palette: {
      bgOuter: '#0b1020',
      woodDark: '#2c170f',
      woodMid: '#592e1b',
      woodHighlight: '#965732',
      brassDark: '#7a571f',
      brassMid: '#cfa048',
      brassBright: '#ffdf8c',
      deckTop: '#0d1834',
      deckMid: '#122249',
      deckBottom: '#0a142d',
      artGold: '#e7b44b',
      artCopper: '#c96f32',
      artTeal: '#1e7f98',
      bumperPrimary: '#ff4838',
      bumperSecondary: '#ffb830',
      bumperCore: '#38e8ff',
      rampLeft: '#3be8ff',
      rampRight: '#ffba38',
      dropColor: '#ff6d38',
      standupColor: '#3ef2a8',
      slingColor: '#ff9e2c',
      flipperBody: '#f7f1e1',
      flipperRubber: '#df382c',
      dmdPrimary: '#ff9d2e',
      dmdBright: '#ffe184',
      dmdDim: '#2d1709',
      dmdBg: '#0c0705',
      glassTint: 'rgba(130, 195, 255, 0.055)',
    },
    audioRootHz: 220,
    bumperKick: 760,
  },
  {
    id: 'abyssal',
    name: 'ABYSSAL REACTOR',
    subtitle: 'DEEP-SEA HYDRO TURBINE',
    rolloverLetters: ['S', 'E', 'A'],
    missionNames: {
      bumpers: 'TURBINE CORES',
      drops: 'PRESSURE VALVES',
      ramps: 'TRENCH CONDUIT',
      multiball: 'LEVIATHAN SURGE',
    },
    palette: {
      bgOuter: '#06121a',
      woodDark: '#12242c',
      woodMid: '#1d3c47',
      woodHighlight: '#3b7180',
      brassDark: '#3f6e78',
      brassMid: '#7bc6cf',
      brassBright: '#cdf8ff',
      deckTop: '#071d29',
      deckMid: '#0b2c3c',
      deckBottom: '#061722',
      artGold: '#4de4d4',
      artCopper: '#2c93ab',
      artTeal: '#1a6978',
      bumperPrimary: '#ff5d6c',
      bumperSecondary: '#3df5d8',
      bumperCore: '#ffd94a',
      rampLeft: '#3ff5d2',
      rampRight: '#ff7d57',
      dropColor: '#a6ff47',
      standupColor: '#ffbf3b',
      slingColor: '#3ef2d6',
      flipperBody: '#e8fbff',
      flipperRubber: '#ff5468',
      dmdPrimary: '#3cf0d0',
      dmdBright: '#c9fff6',
      dmdDim: '#082824',
      dmdBg: '#040d0e',
      glassTint: 'rgba(95, 240, 225, 0.055)',
    },
    audioRootHz: 196,
    bumperKick: 790,
  },
];
