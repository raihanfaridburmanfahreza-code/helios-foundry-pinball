// Core 480Hz simulation constants, BANK vs SURGE risk-reward parameters, 3D camera presets,
// and dynamic 3D lighting palettes (Classic Molten Gold, Overdrive Lava, Multiball Cyan/Magenta).

export const LOGICAL_WIDTH = 1024;
export const LOGICAL_HEIGHT = 640;

export const TABLE_WIDTH = 540;
export const TABLE_HEIGHT = 900;
export const PLAYFIELD_RIGHT = 484;
export const PLAYFIELD_CENTER_X = 245;
export const WORLD_SCALE = 0.025;

export const FRAME_STEP = 1 / 60;
export const PHYSICS_SUBSTEPS = 8; // 8 * 60Hz = 480Hz swept-CCD stepping
export const SUBSTEP_DT = FRAME_STEP / PHYSICS_SUBSTEPS;

export const BALL_RADIUS = 13.0;
export const BALL_GRAVITY = 945;
export const BALL_DRAG = 0.085;
export const MAX_BALL_SPEED = 1820;
export const PLUNGER_MIN_SPEED = 960;
export const PLUNGER_MAX_SPEED = 1720;
export const PLUNGER_CHARGE_RATE = 1.22;

export const BALLS_PER_GAME = 3;
export const BALL_SAVE_DURATION = 13.0;
export const MULTIBALL_SAVE_DURATION = 16.0;
export const COMBO_WINDOW = 5.6;
export const MULTIPLIER_STEPS = [1, 2, 3, 4, 6, 8];

export const TILT_WARNING_LIMIT = 3;
export const TILT_DECAY_RATE = 0.22;
export const NUDGE_COOLDOWN = 0.24;

export const HEAT_OVERDRIVE_THRESHOLD = 0.70;
export const HEAT_MAX = 1.0;
export const HEAT_COOL_RATE = 0.018;

export const BEST_SCORE_KEY = 'helios_foundry_3d_best_v2';
export const HOF_STORAGE_KEY = 'helios_foundry_3d_hof_v2';

export const SCORES = {
  bumper: 4000,
  slingshot: 1500,
  rollover: 2500,
  rolloverSweep: 16000,
  dropTarget: 4500,
  dropBankClear: 25000,
  standupTarget: 3500,
  standupBankClear: 20000,
  spinnerTurn: 700,
  orbitLoop: 14000,
  rampBase: 18000,
  lockVault: 28000,
  multiballStart: 60000,
  jackpotBase: 120000,
  superJackpotBase: 280000,
  skillShot: 35000,
  kickbackSave: 6000,
};

// Tuned 3D camera presets framing full backbox + unobstructed playfield between 182px HUD wings
export const CAMERA_PRESETS = [
  {
    id: 'arcade',
    label: 'CAM 3D',
    subtitle: 'FULL ARCADE',
    fov: 40,
    pos: [0.0, 23.4, 27.6],
    lookAt: [0.0, 2.35, -1.6],
  },
  {
    id: 'three_quarter',
    label: 'CAM 3/4',
    subtitle: 'DRAMATIC ANGLE',
    fov: 38,
    pos: [8.8, 17.6, 23.4],
    lookAt: [0.45, 2.0, -1.5],
  },
  {
    id: 'hero',
    label: 'CAM HERO',
    subtitle: 'LOW MULTIBALL',
    fov: 44,
    pos: [-2.7, 10.8, 21.6],
    lookAt: [0.0, 1.9, -3.5],
  },
];

export const LIGHTING_MODES = {
  classic: {
    id: 'classic',
    label: 'CLASSIC FORGE',
    bgHex: 0x050914,
    fogHex: 0x060b18,
    hemiSky: 0xd8e4ff,
    hemiGround: 0x081a24,
    hemiInt: 0.34,
    keyColor: 0xffe0a0,
    keyInt: 1.75,
    rimColor: 0x1ce8c0,
    rimInt: 1.35,
    accentColor: 0xffb838,
    accentInt: 1.25,
    bumperColors: [0xff2c42, 0xffaa16, 0x00e5ff],
    rampLeft: 0x1eeeff,
    rampRight: 0xffbc38,
    railGlow: 0x26e8b8,
    dmdPrimary: '#ffae38',
    dmdBright: '#ffe994',
    hudAccent: '#ffbd45',
    hudSecondary: '#2be8c8',
  },
  overdrive: {
    id: 'overdrive',
    label: 'OVERDRIVE HEAT',
    bgHex: 0x120605,
    fogHex: 0x160806,
    hemiSky: 0xffb066,
    hemiGround: 0x2a0a04,
    hemiInt: 0.38,
    keyColor: 0xff8a36,
    keyInt: 2.05,
    rimColor: 0xff3614,
    rimInt: 1.85,
    accentColor: 0xffc438,
    accentInt: 1.55,
    bumperColors: [0xff2e14, 0xff8c14, 0xffde38],
    rampLeft: 0xff6a1e,
    rampRight: 0xffcf3c,
    railGlow: 0xff5a18,
    dmdPrimary: '#ff6e24',
    dmdBright: '#ffe074',
    hudAccent: '#ff7026',
    hudSecondary: '#ffd24c',
  },
  multiball: {
    id: 'multiball',
    label: '3-BALL MULTIBALL',
    bgHex: 0x060516,
    fogHex: 0x09061d,
    hemiSky: 0x70f4ff,
    hemiGround: 0x2c0834,
    hemiInt: 0.42,
    keyColor: 0x7cf4ff,
    keyInt: 1.95,
    rimColor: 0xff24cc,
    rimInt: 2.05,
    accentColor: 0x00f0ff,
    accentInt: 1.65,
    bumperColors: [0xff24c4, 0x00f0ff, 0xffe048],
    rampLeft: 0x00f0ff,
    rampRight: 0xff32cc,
    railGlow: 0x00f0ff,
    dmdPrimary: '#2cf2ff',
    dmdBright: '#ff78ee',
    hudAccent: '#2cf2ff',
    hudSecondary: '#ff4ad8',
  },
};
