// Core 480Hz simulation constants, BANK vs SURGE risk-reward, MAG-POST drain shield,
// persistent Foundry Workshop upgrades, 5 full-bleed/macro 3D cameras, and HDR lighting modes.

export const LOGICAL_WIDTH = 1024;
export const LOGICAL_HEIGHT = 640;

export const TABLE_WIDTH = 540;
export const TABLE_HEIGHT = 900;
export const PLAYFIELD_RIGHT = 484;
export const PLAYFIELD_CENTER_X = 245;
export const WORLD_SCALE = 0.025;
export const WORLD_SCALE_X = 0.0302;
export const WORLD_SCALE_Y = 0.0265;
export const WORLD_SCALE_Z = 0.0242;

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
export const POST_DURATION = 11.0;
export const POST_COOLDOWN = 6.0;
export const COMBO_WINDOW = 5.6;
export const MULTIPLIER_STEPS = [1, 2, 3, 4, 6, 8];

export const TILT_WARNING_LIMIT = 3;
export const TILT_DECAY_RATE = 0.22;
export const NUDGE_COOLDOWN = 0.24;

export const HEAT_OVERDRIVE_THRESHOLD = 0.70;
export const HEAT_MAX = 1.0;
export const HEAT_COOL_RATE = 0.018;

export const BEST_SCORE_KEY = 'helios_foundry_3d_best_v5';
export const HOF_STORAGE_KEY = 'helios_foundry_3d_hof_v5';
export const WORKSHOP_STORAGE_KEY = 'helios_foundry_3d_workshop_v5';
export const BOSS_SHIELD_COUNT = 5;

export const WORKSHOP_UPGRADES = [
  { id: 'coils', name: 'OVERCLOCKED COILS', desc: '+12% Flipper Snap & Shot Power', cost: 3, accent: '#ffbf44' },
  { id: 'shield', name: 'THERMAL CORE SHIELD', desc: '+5s Ball Save & Slower Heat Cool', cost: 4, accent: '#ff7026' },
  { id: 'twin_arc', name: 'TWIN-ARC MULTIPLIER', desc: '+20% Ramp & Vault Bank Payouts', cost: 5, accent: '#2af0d4' },
  { id: 'mag_post', name: 'MAGNETIC POST ASSIST', desc: '+6s Center Post & -2s Cooldown', cost: 4, accent: '#38f6ff' },
];

export const SCORES = {
  bumper: 4000,
  slingshot: 1500,
  rollover: 2500,
  rolloverSweep: 18000,
  heliosComplete: 50000,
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
  postSave: 3500,
  bossShield: 35000,
  bossCoreHit: 50000,
  bossKillJackpot: 250000,
};

// 5 Interactive 3D Cameras: 3 Arcade Views + HUD-Free 0.4x Replay Boss Macro + HUD-Free Upper Deck Macro!
export const CAMERA_PRESETS = [
  {
    id: 'arcade',
    label: 'CAM 3D',
    subtitle: 'FULL ARCADE',
    fov: 48,
    pos: [0.0, 14.3, 21.1],
    lookAt: [0.0, 0.96, -1.30],
    macro: false,
  },
  {
    id: 'three_quarter',
    label: 'CAM 3/4',
    subtitle: 'DRAMATIC ANGLE',
    fov: 48,
    pos: [-5.6, 13.8, 21.4],
    lookAt: [-0.25, 0.88, -1.35],
    macro: false,
  },
  {
    id: 'hero',
    label: 'CAM HERO',
    subtitle: 'LOW MULTIBALL',
    fov: 51,
    pos: [1.7, 11.2, 20.5],
    lookAt: [0.0, 1.38, -2.35],
    macro: false,
  },
  {
    id: 'replay_boss',
    label: 'REPLAY',
    subtitle: '0.4X BOSS MACRO',
    fov: 41,
    pos: [-3.3, 12.8, 18.2],
    lookAt: [0.20, 0.00, 4.8],
    macro: true,
    replay: true,
  },
  {
    id: 'macro_upper',
    label: 'MACRO TOP',
    subtitle: 'UPPER DECK & TOYS',
    fov: 43,
    pos: [3.2, 8.2, 10.6],
    lookAt: [-0.05, 1.25, -4.4],
    macro: true,
  },
];

export const LIGHTING_MODES = {
  classic: {
    id: 'classic',
    label: 'CLASSIC FORGE',
    shortBadge: 'CLASSIC',
    bgHex: 0x040712,
    fogHex: 0x050916,
    hemiSky: 0x8aa8dc,
    hemiGround: 0x0d0905,
    hemiInt: 0.16,
    keyColor: 0xffdfa0,
    keyInt: 1.48,
    rimColor: 0x00e8d4,
    rimInt: 1.55,
    accentColor: 0xffa824,
    accentInt: 1.48,
    sconceColor: 0xff8c1c,
    bumperColors: [0xff2438, 0xff9e0c, 0x00e6ff],
    rampLeft: 0x00f0ff,
    rampRight: 0xffb824,
    railGlow: 0x00f0d8,
    dmdPrimary: '#ffb43a',
    dmdBright: '#fff0a4',
    hudAccent: '#ffbf44',
    hudSecondary: '#2af0d4',
  },
  overdrive: {
    id: 'overdrive',
    label: 'OVERDRIVE 4X',
    shortBadge: 'OVERDRIVE',
    bgHex: 0x160302,
    fogHex: 0x1e0503,
    hemiSky: 0xff641e,
    hemiGround: 0x260401,
    hemiInt: 0.24,
    keyColor: 0xff5a18,
    keyInt: 2.20,
    rimColor: 0xff1e00,
    rimInt: 2.60,
    accentColor: 0xff620e,
    accentInt: 2.30,
    sconceColor: 0xff3404,
    bumperColors: [0xff1c06, 0xff6a04, 0xffcc1c],
    rampLeft: 0xff3808,
    rampRight: 0xffae12,
    railGlow: 0xff3c0a,
    dmdPrimary: '#ff6c1c',
    dmdBright: '#ffe67a',
    hudAccent: '#ff6e24',
    hudSecondary: '#ffd44c',
  },
  multiball: {
    id: 'multiball',
    label: '3-BALL MULTIBALL',
    shortBadge: 'MULTIBALL',
    bgHex: 0x080218,
    fogHex: 0x0d0322,
    hemiSky: 0x48e8ff,
    hemiGround: 0x2c0436,
    hemiInt: 0.22,
    keyColor: 0x6ef0ff,
    keyInt: 1.80,
    rimColor: 0xff12d4,
    rimInt: 2.70,
    accentColor: 0x00f0ff,
    accentInt: 2.15,
    sconceColor: 0xff1ed6,
    bumperColors: [0xff14cc, 0x00f4ff, 0xffd824],
    rampLeft: 0x00f4ff,
    rampRight: 0xff1cd8,
    railGlow: 0xff22dc,
    dmdPrimary: '#2cf6ff',
    dmdBright: '#ff88f2',
    hudAccent: '#2cf6ff',
    hudSecondary: '#ff42dc',
  },
};
