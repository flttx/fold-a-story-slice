// 《纸间微光》纯数学自然物理步进内核（零 Three.js/DOM 依赖，浏览器与 Node 量化自检同源执行！）

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 默认书页边界（与 bookRig.js BOOK_DIM 严格同步，也可由调用方传入）
export const DEFAULT_PAGE_BOUNDS = {
  halfW: 27.2,
  z0: -23.6,
  z1: 13.6,
};

/** 1. 午后治愈系行进微风：两列柔和行进波从左上向右下缓缓拂过整页书（支持复用 out 对象零 GC） */
export function sampleWind(x, z, t, strength = 1.0, out = null) {
  const dirX = 0.92, dirZ = 0.39;
  const proj1 = x * dirX + z * dirZ;
  const proj2 = x * 0.55 - z * 0.84;
  const w1 = Math.sin(proj1 * 0.24 - t * 0.62 + Math.sin(proj2 * 0.14) * 1.1);
  const w2 = Math.sin(proj2 * 0.31 - t * 0.96 + 1.4);
  const gust = clamp(0.42 + 0.34 * w1 + 0.24 * w2, 0.05, 1.0);
  const mag = (0.35 + 0.95 * gust) * strength;
  const res = out || { gust: 0, vx: 0, vz: 0 };
  res.gust = gust;
  res.vx = dirX * mag;
  res.vz = dirZ * mag;
  return res;
}

/** 2. 真实生物感蝴蝶状态机（3.9–5.1 Hz 不对称拍翼 + 下拍抬升耦合 + 展翅滑翔 + 落花停歇 + 受惊飞起） */
export function createButterflySim({
  count = 7,
  anchors = [[0, 0]],
  seed = 101,
  bounds = DEFAULT_PAGE_BOUNDS,
} = {}) {
  const safeAnchors = Array.isArray(anchors) && anchors.length > 0 ? anchors : [[0, 0]];
  const rnd = mulberry32(seed);
  const items = [];
  for (let i = 0; i < count; i++) {
    const a = safeAnchors[i % safeAnchors.length];
    items.push({
      state: i % 3 === 0 ? 'perch' : 'fly',
      anchorIdx: i % safeAnchors.length,
      x: a[0] + (rnd() - 0.5) * 3.0,
      z: a[1] + (rnd() - 0.5) * 3.0,
      yRel: i % 3 === 0 ? 1.55 : 2.2 + rnd() * 1.4,
      vx: (rnd() - 0.5) * 1.2,
      vz: (rnd() - 0.5) * 1.2,
      vy: 0,
      ay: 0,
      yaw: rnd() * Math.PI * 2,
      bank: 0,
      pitch: 0,
      wingPhase: rnd(),
      wingFreq: 3.9 + rnd() * 1.2, // 真实粉蝶/凤蝶频率 3.9..5.1 Hz
      wingAngle: 0.4,
      downstroke: false,
      glideT: 0,
      stateT: 2.0 + rnd() * 4.5,
      targetX: a[0],
      targetZ: a[1],
      targetY: 2.3 + rnd() * 1.2,
      size: 0.62 + rnd() * 0.24,
      colorIdx: i,
    });
  }

  const _windTmp = { gust: 0, vx: 0, vz: 0 };

  function step(dt, t, { windStrength = 1.0 } = {}) {
    const h = Math.min(Math.max(dt, 0), 0.05);
    if (!(h > 0)) return;
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      const w = sampleWind(b.x, b.z, t, windStrength, _windTmp);
      b.stateT -= h;

      if (b.state === 'perch') {
        const a = safeAnchors[b.anchorIdx];
        b.x += (a[0] - b.x) * Math.min(1, h * 4.5);
        b.z += (a[1] - b.z) * Math.min(1, h * 4.5);
        b.yRel += (1.55 - b.yRel) * Math.min(1, h * 4.5);
        b.vx *= 0.85; b.vz *= 0.85; b.vy = 0; b.ay = 0; b.downstroke = false;
        b.bank *= 0.9; b.pitch *= 0.9;
        b.wingPhase = (b.wingPhase + h * 0.72) % 1;
        b.wingAngle = 0.22 + 0.92 * (0.5 - 0.5 * Math.cos(b.wingPhase * Math.PI * 2));
        if (b.stateT <= 0) {
          b.state = 'fly';
          b.stateT = 4.5 + rnd() * 5.0;
          b.anchorIdx = (b.anchorIdx + 1 + Math.floor(rnd() * Math.max(1, safeAnchors.length - 1))) % safeAnchors.length;
          const na = safeAnchors[b.anchorIdx];
          b.targetX = na[0] + (rnd() - 0.5) * 4.2;
          b.targetZ = na[1] + (rnd() - 0.5) * 4.2;
          b.targetY = 2.2 + rnd() * 1.6;
          b.vy = 0.9;
        }
        continue;
      }

      if (b.state === 'approach') {
        const a = safeAnchors[b.anchorIdx];
        const dx = a[0] - b.x, dz = a[1] - b.z, dy = 1.55 - b.yRel;
        const dist = Math.hypot(dx, dz);
        b.vx += (dx * 1.4 - b.vx) * Math.min(1, h * 3.6);
        b.vz += (dz * 1.4 - b.vz) * Math.min(1, h * 3.6);
        const prevVy = b.vy;
        b.vy += (dy * 1.8 - b.vy) * Math.min(1, h * 3.8);
        b.ay = (b.vy - prevVy) / h;
        b.x += b.vx * h; b.z += b.vz * h; b.yRel = Math.max(1.35, b.yRel + b.vy * h);
        b.wingPhase = (b.wingPhase + h * (b.wingFreq * 0.9)) % 1;
        b.downstroke = b.wingPhase < 0.36;
        b.wingAngle = 0.1 + 1.05 * Math.sin(b.wingPhase * Math.PI);
        if (Math.hypot(b.vx, b.vz) > 0.08) {
          const targetYaw = Math.atan2(b.vx, b.vz);
          const dYaw = Math.atan2(Math.sin(targetYaw - b.yaw), Math.cos(targetYaw - b.yaw));
          b.yaw += dYaw * Math.min(1, h * 7);
        }
        b.pitch *= 0.9;
        b.bank *= 0.9;
        if (dist < 0.16 && Math.abs(dy) < 0.16) {
          b.state = 'perch';
          b.stateT = 2.8 + rnd() * 4.2;
        }
        continue;
      }

      const speedMul = b.state === 'startled' ? 1.55 : 1.0;
      const dx = b.targetX - b.x, dz = b.targetZ - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.1) {
        if (b.state === 'fly' && b.stateT <= 0) {
          b.state = 'approach';
          continue;
        }
        if (b.state === 'startled' && b.stateT <= 0) {
          b.state = 'fly';
          b.stateT = 4.0 + rnd() * 4.0;
        }
        b.anchorIdx = (b.anchorIdx + 1 + Math.floor(rnd() * Math.max(1, safeAnchors.length - 1))) % safeAnchors.length;
        const na = safeAnchors[b.anchorIdx];
        b.targetX = na[0] + (rnd() - 0.5) * 5.2;
        b.targetZ = na[1] + (rnd() - 0.5) * 5.2;
        b.targetY = 2.1 + rnd() * 1.7;
      }

      if (b.glideT > 0) {
        b.glideT = Math.max(0, b.glideT - h);
        b.downstroke = false;
        b.wingAngle += (0.36 - b.wingAngle) * Math.min(1, h * 9);
        const prevVy = b.vy;
        b.vy += (-0.38 - b.vy) * Math.min(1, h * 2.5);
        b.ay = (b.vy - prevVy) / h;
        b.pitch += (-0.10 - b.pitch) * Math.min(1, h * 5);
      } else {
        const prevPhase = b.wingPhase;
        b.wingPhase = (b.wingPhase + h * b.wingFreq * speedMul) % 1;
        const downstroke = b.wingPhase < 0.36;
        b.downstroke = downstroke;
        let flapRad, liftImpulse;
        if (downstroke) {
          const u = b.wingPhase / 0.36;
          flapRad = 1.12 - 1.38 * sm(0, 1, u);
          liftImpulse = Math.sin(u * Math.PI) * 1.85;
        } else {
          const u = (b.wingPhase - 0.36) / 0.64;
          flapRad = -0.26 + 1.38 * sm(0, 1, u);
          liftImpulse = -0.62 * Math.sin(u * Math.PI);
        }
        b.wingAngle = flapRad;
        const yRestore = (b.targetY - b.yRel) * 1.25;
        const ay = liftImpulse + yRestore - b.vy * 2.4;
        b.ay = ay;
        b.vy += ay * h;
        b.pitch += ((downstroke ? 0.14 : -0.04) - b.pitch) * Math.min(1, h * 8);

        if (b.state === 'fly' && prevPhase > 0.85 && b.wingPhase < 0.15 && rnd() < 0.22) {
          b.glideT = 0.34 + rnd() * 0.28;
        }
      }

      const desiredSpd = (1.65 + 0.35 * Math.sin(t * 0.7 + i)) * speedMul;
      const nx = dist > 1e-3 ? dx / dist : 0, nz = dist > 1e-3 ? dz / dist : 1;
      const ax = (nx * desiredSpd + w.vx * 0.28 - b.vx) * 2.1 + Math.sin(t * 1.9 + i * 2.3) * 0.45;
      const az = (nz * desiredSpd + w.vz * 0.28 - b.vz) * 2.1 + Math.cos(t * 1.6 + i * 1.7) * 0.45;
      b.vx += ax * h;
      b.vz += az * h;
      b.x = clamp(b.x + b.vx * h, -bounds.halfW + 3, bounds.halfW - 3);
      b.z = clamp(b.z + b.vz * h, bounds.z0 + 3, bounds.z1 - 3);
      b.yRel = clamp(b.yRel + b.vy * h, 1.35, 5.4);

      const newYaw = Math.atan2(b.vx, b.vz);
      const dYaw = Math.atan2(Math.sin(newYaw - b.yaw), Math.cos(newYaw - b.yaw));
      b.yaw += dYaw * Math.min(1, h * 7);
      b.bank += (clamp(-dYaw * 2.2, -0.45, 0.45) - b.bank) * Math.min(1, h * 6);
    }
  }

  function startleNear(sx, sz, radius = 7.0) {
    for (const b of items) {
      if (Math.hypot(b.x - sx, b.z - sz) <= radius) {
        b.state = 'startled';
        b.glideT = 0;
        b.stateT = 1.4 + rnd() * 1.0;
        const ang = Math.atan2(b.z - sz, b.x - sx) + (rnd() - 0.5) * 0.9;
        b.targetX = clamp(b.x + Math.cos(ang) * 7.5, -bounds.halfW + 4, bounds.halfW - 4);
        b.targetZ = clamp(b.z + Math.sin(ang) * 7.5, bounds.z0 + 4, bounds.z1 - 4);
        b.targetY = 3.2 + rnd() * 1.4;
        b.vy = 1.5;
      }
    }
  }

  return { items, step, startleNear };
}

/** 3. 空气动力学自然落叶（钟摆大弧滑翔 + 拐点滞空翻身 + 阵风托举 + 地面停驻） */
export function createLeafFallSim({
  count = 22,
  seed = 303,
  spawnBounds = { x0: -23.0, x1: 23.0, z0: -19.5, z1: 9.5 },
  pageBounds = DEFAULT_PAGE_BOUNDS,
} = {}) {
  const rnd = mulberry32(seed);
  const items = [];
  const limX0 = -pageBounds.halfW + 0.8;
  const limX1 =  pageBounds.halfW - 0.8;
  const limZ0 =  pageBounds.z0 + 0.8;
  const limZ1 =  pageBounds.z1 - 0.8;
  const spawnOne = (b, high) => {
    b.x = spawnBounds.x0 + rnd() * (spawnBounds.x1 - spawnBounds.x0);
    b.z = spawnBounds.z0 + rnd() * (spawnBounds.z1 - spawnBounds.z0);
    b.yRel = high ? (8.5 + rnd() * 5.0) : (1.5 + rnd() * 11.0);
    b.phi = rnd() * Math.PI * 2;
    b.omega = 1.75 + rnd() * 0.75;
    b.swingAmp = 1.45 + rnd() * 1.15;
    b.vyBase = 0.85 + rnd() * 0.45;
    b.heading = rnd() * Math.PI * 2;
    b.bank = 0;
    b.pitch = 0;
    b.yaw = rnd() * Math.PI * 2;
    b.landed = false;
    b.landT = 0;
    b.landMax = 5.5 + rnd() * 4.0;
    b.size = 0.36 + rnd() * 0.20;
    b.scale = 1;
    b.vyCur = 0;
  };
  for (let i = 0; i < count; i++) {
    const b = { colorIdx: i };
    spawnOne(b, false);
    items.push(b);
  }

  const _windTmp = { gust: 0, vx: 0, vz: 0 };

  function step(dt, t, { windStrength = 1.0 } = {}) {
    const h = Math.min(Math.max(dt, 0), 0.05);
    if (!(h > 0)) return;
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      const w = sampleWind(b.x, b.z, t, windStrength, _windTmp);

      if (b.landed) {
        b.landT += h;
        if (w.gust > 0.78 && b.landT < b.landMax * 0.65) {
          b.x = clamp(b.x + w.vx * 0.14 * h, limX0, limX1);
          b.z = clamp(b.z + w.vz * 0.14 * h, limZ0, limZ1);
        }
        b.scale = 1 - sm(b.landMax * 0.72, b.landMax, b.landT);
        if (b.landT >= b.landMax) spawnOne(b, true);
        continue;
      }

      b.phi += b.omega * h;
      const c = Math.cos(b.phi);
      const s = Math.sin(b.phi);
      const glideSpeed = b.swingAmp * b.omega * c;
      const swayDirX = Math.cos(b.heading), swayDirZ = Math.sin(b.heading);

      const gustLift = Math.max(0, w.gust - 0.58) * 0.85 * windStrength;
      const vy = Math.max(0.06, b.vyBase * (0.16 + 0.84 * c * c) - gustLift);
      b.vyCur = vy;

      b.x += (swayDirX * glideSpeed + w.vx * 0.72) * h;
      b.z += (swayDirZ * glideSpeed + w.vz * 0.72) * h;
      b.yRel -= vy * h;
      b.heading += Math.sin(t * 0.35 + i) * 0.14 * h;

      b.bank  = -0.72 * c;
      b.pitch =  0.34 * s;
      b.yaw   = b.heading + 0.25 * s;
      b.scale = sm(0, 0.8, 13.5 - b.yRel);

      if (b.x < limX0 || b.x > limX1 || b.z < limZ0 || b.z > limZ1) {
        spawnOne(b, true);
        continue;
      }
      if (b.yRel <= 0.04) {
        b.yRel = 0.04;
        b.landed = true;
        b.landT = 0;
        b.vyCur = 0;
      }
    }
  }

  return { items, step };
}
