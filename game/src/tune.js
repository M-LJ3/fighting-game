// Ember Fist tuning: arena size, physics, fighter size and every attack's numbers.
// One place to balance the game: nothing else hard-codes these values.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 470;
export const ROUND_SECONDS = 60;
export const WINS_TO_TAKE_MATCH = 2;
export const STEP = 1 / 60;
export const WALK_SPEED = 230;
export const JUMP_SPEED = 640;
export const GRAVITY = 1900;
export const FIGHTER_HALF_W = 24;
export const STAND_H = 96;
export const CROUCH_H = 62;
export const ARENA_LEFT = 40;
export const ARENA_RIGHT = VIEW_W - 40;
// An attack: how far it reaches, its damage, its timing in seconds (wind-up,
// active window, recovery), the stun it causes and how hard it shoves the foe.
export const PUNCH = { reach: 66, damage: 6, startup: 0.08, active: 0.08, recover: 0.14, stun: 0.28, push: 170 };
export const KICK = { reach: 86, damage: 10, startup: 0.14, active: 0.1, recover: 0.2, stun: 0.38, push: 280 };
export const CROUCH_PUNCH = { reach: 58, damage: 5, startup: 0.08, active: 0.08, recover: 0.12, stun: 0.26, push: 150 };
export const CROUCH_KICK = { reach: 80, damage: 8, startup: 0.13, active: 0.1, recover: 0.18, stun: 0.34, push: 240 };
export const BLOCK_CHIP = 1;
export const BLOCK_STUN = 0.16;
