(function(){
"use strict";

// =====================================================================
// CANVAS / SIZING
// =====================================================================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W, H, DPR;

function resize(){
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
window.addEventListener('resize', resize);
resize();

// =====================================================================
// TUNING — this is the whole point of the prototype, kept in one place
// =====================================================================
const TUNE = {
  gravity: 2700,
  fastFallGravity: 4400,
  maxFallSpeed: 1600,

  groundAccel: 6200,
  groundDecel: 7200,
  groundMaxSpeed: 620,

  airAccel: 4200,
  airDecel: 3000,
  airMaxSpeed: 620,

  jumpVelocities: [-1000, -1000, -1000], // 1st, 2nd, 3rd jump
  maxJumps: 3,
  jumpCutMultiplier: 0.45,   // release jump early -> cut upward velocity
  coyoteTime: 0.12,
  jumpBufferTime: 0.12,

  dashSpeed: 1650,
  dashDuration: 0.14,
  dashGravityMult: 0.06,     // near-weightless while dashing
  dashEndKeep: 0.55,         // fraction of dash velocity kept after it ends
  maxAirDashes: 3,

  landingShakeThreshold: 900, // fall speed above which we shake/squash hard

  freezeDuration: 0.50,      // how long the air-stall holds you in place
  freezeDriftSpeed: 90,      // slow optional repositioning while frozen
  maxFreezeCharges: 1,       // one air-stall per airtime, refills on landing

  meleeMaxCharges: 3,        // three swings, refill on landing or air-stall
  meleeDuration: 0.22,       // total swing time: windup -> active -> recovery
  meleeActiveStart: 0.03,    // hitbox turns on at this many seconds in
  meleeActiveEnd: 0.14,      // hitbox turns off at this many seconds in
  meleeLungeDuration: 0.10,  // how long the forward lunge lasts
  meleeCooldown: 0.09,       // minimum gap between swings
  meleeRangeMult: 1.5,       // reach beyond the character, both axes

  freezeRegenTime: 2.0,      // freeze charge regenerates this often, always ticking

  enemyRadius: 26,
  bounceUpSpeed: 707,        // vertical bounce speed off an enemy (half the height of a single jump)
  bounceSideSpeed: 720,      // horizontal bounce speed, opposite the direction you were moving
  enemyHitCooldown: 0.35,    // brief invulnerability so one swing = one bounce, not several
};

// an attack lunges you forward 1/3 the distance a dash covers -- derived
// here (rather than hardcoded) so it stays proportional if dash tuning ever
// changes. "distance a dash covers" = dashSpeed sustained for dashDuration.
TUNE.meleeLungeDistance = (TUNE.dashSpeed * TUNE.dashDuration) / 3;

const PLAYER_W = 34;
const PLAYER_H = 52;
const DEADZONE = 0.22;

// =====================================================================
// WORLD — just platforms to exercise the movement, no enemies/game logic
// =====================================================================
const WORLD_WIDTH = 4200;

const platforms = [
  { x: -200, y: 620, w: 1400, h: 400 },      // starting ground
  { x: 1350, y: 620, w: 260,  h: 400 },      // ground continues, gap after
  { x: 1750, y: 520, w: 220,  h: 40 },       // small step up
  { x: 2050, y: 420, w: 180,  h: 30 },       // floating platform (needs jump/dash)
  { x: 2330, y: 560, w: 160,  h: 30 },
  { x: 2600, y: 340, w: 150,  h: 30 },       // high platform - triple jump territory
  { x: 2900, y: 620, w: 500,  h: 400 },      // landing ground
  { x: 3500, y: 480, w: 120,  h: 26 },       // narrow perch - dash precision
  { x: 3750, y: 620, w: 500,  h: 400 },      // final ground
];

const WORLD_BOTTOM = 1400; // fall past this -> respawn

function findSpawn(){ return { x: 40, y: 400 }; }

// =====================================================================
// ENEMIES — undying "pinatas" for practicing melee bounce combos. Hitting
// one with a melee swing bounces the player up and away from it (opposite
// their current horizontal motion), which chains nicely into another
// jump/dash/swing -- the whole point is repeatable air combos.
//
// Two flavors:
//   'floating' -- holds still, just bobs gently in place
//   'flying'   -- patrols back and forth across a range, forcing you to
//                 time the swing instead of just walking up to it
// =====================================================================
const enemies = [
  { type: 'floating', x: 2140, y: 380, baseY: 380, r: TUNE.enemyRadius, bobPhase: 0.0, hitCooldown: 0, hitFlash: 0 },
  { type: 'floating', x: 2675, y: 300, baseY: 300, r: TUNE.enemyRadius, bobPhase: 2.1, hitCooldown: 0, hitFlash: 0 },
  { type: 'floating', x: 3560, y: 420, baseY: 420, r: TUNE.enemyRadius, bobPhase: 4.2, hitCooldown: 0, hitFlash: 0 },

  { type: 'flying', x: 1820, y: 470, baseY: 470, r: TUNE.enemyRadius,
    bobPhase: 0.6, hitCooldown: 0, hitFlash: 0,
    patrolMin: 1820, patrolMax: 2280, patrolSpeed: 140, patrolDir: 1 },
  { type: 'flying', x: 3050, y: 520, baseY: 520, r: TUNE.enemyRadius,
    bobPhase: 3.4, hitCooldown: 0, hitFlash: 0,
    patrolMin: 3050, patrolMax: 3420, patrolSpeed: 170, patrolDir: -1 },
];

function updateEnemies(dt){
  for(const e of enemies){
    if(e.type === 'flying'){
      e.bobPhase += dt * 3.2;
      e.x += e.patrolDir * e.patrolSpeed * dt;
      if(e.x > e.patrolMax){ e.x = e.patrolMax; e.patrolDir = -1; }
      else if(e.x < e.patrolMin){ e.x = e.patrolMin; e.patrolDir = 1; }
      e.y = e.baseY + Math.sin(e.bobPhase) * 22;
    } else {
      e.bobPhase += dt * 1.6;
      e.y = e.baseY + Math.sin(e.bobPhase) * 14;
    }
    if(e.hitCooldown > 0) e.hitCooldown -= dt;
    if(e.hitFlash > 0) e.hitFlash -= dt;
  }
}

// =====================================================================
// INPUT — unified keyboard + gamepad, edge-triggered where needed
// =====================================================================
const keyState = {};
function isTypingTarget(el){
  const tag = el && el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}
window.addEventListener('keydown', e => {
  if(isTypingTarget(e.target)) return; // let the lobby key field type normally
  keyState[e.key.toLowerCase()] = true;
  if(e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', e => {
  if(isTypingTarget(e.target)) return;
  keyState[e.key.toLowerCase()] = false;
});

const JUMP_KEYS = [' ', 'w', 'arrowup'];
const DASH_KEYS = ['shift', 'j'];
const ATTACK_KEYS = ['k'];
const FREEZE_KEYS = ['f'];
const LEFT_KEYS = ['a', 'arrowleft'];
const RIGHT_KEYS = ['d', 'arrowright'];
const UP_KEYS = ['w', 'arrowup'];
const DOWN_KEYS = ['s', 'arrowdown'];

function anyKey(list){ return list.some(k => keyState[k]); }

// mouse click also throws a melee swing (but not when clicking the lobby UI)
let mouseAttackHeld = false;
window.addEventListener('mousedown', e => {
  if(e.target.closest && e.target.closest('#lobbyPanel, #lobbyToggle')) return;
  mouseAttackHeld = true;
});
window.addEventListener('mouseup', () => { mouseAttackHeld = false; });

const gpBadge = document.getElementById('gpBadge');
let gamepadIndex = null;
window.addEventListener('gamepadconnected', e => {
  gamepadIndex = e.gamepad.index;
  gpBadge.textContent = 'controller: ' + (e.gamepad.id.split('(')[0].trim() || 'connected');
  gpBadge.classList.add('connected');
});
window.addEventListener('gamepaddisconnected', () => {
  gamepadIndex = null;
  gpBadge.textContent = 'no controller connected';
  gpBadge.classList.remove('connected');
});

// previous-frame button states for edge detection
let prevJumpHeld = false;
let prevDashHeld = false;
let prevAttackHeld = false;
let prevFreezeHeld = false;

function readInput(){
  let moveX = 0, moveY = 0;
  let jumpHeld = false, dashHeld = false, attackHeld = false, freezeHeld = false;

  if(anyKey(LEFT_KEYS)) moveX -= 1;
  if(anyKey(RIGHT_KEYS)) moveX += 1;
  if(anyKey(UP_KEYS)) moveY -= 1;
  if(anyKey(DOWN_KEYS)) moveY += 1;
  if(anyKey(JUMP_KEYS)) jumpHeld = true;
  if(anyKey(DASH_KEYS)) dashHeld = true;
  if(anyKey(ATTACK_KEYS) || mouseAttackHeld) attackHeld = true;
  if(anyKey(FREEZE_KEYS)) freezeHeld = true;

  if(gamepadIndex !== null){
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads[gamepadIndex];
    if(gp){
      const ax = gp.axes[0] || 0;
      const ay = gp.axes[1] || 0;
      if(Math.abs(ax) > DEADZONE) moveX = clamp(moveX + ax, -1, 1);
      if(Math.abs(ay) > DEADZONE) moveY = clamp(moveY + ay, -1, 1);
      // d-pad as backup digital input
      if(gp.buttons[14] && gp.buttons[14].pressed) moveX -= 1;
      if(gp.buttons[15] && gp.buttons[15].pressed) moveX += 1;
      if(gp.buttons[12] && gp.buttons[12].pressed) moveY -= 1;
      if(gp.buttons[13] && gp.buttons[13].pressed) moveY += 1;

      const jumpBtn = gp.buttons[0];    // A / Cross
      const dashBtnA = gp.buttons[2];   // X / Square
      const dashBtnB = gp.buttons[5];   // RB / R1
      const attackBtnA = gp.buttons[1]; // B / Circle
      const attackBtnB = gp.buttons[7]; // RT / R2
      const freezeBtnA = gp.buttons[3]; // Y / Triangle
      const freezeBtnB = gp.buttons[6]; // LT / L2
      if(jumpBtn && jumpBtn.pressed) jumpHeld = true;
      if((dashBtnA && dashBtnA.pressed) || (dashBtnB && dashBtnB.pressed)) dashHeld = true;
      if((attackBtnA && attackBtnA.pressed) || (attackBtnB && attackBtnB.pressed)) attackHeld = true;
      if((freezeBtnA && freezeBtnA.pressed) || (freezeBtnB && freezeBtnB.pressed)) freezeHeld = true;
    }
  }

  moveX = clamp(moveX, -1, 1);
  moveY = clamp(moveY, -1, 1);

  const jumpPressed = jumpHeld && !prevJumpHeld;
  const jumpReleased = !jumpHeld && prevJumpHeld;
  const dashPressed = dashHeld && !prevDashHeld;
  const attackPressed = attackHeld && !prevAttackHeld;
  const freezePressed = freezeHeld && !prevFreezeHeld;

  prevJumpHeld = jumpHeld;
  prevDashHeld = dashHeld;
  prevAttackHeld = attackHeld;
  prevFreezeHeld = freezeHeld;

  return { moveX, moveY, jumpHeld, jumpPressed, jumpReleased, dashPressed, attackPressed, freezePressed };
}

function clamp(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); }
function lerp(a,b,t){ return a + (b-a)*t; }

// =====================================================================
// PLAYER
// =====================================================================
const spawn = findSpawn();
const player = {
  x: spawn.x, y: spawn.y,
  vx: 0, vy: 0,
  w: PLAYER_W, h: PLAYER_H,
  grounded: false,
  facing: 1,

  jumpsUsed: 0,
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  isJumpHeld: false,

  dashCharges: TUNE.maxAirDashes,
  isDashing: false,
  dashTimer: 0,
  dashDirX: 1, dashDirY: 0,

  freezeCharges: TUNE.maxFreezeCharges,
  isFrozen: false,
  freezeTimer: 0,
  freezeRegenTimer: 0,

  meleeCharges: TUNE.meleeMaxCharges,
  isAttacking: false,
  attackTimer: 0,
  attackCooldownTimer: 0,
  attackFacing: 1,
  attackDirX: 1, attackDirY: 0,
  attackLungeTimer: 0,

  scaleX: 1, scaleY: 1,
  squashVX: 0, squashVY: 0, // spring velocities for scale springs

  trail: [],       // afterimages while dashing
  hue: 195,
};

// The other peer, in a 2-player session: never simulated locally (no
// physics, no gravity, no collision) -- purely a display of the last state
// their machine broadcast to us, smoothed so network jitter doesn't read
// as stutter. See the PEER-TO-PEER MULTIPLAYER section near the bottom of
// this file for why it's built this way.
const remoteGhost = {
  active: false, seeded: false,
  x: 0, y: 0, targetX: 0, targetY: 0,
  w: PLAYER_W, h: PLAYER_H,
  vx: 0, vy: 0, facing: 1,
  scaleX: 1, scaleY: 1,
  isDashing: false, dashDirX: 1, dashDirY: 0,
  isFrozen: false,
  isAttacking: false, attackTimer: 0, attackDirX: 1, attackDirY: 0,
  lastUpdate: 0,
};

function resetPlayer(){
  const s = findSpawn();
  player.x = s.x; player.y = s.y;
  player.vx = 0; player.vy = 0;
  player.jumpsUsed = 0;
  player.dashCharges = TUNE.maxAirDashes;
  player.isDashing = false;
  player.freezeCharges = TUNE.maxFreezeCharges;
  player.isFrozen = false;
  player.freezeRegenTimer = 0;
  player.meleeCharges = TUNE.meleeMaxCharges;
  player.isAttacking = false;
  player.attackLungeTimer = 0;
  player.attackDirX = 1; player.attackDirY = 0;
  player.trail.length = 0;
}

// =====================================================================
// PARTICLES + SCREEN SHAKE
// =====================================================================
let particles = [];
function spawnParticles(n, x, y, opts){
  opts = opts || {};
  for(let i=0;i<n;i++){
    const ang = (opts.angle !== undefined) ? opts.angle + (Math.random()-0.5)*(opts.spread||1.6)
                                            : Math.random()*Math.PI*2;
    const spd = (opts.minSpeed||60) + Math.random()*((opts.maxSpeed||220)-(opts.minSpeed||60));
    particles.push({
      x, y,
      vx: Math.cos(ang)*spd,
      vy: Math.sin(ang)*spd,
      life: opts.life || 0.4,
      maxLife: opts.life || 0.4,
      size: (opts.size || 3) + Math.random()*2,
      color: opts.color || '#59d8ff',
      grav: opts.grav !== undefined ? opts.grav : 900
    });
  }
}

let shakeMag = 0, shakeTimer = 0;
function addShake(mag, dur){
  shakeMag = Math.max(shakeMag, mag);
  shakeTimer = Math.max(shakeTimer, dur);
}

// small timescale freeze for impact frames ("hitstop")
let hitstopTimer = 0;
function addHitstop(t){ hitstopTimer = Math.max(hitstopTimer, t); }

// =====================================================================
// CAMERA
// =====================================================================
const camera = { x: 0, y: 0 };

function updateCamera(dt){
  const targetX = player.x + player.w/2 - W/2 + player.facing * 60;
  const targetY = player.y + player.h/2 - H/2 - 40;
  camera.x = lerp(camera.x, targetX, 1 - Math.pow(0.001, dt));
  camera.y = lerp(camera.y, targetY, 1 - Math.pow(0.001, dt));
  camera.x = clamp(camera.x, -100, WORLD_WIDTH - W + 100);

  if(shakeTimer > 0){
    shakeTimer -= dt;
  } else {
    shakeMag = 0;
  }
}

function shakeOffset(){
  if(shakeMag <= 0) return {x:0,y:0};
  const falloff = Math.max(0, shakeTimer) * 12;
  const m = Math.min(shakeMag, falloff);
  return { x: (Math.random()-0.5)*m, y: (Math.random()-0.5)*m };
}

// =====================================================================
// COLLISION (simple AABB, axis separated)
// =====================================================================
function rectsOverlap(ax,ay,aw,ah, bx,by,bw,bh){
  return ax < bx+bw && ax+aw > bx && ay < by+bh && ay+ah > by;
}

function moveAndCollide(dt){
  const wasGrounded = player.grounded;

  // ---- horizontal ----
  player.x += player.vx * dt;
  for(const p of platforms){
    if(rectsOverlap(player.x, player.y, player.w, player.h, p.x, p.y, p.w, p.h)){
      if(player.vx > 0) player.x = p.x - player.w;
      else if(player.vx < 0) player.x = p.x + p.w;
      player.vx = 0;
    }
  }

  // ---- vertical ----
  player.y += player.vy * dt;
  player.grounded = false;
  for(const p of platforms){
    if(rectsOverlap(player.x, player.y, player.w, player.h, p.x, p.y, p.w, p.h)){
      if(player.vy > 0){
        player.y = p.y - player.h;
        const impactSpeed = player.vy;
        player.vy = 0;
        player.grounded = true;
        if(!wasGrounded) onLand(impactSpeed);
      } else if(player.vy < 0){
        player.y = p.y + p.h;
        player.vy = 0;
        if(player.isDashing){ player.isDashing = false; }
      }
    }
  }

  if(player.grounded){
    player.jumpsUsed = 0;
    player.dashCharges = TUNE.maxAirDashes;
    player.freezeCharges = TUNE.maxFreezeCharges;
    player.meleeCharges = TUNE.meleeMaxCharges;
    player.coyoteTimer = TUNE.coyoteTime;
  }
}

function onLand(impactSpeed){
  spawnParticles(Math.min(18, 6 + impactSpeed/90), player.x + player.w/2, player.y + player.h,
    { angle: -Math.PI/2, spread: 2.6, minSpeed: 40, maxSpeed: 160 + impactSpeed*0.15,
      life: 0.35, size: 3, color: '#8fd6ff', grav: 700 });

  // squash proportional to impact
  const t = clamp(impactSpeed / TUNE.landingShakeThreshold, 0, 1.6);
  player.scaleX = 1 + t*0.32;
  player.scaleY = 1 - t*0.34;

  if(impactSpeed > TUNE.landingShakeThreshold){
    addShake(Math.min(14, impactSpeed*0.012), 0.18);
    addHitstop(Math.min(0.05, impactSpeed*0.00005 + 0.02));
  }
}

// =====================================================================
// UPDATE
// =====================================================================
function update(dt, input){
  const onGround = player.grounded;

  // ---------- air-stall (freeze) cancel-into-action ----------
  // Pressing jump/dash/attack while frozen ends the stall immediately and
  // lets that action fire the same frame -- freeze is a reset tool, not a
  // lockout, so it should never feel like it's taking control away.
  if(player.isFrozen && (input.jumpPressed || input.dashPressed || input.attackPressed)){
    endFreeze();
  }

  // ---------- air-stall (freeze) trigger ----------
  if(input.freezePressed && !onGround && !player.isFrozen && player.freezeCharges > 0){
    startFreeze();
  }

  if(player.isFrozen){
    player.freezeTimer -= dt;
    // slow optional drift so it's a reset, not a total loss of agency
    player.vx = input.moveX * TUNE.freezeDriftSpeed;
    player.vy = input.moveY * TUNE.freezeDriftSpeed * 0.6;
    if(player.freezeTimer <= 0){
      endFreeze();
    }
  }

  // ---------- melee attack ----------
  if(player.attackCooldownTimer > 0) player.attackCooldownTimer -= dt;
  if(input.attackPressed && !player.isDashing && player.meleeCharges > 0 && player.attackCooldownTimer <= 0){
    startAttack(input);
  }
  if(player.isAttacking){
    player.attackTimer -= dt;
    const elapsed = TUNE.meleeDuration - player.attackTimer;
    const isActiveNow = elapsed >= TUNE.meleeActiveStart && elapsed <= TUNE.meleeActiveEnd;
    if(isActiveNow){
      emitMeleeTrailParticles();
      checkEnemyHits();
    }
    if(player.attackTimer <= 0){
      player.isAttacking = false;
    }
  }

  if(player.isFrozen){
    // frozen players skip normal locomotion/gravity/jump/dash entirely --
    // still collide and still animate (squash spring, particles, hud).
    moveAndCollide(dt);
    updateSquashSpring(dt);
    advanceCosmetics(dt);
    updateCamera(dt);
    updateHud();
    return;
  }

  // ---------- horizontal movement ----------
  if(player.attackLungeTimer > 0){
    // forced velocity for a fixed window so the swing always covers exactly
    // TUNE.meleeLungeDistance, regardless of accel/decel or current speed --
    // now follows the full 8-directional aim, not just left/right
    player.attackLungeTimer -= dt;
    const lungeSpeed = TUNE.meleeLungeDistance / TUNE.meleeLungeDuration;
    player.vx = player.attackDirX * lungeSpeed;
    player.vy = player.attackDirY * lungeSpeed;
  } else if(!player.isDashing){
    const accel = onGround ? TUNE.groundAccel : TUNE.airAccel;
    const decel = onGround ? TUNE.groundDecel : TUNE.airDecel;
    const maxSpeed = onGround ? TUNE.groundMaxSpeed : TUNE.airMaxSpeed;

    if(Math.abs(input.moveX) > 0.01){
      const target = input.moveX * maxSpeed;
      const rate = (Math.sign(target) !== Math.sign(player.vx) && player.vx !== 0) ? decel*1.6 : accel;
      player.vx = moveToward(player.vx, target, rate*dt);
      player.facing = input.moveX > 0 ? 1 : -1;
    } else {
      player.vx = moveToward(player.vx, 0, decel*dt);
    }
  }

  // ---------- timers ----------
  if(player.coyoteTimer > 0 && !onGround) player.coyoteTimer -= dt;
  if(player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;

  // ---------- jump input ----------
  if(input.jumpPressed){
    // jumpsUsed is already 0 while grounded (and during coyote time, since it
    // only advances past 0 once you actually jump), so simply budgeting off
    // the total jump count covers grounded, coyote, AND "walked off a ledge
    // without ever jumping" -- that last case used to require onGround or
    // coyoteTimer to still be alive, which meant the very first air-jump
    // after falling off a platform (no button press yet) silently failed
    // once coyote time ran out, even though the player had 3 jumps banked.
    const canJump = player.jumpsUsed < TUNE.maxJumps;
    if(canJump){
      doJump();
    } else {
      player.jumpBufferTimer = TUNE.jumpBufferTime;
    }
  }
  // ---------- dash input ----------
  if(input.dashPressed && !onGround && !player.isDashing && player.dashCharges > 0){
    startDash(input);
  }

  // ---------- gravity / dash physics ----------
  if(player.isDashing){
    player.dashTimer -= dt;
    // near-weightless burst
    player.vy += TUNE.gravity * TUNE.dashGravityMult * dt;
    if(player.dashTimer <= 0){
      endDash();
    }
  } else {
    const fastFall = input.moveY > 0.5 && player.vy > 0;
    const g = fastFall ? TUNE.fastFallGravity : TUNE.gravity;
    player.vy += g * dt;
    if(player.vy > TUNE.maxFallSpeed) player.vy = TUNE.maxFallSpeed;

    // variable jump height: released early while ascending -> cut velocity
    if(input.jumpReleased && player.vy < 0){
      player.vy *= TUNE.jumpCutMultiplier;
    }
  }

  // ---------- collide + integrate ----------
  const preLandGrounded = player.grounded;
  moveAndCollide(dt);

  // jump buffer resolves the instant we touch ground
  if(!preLandGrounded && player.grounded && player.jumpBufferTimer > 0){
    player.jumpBufferTimer = 0;
    doJump();
  }

  // ---------- dash trail ----------
  if(player.isDashing){
    player.trail.push({ x: player.x, y: player.y, scaleX: player.scaleX, scaleY: player.scaleY,
                         facing: player.facing, life: 0.22, maxLife: 0.22 });
    if(Math.random() < 0.7){
      spawnParticles(1, player.x + player.w/2 - player.dashDirX*10, player.y + player.h/2 - player.dashDirY*10,
        { angle: Math.atan2(player.dashDirY,player.dashDirX) + Math.PI, spread: 0.5,
          minSpeed: 20, maxSpeed: 70, life: 0.3, size: 3, color: '#ff6b57', grav: 0 });
    }
  }

  updateSquashSpring(dt);
  advanceCosmetics(dt);
  updateCamera(dt);
  updateHud();
}

// Shared tail steps used both by the normal update path and the frozen
// (air-stall) early-return path: trail fade, world-bottom respawn check,
// and particle simulation. Kept out of update() so freezing the player
// doesn't also freeze these purely cosmetic systems.
function advanceCosmetics(dt){
  for(let i=player.trail.length-1;i>=0;i--){
    player.trail[i].life -= dt;
    if(player.trail[i].life <= 0) player.trail.splice(i,1);
  }

  // freeze (air-stall) charge regenerates on its own clock every second,
  // on top of the full refill you already get from landing or freezing --
  // this ticks continuously (grounded, airborne, even mid-freeze).
  if(player.freezeCharges < TUNE.maxFreezeCharges){
    player.freezeRegenTimer += dt;
    if(player.freezeRegenTimer >= TUNE.freezeRegenTime){
      player.freezeRegenTimer -= TUNE.freezeRegenTime;
      player.freezeCharges = Math.min(TUNE.maxFreezeCharges, player.freezeCharges + 1);
    }
  } else {
    player.freezeRegenTimer = 0;
  }

  updateEnemies(dt);

  if(player.y > WORLD_BOTTOM){
    resetPlayer();
  }

  for(let i=particles.length-1;i>=0;i--){
    const p = particles[i];
    p.vy += p.grav * dt;
    p.x += p.vx*dt; p.y += p.vy*dt;
    p.life -= dt;
    if(p.life <= 0) particles.splice(i,1);
  }
}

function updateSquashSpring(dt){
  const springRate = 14;
  player.scaleX = lerp(player.scaleX, targetScaleX(), 1 - Math.exp(-springRate*dt));
  player.scaleY = lerp(player.scaleY, targetScaleY(), 1 - Math.exp(-springRate*dt));
}

function targetScaleX(){
  if(player.isDashing) return 1 + Math.abs(player.dashDirX)*0.28;
  if(player.isFrozen) return 1.08;
  return 1;
}
function targetScaleY(){
  if(player.isDashing) return 1 - Math.abs(player.dashDirX)*0.22 + Math.abs(player.dashDirY)*0.1;
  if(player.isFrozen) return 1.08;
  return 1;
}

function moveToward(current, target, maxDelta){
  if(current < target) return Math.min(current + maxDelta, target);
  if(current > target) return Math.max(current - maxDelta, target);
  return current;
}

function doJump(){
  const idx = Math.min(player.jumpsUsed, TUNE.jumpVelocities.length-1);
  player.vy = TUNE.jumpVelocities[idx];
  player.jumpsUsed += 1;
  player.coyoteTimer = 0;
  player.isDashing = false;

  // anticipation stretch
  player.scaleX = 0.78;
  player.scaleY = 1.28;

  spawnParticles(player.jumpsUsed === 1 ? 10 : 14, player.x + player.w/2, player.y + player.h,
    { angle: Math.PI/2, spread: 2.2, minSpeed: 60, maxSpeed: 180, life: 0.3,
      size: 3, color: player.jumpsUsed >= 2 ? '#ffcf5c' : '#8fd6ff', grav: 500 });

  if(player.jumpsUsed >= 2) addShake(3, 0.08);
}

function startDash(input){
  let dx = input.moveX, dy = input.moveY;
  if(Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15){
    dx = player.facing; dy = 0;
  } else {
    // snap to 8 directions for a crisp, deliberate feel
    const angle = Math.atan2(dy, dx);
    const snapped = Math.round(angle / (Math.PI/4)) * (Math.PI/4);
    dx = Math.cos(snapped); dy = Math.sin(snapped);
  }
  const len = Math.hypot(dx,dy) || 1;
  dx /= len; dy /= len;

  player.dashDirX = dx; player.dashDirY = dy;
  player.isDashing = true;
  player.dashTimer = TUNE.dashDuration;
  player.dashCharges -= 1;
  player.attackLungeTimer = 0;
  player.vx = dx * TUNE.dashSpeed;
  player.vy = dy * TUNE.dashSpeed;
  if(dx !== 0) player.facing = dx > 0 ? 1 : -1;

  addShake(6, 0.1);
  spawnParticles(16, player.x + player.w/2, player.y + player.h/2,
    { angle: Math.atan2(dy,dx) + Math.PI, spread: 0.9, minSpeed: 120, maxSpeed: 340,
      life: 0.28, size: 3, color: '#ff6b57', grav: 0 });
}

function endDash(){
  player.isDashing = false;
  player.vx *= TUNE.dashEndKeep;
  player.vy *= TUNE.dashEndKeep;
}

// ---------------------------------------------------------------------
// AIR-STALL ("freeze") -- a full-reset neutral tool. Kills all momentum,
// suspends gravity for a short window, and immediately refills jumps,
// dashes, and melee charges so it also functions as your recovery reset.
// ---------------------------------------------------------------------
function startFreeze(){
  player.isFrozen = true;
  player.freezeTimer = TUNE.freezeDuration;
  player.freezeCharges -= 1;
  player.isDashing = false;
  player.isAttacking = false;
  player.vx = 0;
  player.vy = 0;

  // full reset, per spec: freeze refills jumps/dashes (and melee, which
  // explicitly resets on landing OR freezing)
  player.jumpsUsed = 0;
  player.dashCharges = TUNE.maxAirDashes;
  player.meleeCharges = TUNE.meleeMaxCharges;

  // sharp pop-in feel: quick overshoot squash that the spring settles out of
  player.scaleX = 1.3;
  player.scaleY = 1.3;

  addShake(5, 0.09);
  addHitstop(0.03);
  spawnParticles(22, player.x + player.w/2, player.y + player.h/2,
    { spread: Math.PI*2, minSpeed: 40, maxSpeed: 200, life: 0.32, size: 2.6,
      color: '#f4fbff', grav: 0 });
}

function endFreeze(){
  player.isFrozen = false;
  player.freezeTimer = 0;
}

// ---------------------------------------------------------------------
// MELEE ATTACK -- an 8-directional ")"-shaped swipe. Aim is snapped to the
// nearest of 8 directions from whatever movement input is held when the
// swing starts (same snapping dash uses), falling back to current facing
// when neutral. The curve always bulges 1.5x outward along the swing
// direction and spans 1.5x perpendicular to it, so a left/right swing
// looks like the original horizontal ")" / "(" and an up/down (or diagonal)
// swing rotates that same shape to match. getMeleeHitboxPoints() samples
// the curve and is what checkEnemyHits() sweeps against for enemy hits.
// ---------------------------------------------------------------------
function startAttack(input){
  // aim the swing the same way dashing aims: whatever direction is held
  // snaps to the nearest of 8 directions, and a neutral stick/keys just
  // swings the way the player is already facing.
  let dx = input ? input.moveX : 0;
  let dy = input ? input.moveY : 0;
  if(Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15){
    dx = player.facing; dy = 0;
  } else {
    const angle = Math.atan2(dy, dx);
    const snapped = Math.round(angle / (Math.PI/4)) * (Math.PI/4);
    dx = Math.cos(snapped); dy = Math.sin(snapped);
  }
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;

  player.isAttacking = true;
  player.attackTimer = TUNE.meleeDuration;
  player.attackCooldownTimer = TUNE.meleeCooldown;
  player.meleeCharges -= 1;
  player.attackDirX = dx;
  player.attackDirY = dy;
  if(Math.abs(dx) > 0.01) player.facing = dx > 0 ? 1 : -1;
  player.attackFacing = player.facing;

  // forward lunge covering exactly 1/3 of a dash's travel distance, held
  // for a fixed short window (see the horizontal movement block in update)
  player.attackLungeTimer = TUNE.meleeLungeDuration;

  // quick anticipation stretch toward the swing direction -- stretched
  // along whichever axis the swing mostly travels
  if(Math.abs(dy) > Math.abs(dx)){
    player.scaleX = 0.85;
    player.scaleY = 1.22;
  } else {
    player.scaleX = 1.22;
    player.scaleY = 0.85;
  }

  addShake(3, 0.06);
}

// ---------------------------------------------------------------------
// ENEMY BOUNCE -- landing a swing on a floating enemy launches the player
// up and away from it (opposite whatever horizontal direction they were
// moving), covering half the distance of a normal jump. That reset in both
// height and charges is what makes chaining several attacks off the same
// enemy feel good instead of just falling past it after one swing.
// ---------------------------------------------------------------------
function checkEnemyHits(){
  const pts = getMeleeHitboxPoints(10);
  const hitPad = player.w * 0.16;
  for(const e of enemies){
    if(e.hitCooldown > 0) continue;
    for(const pt of pts){
      if(Math.hypot(pt.x - e.x, pt.y - e.y) < e.r + hitPad){
        bouncePlayerOffEnemy(e);
        break;
      }
    }
  }
}

function bouncePlayerOffEnemy(e){
  // bounce away from the direction you were already travelling; if you
  // weren't moving, bounce back away from whichever way you're facing
  const dirX = Math.abs(player.vx) > 20 ? -Math.sign(player.vx) : -player.facing;

  player.isDashing = false;
  player.attackLungeTimer = 0;
  player.vx = dirX * TUNE.bounceSideSpeed;
  player.vy = -TUNE.bounceUpSpeed;
  if(dirX !== 0) player.facing = dirX > 0 ? 1 : -1;

  // the whole point: refill just enough to make another attack easy
  player.jumpsUsed = 0;
  player.dashCharges = TUNE.maxAirDashes;
  player.meleeCharges = Math.min(TUNE.meleeMaxCharges, player.meleeCharges + 1);

  e.hitCooldown = TUNE.enemyHitCooldown;
  e.hitFlash = 0.18;

  player.scaleX = 0.7;
  player.scaleY = 1.35;

  const burstColor = e.type === 'flying' ? '#7fd6ff' : '#ff6b57';
  addShake(7, 0.12);
  addHitstop(0.045);
  spawnParticles(20, e.x, e.y,
    { spread: Math.PI*2, minSpeed: 80, maxSpeed: 260, life: 0.32, size: 3,
      color: burstColor, grav: 0 });
}

function getMeleeGeometry(actor){
  actor = actor || player;
  const cx = actor.x + actor.w/2;
  const cy = actor.y + actor.h/2;
  const w = actor.w, h = actor.h;

  const dx = actor.attackDirX, dy = actor.attackDirY;
  // perpendicular to the swing direction (fixed 90° rotation) -- this is
  // the axis the curve's two "wingtips" sit on either side of
  const perpX = -dy, perpY = dx;

  // distance from center to the character's edge along the swing
  // direction, treating the body as an ellipse with half-width/half-height
  // radii -- this is what made the old horizontal-only version use w/2
  // as its front offset, generalized to any of the 8 directions
  const halfForward = Math.hypot((w/2)*dx, (h/2)*dy);
  // and the matching perpendicular half-extent, using the swapped axis
  // (so an up/down swing sweeps as wide as a left/right swing sweeps tall)
  const perpHalf = Math.hypot((h/2)*dx, (w/2)*dy) * TUNE.meleeRangeMult;
  // total forward reach beyond that edge point
  const reach = 2 * halfForward * TUNE.meleeRangeMult;

  const frontX = cx + dx*halfForward;
  const frontY = cy + dy*halfForward;

  return {
    p0: { x: frontX + perpX*perpHalf, y: frontY + perpY*perpHalf },
    p1: { x: frontX + dx*reach,       y: frontY + dy*reach },
    p2: { x: frontX - perpX*perpHalf, y: frontY - perpY*perpHalf }
  };
}

function sampleQuadratic(p0, p1, p2, t){
  const mt = 1 - t;
  return {
    x: mt*mt*p0.x + 2*mt*t*p1.x + t*t*p2.x,
    y: mt*mt*p0.y + 2*mt*t*p1.y + t*t*p2.y
  };
}

// Sampled points along the swipe curve -- not consumed by anything yet
// (no enemies), but this is the shape a future hit-test would sweep.
function getMeleeHitboxPoints(n){
  const g = getMeleeGeometry();
  const pts = [];
  for(let i=0;i<=n;i++){
    pts.push(sampleQuadratic(g.p0, g.p1, g.p2, i/n));
  }
  return pts;
}

function emitMeleeTrailParticles(){
  const pts = getMeleeHitboxPoints(8);
  const idx = 1 + Math.floor(Math.random() * (pts.length-2));
  const pt = pts[idx];
  spawnParticles(1, pt.x, pt.y,
    { spread: Math.PI*2, minSpeed: 20, maxSpeed: 90, life: 0.18, size: 2.4,
      color: '#b784ff', grav: 0 });
}

// =====================================================================
// HUD
// =====================================================================
const jumpPipsEl = document.getElementById('jumpPips');
const dashPipsEl = document.getElementById('dashPips');
const atkPipsEl = document.getElementById('atkPips');
const freezePipsEl = document.getElementById('freezePips');
const speedEl = document.getElementById('speedReadout');

function buildPips(container, count){
  container.innerHTML = '';
  const arr = [];
  for(let i=0;i<count;i++){
    const d = document.createElement('div');
    d.className = 'pip';
    container.appendChild(d);
    arr.push(d);
  }
  return arr;
}
let jumpPipEls = buildPips(jumpPipsEl, TUNE.maxJumps);
let dashPipEls = buildPips(dashPipsEl, TUNE.maxAirDashes);
let atkPipEls = buildPips(atkPipsEl, TUNE.meleeMaxCharges);
let freezePipEls = buildPips(freezePipsEl, TUNE.maxFreezeCharges);

function updateHud(){
  const jumpsLeft = TUNE.maxJumps - player.jumpsUsed;
  for(let i=0;i<jumpPipEls.length;i++){
    jumpPipEls[i].classList.toggle('filled-jump', i < jumpsLeft);
    jumpPipEls[i].classList.toggle('spent', i >= jumpsLeft);
  }
  for(let i=0;i<dashPipEls.length;i++){
    dashPipEls[i].classList.toggle('filled-dash', i < player.dashCharges);
    dashPipEls[i].classList.toggle('spent', i >= player.dashCharges);
  }
  for(let i=0;i<atkPipEls.length;i++){
    atkPipEls[i].classList.toggle('filled-atk', i < player.meleeCharges);
    atkPipEls[i].classList.toggle('spent', i >= player.meleeCharges);
  }
  for(let i=0;i<freezePipEls.length;i++){
    freezePipEls[i].classList.toggle('filled-freeze', i < player.freezeCharges);
    freezePipEls[i].classList.toggle('spent', i >= player.freezeCharges);
  }
  const speed = Math.hypot(player.vx, player.vy);
  speedEl.textContent = Math.round(speed) + ' px/s';
}

// =====================================================================
// PEER-TO-PEER MULTIPLAYER (PeerJS / WebRTC)
// ---------------------------------------------------------------------
// Design goal: no "host advantage". The player who clicks HOST only
// plays a special role during signaling -- their key is just a PeerJS
// ID the other browser dials to open a direct WebRTC data channel.
// Once that channel is open, host and joiner are functionally
// identical:
//
//   * Self-authoritative movement. Each machine simulates its OWN
//     player locally with the exact same physics code (TUNE, update(),
//     moveAndCollide()) no matter which side opened the room. Nobody's
//     input has to round-trip through the other machine before it
//     takes effect, so neither side feels input lag on their own
//     character -- the usual asymmetry where "the host feels instant,
//     the joiner feels delayed" doesn't exist, because there's no
//     simulating authority to wait on in the first place.
//   * The OTHER player is never simulated locally, only displayed.
//     Their machine is the sole authority over their own position, so
//     there's no collision/position dispute for anyone to win. We just
//     render their last broadcast state (remoteGhost), smoothed.
//   * Both directions of the data channel use identical settings --
//     same unreliable/unordered transport, same send rate, same
//     smoothing constant -- so whichever peer opened the room doesn't
//     get a cleaner or faster feed of the other. It's symmetric both
//     ways.
//   * The "host" label disappears from gameplay entirely after
//     connecting; nothing past attachConnection() branches on role.
//
// Known trade-off: enemies/pinatas are simulated independently on each
// machine (deterministic bobbing/patrol, nothing to sync) rather than
// shared, so hit timing on them is per-player rather than agreed-upon --
// an acceptable simplification for a 1v1 movement prototype with no
// shared win condition.
// =====================================================================

let peer = null;
let conn = null;
let netConnected = false;
let lastRttMs = null;

const lobbyToggle = document.getElementById('lobbyToggle');
const lobbyPanel = document.getElementById('lobbyPanel');
const lobbyTabs = document.querySelectorAll('.lobby-tab');
const tabHost = document.getElementById('tabHost');
const tabJoin = document.getElementById('tabJoin');
const hostBtn = document.getElementById('hostBtn');
const hostKeyWrap = document.getElementById('hostKeyWrap');
const hostKeyValue = document.getElementById('hostKeyValue');
const copyKeyBtn = document.getElementById('copyKeyBtn');
const joinKeyInput = document.getElementById('joinKeyInput');
const joinBtn = document.getElementById('joinBtn');
const lobbyStatusEl = document.getElementById('lobbyStatus');
const disconnectBtn = document.getElementById('disconnectBtn');

lobbyToggle.addEventListener('click', () => {
  lobbyPanel.classList.toggle('hidden');
});

lobbyTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    lobbyTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const which = tab.dataset.tab;
    tabHost.classList.toggle('hidden', which !== 'host');
    tabJoin.classList.toggle('hidden', which !== 'join');
  });
});

hostBtn.addEventListener('click', () => {
  hostBtn.disabled = true;
  startHost();
});

joinBtn.addEventListener('click', () => {
  const key = joinKeyInput.value.trim();
  if(!key) return;
  joinBtn.disabled = true;
  joinHost(key);
});

copyKeyBtn.addEventListener('click', () => {
  const key = hostKeyValue.textContent;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(key).catch(() => {});
  }
  copyKeyBtn.textContent = 'COPIED';
  setTimeout(() => { copyKeyBtn.textContent = 'COPY'; }, 1200);
});

disconnectBtn.addEventListener('click', () => {
  teardownNet();
});

function setLobbyStatus(text){ lobbyStatusEl.textContent = text; }

// short, unambiguous room key -- excludes 0/O/1/I/L so it's easy to read
// and retype by hand
function generateRoomKey(){
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for(let i=0;i<5;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return 'DR-' + s;
}

function startHost(){
  teardownNet(false);
  const key = generateRoomKey();
  setLobbyStatus('opening room…');
  peer = new Peer(key);

  peer.on('open', id => {
    hostKeyWrap.classList.remove('hidden');
    hostKeyValue.textContent = id;
    setLobbyStatus('waiting for a player to join…');
  });
  peer.on('connection', c => {
    if(conn){ c.close(); return; } // one opponent at a time in this prototype
    attachConnection(c);
  });
  peer.on('error', err => {
    setLobbyStatus('error: ' + err.type);
    hostBtn.disabled = false;
  });
}

function joinHost(key){
  teardownNet(false);
  setLobbyStatus('connecting…');
  peer = new Peer();

  peer.on('open', () => {
    // reliable:false -> unordered/unreliable data channel, same as the
    // host side uses for its outgoing state packets: a dropped position
    // update just gets superseded by the next one a few ms later, which
    // matters far less than piling up latency waiting for retransmits
    const c = peer.connect(key.trim().toUpperCase(), { reliable: false });
    attachConnection(c);
  });
  peer.on('error', err => {
    setLobbyStatus('error: ' + err.type);
    joinBtn.disabled = false;
  });
}

function attachConnection(c){
  conn = c;
  conn.on('open', () => {
    netConnected = true;
    remoteGhost.active = false;
    remoteGhost.seeded = false;
    setLobbyStatus('connected');
    lobbyToggle.classList.add('connected');
    disconnectBtn.classList.remove('hidden');
    hostBtn.disabled = false;
    joinBtn.disabled = false;
  });
  conn.on('data', handleNetData);
  conn.on('close', handleNetClose);
  conn.on('error', handleNetClose);
}

function handleNetClose(){
  if(!netConnected) return;
  netConnected = false;
  conn = null;
  remoteGhost.active = false;
  lobbyToggle.classList.remove('connected');
  disconnectBtn.classList.add('hidden');
  setLobbyStatus('opponent disconnected');
}

function teardownNet(updateUI){
  if(conn){ try{ conn.close(); }catch(e){} conn = null; }
  if(peer){ try{ peer.destroy(); }catch(e){} peer = null; }
  netConnected = false;
  remoteGhost.active = false;
  if(updateUI !== false){
    lobbyToggle.classList.remove('connected');
    disconnectBtn.classList.add('hidden');
    hostKeyWrap.classList.add('hidden');
    setLobbyStatus('not connected');
    hostBtn.disabled = false;
    joinBtn.disabled = false;
  }
}

function handleNetData(msg){
  if(!msg) return;

  if(msg.t === 's'){
    if(!remoteGhost.seeded){
      // snap straight to the first known position instead of lerping in
      // from wherever the ghost defaulted to
      remoteGhost.x = msg.x;
      remoteGhost.y = msg.y;
      remoteGhost.seeded = true;
    }
    remoteGhost.targetX = msg.x;
    remoteGhost.targetY = msg.y;
    remoteGhost.vx = msg.vx; remoteGhost.vy = msg.vy;
    remoteGhost.facing = msg.facing;
    remoteGhost.scaleX = msg.sx; remoteGhost.scaleY = msg.sy;
    remoteGhost.isDashing = msg.dash;
    remoteGhost.dashDirX = msg.ddx; remoteGhost.dashDirY = msg.ddy;
    remoteGhost.isFrozen = msg.frz;
    remoteGhost.isAttacking = msg.atk;
    remoteGhost.attackTimer = msg.atkT;
    remoteGhost.attackDirX = msg.adx; remoteGhost.attackDirY = msg.ady;
    remoteGhost.active = true;
    remoteGhost.lastUpdate = performance.now();
    return;
  }

  if(msg.t === 'ping'){
    if(conn) try{ conn.send({ t: 'pong', ts: msg.ts }); }catch(e){}
    return;
  }

  if(msg.t === 'pong'){
    lastRttMs = Math.round(performance.now() - msg.ts);
    if(netConnected) setLobbyStatus('connected · ' + lastRttMs + 'ms');
    return;
  }
}

// state broadcast: fixed-rate, independent of rendering framerate, and
// identical in both directions regardless of host/joiner role
setInterval(() => {
  if(!conn || !netConnected) return;
  try{
    conn.send({
      t: 's',
      x: player.x, y: player.y, vx: player.vx, vy: player.vy,
      facing: player.facing, sx: player.scaleX, sy: player.scaleY,
      dash: player.isDashing, ddx: player.dashDirX, ddy: player.dashDirY,
      frz: player.isFrozen,
      atk: player.isAttacking, atkT: player.attackTimer,
      adx: player.attackDirX, ady: player.attackDirY
    });
  }catch(e){}
}, 40);

// round-trip time check, same interval both directions
setInterval(() => {
  if(!conn || !netConnected) return;
  try{ conn.send({ t: 'ping', ts: performance.now() }); }catch(e){}
}, 2000);

function updateRemoteGhost(dt){
  if(!remoteGhost.active) return;
  // symmetric smoothing constant -- identical on both peers, so neither
  // side's view of the other is snappier or laggier by construction
  const k = 1 - Math.pow(0.00002, dt);
  remoteGhost.x = lerp(remoteGhost.x, remoteGhost.targetX, k);
  remoteGhost.y = lerp(remoteGhost.y, remoteGhost.targetY, k);
  // connection stalled (tab backgrounded, network drop) -- fade the ghost
  // rather than leave it frozen mid-air forever
  if(performance.now() - remoteGhost.lastUpdate > 4000){
    remoteGhost.active = false;
  }
}

// =====================================================================
// RENDER
// =====================================================================
function drawBackground(){
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0, '#0c1622');
  grad.addColorStop(1, '#030608');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,W,H);

  // parallax grid
  ctx.strokeStyle = 'rgba(89,216,255,0.05)';
  ctx.lineWidth = 1;
  const parallax = 0.35;
  const offsetX = -(camera.x*parallax) % 80;
  const offsetY = -(camera.y*parallax) % 80;
  for(let x = offsetX - 80; x < W+80; x += 80){
    ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
  }
  for(let y = offsetY - 80; y < H+80; y += 80){
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
  }
}

function drawPlatforms(sx, sy){
  for(const p of platforms){
    const x = p.x - camera.x + sx;
    const y = p.y - camera.y + sy;
    if(x+p.w < 0 || x > W || y+p.h < 0 || y > H) continue;

    ctx.fillStyle = '#0e1c22';
    ctx.fillRect(x, y, p.w, p.h);
    ctx.strokeStyle = '#1f5b6e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, p.w, p.h);
    // top highlight edge
    ctx.fillStyle = 'rgba(89,216,255,0.35)';
    ctx.fillRect(x, y, p.w, 3);
  }
}

function drawEnemies(sx, sy){
  for(const e of enemies){
    const x = e.x - camera.x + sx;
    const y = e.y - camera.y + sy;
    if(x < -80 || x > W+80 || y < -80 || y > H+80) continue;

    const flash = e.hitFlash > 0 ? e.hitFlash/0.18 : 0;
    const pulse = 1 + Math.sin(e.bobPhase*1.3)*0.06;
    const r = e.r * pulse * (1 + flash*0.35);
    const baseColor = e.type === 'flying' ? '#7fd6ff' : '#ff6b57';

    ctx.save();

    if(e.type === 'flying'){
      // flapping wings, quicker than the body bob, to read as airborne motion
      const flap = Math.sin(e.bobPhase*4) * r*0.9;
      ctx.strokeStyle = 'rgba(127,214,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - r*0.6, y);
      ctx.lineTo(x - r*1.5, y - flap);
      ctx.moveTo(x + r*0.6, y);
      ctx.lineTo(x + r*1.5, y - flap);
      ctx.stroke();
    } else {
      // faint tether ring so it reads as "floating in place"
      ctx.strokeStyle = 'rgba(255,107,87,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, e.baseY - camera.y + sy + e.r*1.6, r*0.9, r*0.32, 0, 0, Math.PI*2);
      ctx.stroke();
    }

    ctx.fillStyle = flash > 0 ? '#fff5f2' : baseColor;
    ctx.shadowColor = baseColor;
    ctx.shadowBlur = 20 + flash*24;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2a0f0c';
    ctx.beginPath();
    ctx.arc(x, y, r*0.38, 0, Math.PI*2);
    ctx.fill();

    ctx.restore();
  }
}

function drawParticles(sx, sy){
  for(const p of particles){
    ctx.globalAlpha = Math.max(0, p.life/p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camera.x + sx, p.y - camera.y + sy, p.size, 0, Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayerShape(px, py, scaleX, scaleY, facing, alpha, color){
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(px + player.w/2, py + player.h/2);
  ctx.scale(scaleX * facing < 0 ? -scaleX : scaleX, scaleY);
  // note: keep body symmetric, just flip the visor via facing below

  const w = player.w, h = player.h;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;

  // body: rounded capsule
  const r = w*0.42;
  ctx.beginPath();
  ctx.moveTo(-w/2 + r, -h/2);
  ctx.lineTo(w/2 - r, -h/2);
  ctx.quadraticCurveTo(w/2, -h/2, w/2, -h/2 + r);
  ctx.lineTo(w/2, h/2 - r);
  ctx.quadraticCurveTo(w/2, h/2, w/2 - r, h/2);
  ctx.lineTo(-w/2 + r, h/2);
  ctx.quadraticCurveTo(-w/2, h/2, -w/2, h/2 - r);
  ctx.lineTo(-w/2, -h/2 + r);
  ctx.quadraticCurveTo(-w/2, -h/2, -w/2 + r, -h/2);
  ctx.closePath();
  ctx.fill();

  // facing visor
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#03080a';
  ctx.beginPath();
  ctx.ellipse(w*0.14*facing, -h*0.12, w*0.26, h*0.16, 0, 0, Math.PI*2);
  ctx.fill();

  ctx.restore();
}

function drawMeleeArc(sx, sy, actor, color){
  actor = actor || player;
  color = color || '#b784ff';
  if(!actor.isAttacking) return;

  const elapsed = TUNE.meleeDuration - actor.attackTimer;
  let alpha, widthMult;
  if(elapsed < TUNE.meleeActiveStart){
    alpha = elapsed / TUNE.meleeActiveStart;
    widthMult = 0.6 + 0.4*alpha;
  } else if(elapsed <= TUNE.meleeActiveEnd){
    alpha = 1;
    widthMult = 1;
  } else {
    const t = (elapsed - TUNE.meleeActiveEnd) / (TUNE.meleeDuration - TUNE.meleeActiveEnd);
    alpha = 1 - t;
    widthMult = 1 - t*0.5;
  }
  alpha = clamp(alpha, 0, 1);

  const g = getMeleeGeometry(actor);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18 * widthMult;
  ctx.lineWidth = actor.w * 0.32 * widthMult;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(g.p0.x - camera.x + sx, g.p0.y - camera.y + sy);
  ctx.quadraticCurveTo(
    g.p1.x - camera.x + sx, g.p1.y - camera.y + sy,
    g.p2.x - camera.x + sx, g.p2.y - camera.y + sy
  );
  ctx.stroke();

  // hot inner core line for a "sharp edge" look
  ctx.strokeStyle = '#fbeaff';
  ctx.shadowBlur = 0;
  ctx.lineWidth = actor.w * 0.1 * widthMult;
  ctx.stroke();
  ctx.restore();
}

function drawRemoteGhost(sx, sy){
  if(!remoteGhost.active) return;

  drawMeleeArc(sx, sy, remoteGhost, '#ffe08a');

  let color = '#7dffb0';
  if(remoteGhost.isFrozen) color = '#eafff2';
  else if(remoteGhost.isDashing) color = '#ffe08a';
  else if(remoteGhost.isAttacking) color = '#ff9ad1';

  drawPlayerShape(remoteGhost.x - camera.x + sx, remoteGhost.y - camera.y + sy,
                   remoteGhost.scaleX, remoteGhost.scaleY, remoteGhost.facing, 1, color);
}

function render(){
  drawBackground();
  const off = shakeOffset();

  drawPlatforms(off.x, off.y);
  drawEnemies(off.x, off.y);
  drawParticles(off.x, off.y);
  drawRemoteGhost(off.x, off.y);

  // dash afterimages
  for(const t of player.trail){
    const a = (t.life / t.maxLife) * 0.35;
    drawPlayerShape(t.x - camera.x + off.x, t.y - camera.y + off.y, t.scaleX, t.scaleY, t.facing, a, '#ff6b57');
  }

  drawMeleeArc(off.x, off.y);

  let bodyColor = '#59d8ff';
  if(player.isFrozen) bodyColor = '#f4fbff';
  else if(player.isDashing) bodyColor = '#ff6b57';
  else if(player.isAttacking) bodyColor = '#b784ff';
  else if(player.dashCharges === 0) bodyColor = '#7fb0bd';

  drawPlayerShape(player.x - camera.x + off.x, player.y - camera.y + off.y,
                   player.scaleX, player.scaleY, player.facing, 1, bodyColor);
}

// =====================================================================
// MAIN LOOP
// =====================================================================
let lastTime = performance.now();
function loop(now){
  const rawDt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  let dt = rawDt;

  const input = readInput();

  if(hitstopTimer > 0){
    hitstopTimer -= dt;
    dt *= 0.15; // slow, don't fully freeze -- keeps input responsive
  }

  update(dt, input);
  // the remote ghost is never subject to local hitstop -- it's a display
  // of someone else's simulation, not ours, so it shouldn't stutter when
  // WE land a hit locally
  updateRemoteGhost(rawDt);
  render();

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

})();
