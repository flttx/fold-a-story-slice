// 《纸间微光》自然生态与风场渲染层 — 统一治愈微风场 + 草木世界空间柔性风弯 + 手绘纸艺动态流水(A/B双方案) + 生物感蝴蝶 + 空气动力学落叶
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { BOOK_DIM } from './bookRig.js';
import { sampleWind, createButterflySim, createLeafFallSim } from './natureSim.js';

export { sampleWind, createButterflySim, createLeafFallSim };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---- 1. 统一行进阵风场 Uniform（与 natureSim.js 的 sampleWind 同频同向） ----
export const WIND_UNIFORMS = {
  uWindTime:     { value: 0 },
  uWindStrength: { value: 0.0 },
};

// ---- 2. 草木柔性随风摆动（根部 y=0 严格锁死零位移；世界空间风向逆投影确保 cross:true 十字树冠接缝严丝合缝） ----
const WIND_VERT_PARS = /* glsl */`
uniform float uWindTime;
uniform float uWindStrength;
uniform float uWindAmp;
uniform float uWindHeight;
uniform float uWindFlutter;
`;

const WIND_VERT_BODY = /* glsl */`
#include <begin_vertex>
{
  vec3 bx = modelMatrix[0].xyz;
  vec3 by = modelMatrix[1].xyz;
  vec3 bz = modelMatrix[2].xyz;
  // 直立度守卫：任何未立起、折平或正在翻折的卡片严格归零，零穿模零漂移！
  float upness = smoothstep(0.25, 0.85, by.y / max(length(by), 1e-4));
  float hNorm = clamp(position.y / max(uWindHeight, 0.6), 0.0, 1.0);
  // 避免 pow(0.0, 1.75) 在老驱动出现未定义行为
  float bendWeight = hNorm * sqrt(hNorm) * mix(0.85, 1.0, hNorm);
  vec4 wOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 wVert   = modelMatrix * vec4(position, 1.0);
  float p1 = wOrigin.x * 0.24 + wOrigin.z * 0.10;
  float p2 = wOrigin.x * 0.17 - wOrigin.z * 0.26;
  float gust = 0.42 + 0.34 * sin(p1 - uWindTime * 0.62 + sin(p2 * 0.5) * 1.1)
                    + 0.24 * sin(p2 - uWindTime * 0.96 + 1.4);
  float activeWind = uWindStrength * upness;
  float sway = (0.28 + 0.72 * gust) * activeWind * uWindAmp * bendWeight;
  float flutter = sin(uWindTime * 3.1 + wVert.x * 1.85 + wVert.z * 1.45 + wVert.y * 1.25)
                  * uWindFlutter * (0.4 + 0.6 * gust) * activeWind * hNorm;
  // 世界空间弯曲位移（主风向 [0.92, 0.39]），再逆变换回网格局部空间，确保十字树片绝不撕裂！
  vec3 wDisp = vec3(
    sway * 0.92 + flutter * 0.85,
    -abs(sway) * 0.10 * hNorm,
    sway * 0.39 + flutter * 0.55
  );
  transformed += vec3(
    dot(wDisp, bx) / max(dot(bx, bx), 1e-4),
    dot(wDisp, by) / max(dot(by, by), 1e-4),
    dot(wDisp, bz) / max(dot(bz, bz), 1e-4)
  );
}
`;

export function attachFoliageWind(object3D, { amp = 0.30, height = 5.0, flutter = 0.028 } = {}) {
  object3D.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (m.userData._foliageWindAttached) continue;
      m.userData._foliageWindAttached = true;
      const prevCompile = m.onBeforeCompile;
      const prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = (shader, renderer) => {
        if (prevCompile) prevCompile.call(m, shader, renderer);
        shader.uniforms.uWindTime     = WIND_UNIFORMS.uWindTime;
        shader.uniforms.uWindStrength = WIND_UNIFORMS.uWindStrength;
        shader.uniforms.uWindAmp      = { value: amp };
        shader.uniforms.uWindHeight   = { value: height };
        shader.uniforms.uWindFlutter  = { value: flutter };
        shader.vertexShader = WIND_VERT_PARS + '\n' + shader.vertexShader
          .replace('#include <begin_vertex>', WIND_VERT_BODY);
      };
      m.customProgramCacheKey = () => `${prevKey ? prevKey.call(m) : 'std'}-foliage-wind`;
      m.needsUpdate = true;
    }
  });
}

// ---- 3. 手绘纸艺动态流水（支持双方案 A/B：'watercolor' 纯手绘哑光水彩流纹 vs 'layered' 分层剪纸波浪带） ----
export function createAnimatedBrook({ THREE, bookRig, brookX, bridgeZ, style = 'watercolor' }) {
  const group = new THREE.Group();
  const zMin = BOOK_DIM.z0 + 1.25;
  const zMax = BOOK_DIM.z1 - 1.25;
  const segZ = 76;
  const segU = 14;

  const geo = new THREE.BufferGeometry();
  const cols = segU + 1, rows = segZ + 1;
  const pos = new Float32Array(cols * rows * 3);
  const uv  = new Float32Array(cols * rows * 2);
  const idx = [];

  for (let iz = 0; iz < rows; iz++) {
    const v = iz / segZ; // 0 = 上游(zMin), 1 = 下游(zMax)
    const z = zMin + v * (zMax - zMin);
    const cx = brookX(z);
    const halfSpan = 3.55 + Math.sin(z * 0.28 + 1.1) * 0.22;
    for (let iu = 0; iu < cols; iu++) {
      const u = iu / segU;
      const x = cx + (u - 0.5) * 2 * halfSpan;
      const y = bookRig.pageHeight(x, 'ch1') + 0.026;
      const vi = iz * cols + iu;
      pos[vi * 3] = x; pos[vi * 3 + 1] = y; pos[vi * 3 + 2] = z;
      uv[vi * 2] = u;  uv[vi * 2 + 1] = v;
    }
  }
  for (let iz = 0; iz < segZ; iz++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iz * cols + iu, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const uniforms = {
    uTime:       { value: 0 },
    uRain:       { value: 1.0 },
    uWarmth:     { value: 0.0 },
    uBoatPos:    { value: new THREE.Vector2(999, 999) },
    uBoatActive: { value: 0.0 },
    uBridgeV:    { value: (bridgeZ - zMin) / (zMax - zMin) },
    uLayered:    { value: style === 'layered' ? 1.0 : 0.0 },
  };

  // 纯哑光手绘水彩/水粉流纹着色器（零塑料镜面反光！羽化两岸边界，支持雨滴涟漪与纸船尾波）
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform float uRain;
      uniform float uWarmth;
      uniform vec2  uBoatPos;
      uniform float uBoatActive;
      uniform float uBridgeV;
      uniform float uLayered;
      varying vec2  vUv;
      varying vec3  vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float bankMask = smoothstep(0.03, 0.19, vUv.x) * smoothstep(0.97, 0.81, vUv.x);
        float endMask  = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
        float mask = bankMask * endMask;
        if (mask < 0.005) discard;

        // 恒定基速下游滚动 + 河心/桥墩柔和静态相位弯曲（杜绝 uTime 放大空间梯度导致的倒流与两岸撕裂！）
        float centerBow = sin(vUv.x * 3.14159);
        float bridgePinch = exp(-pow((vUv.y - uBridgeV) * 13.0, 2.0));
        float flowV = vUv.y * 14.0 - uTime * 0.86 - centerBow * 0.95 - bridgePinch * 0.62;

        float warp = vnoise(vec2(vUv.x * 4.5, flowV * 0.55)) * 0.65;
        float streak1 = vnoise(vec2(vUv.x * 11.5 + warp, flowV * 1.15));
        float streak2 = vnoise(vec2(vUv.x * 19.0 - warp * 0.7, flowV * 1.75 + 4.3));
        float foamLine = smoothstep(0.65, 0.83, streak1) * 0.68 + smoothstep(0.69, 0.87, streak2) * 0.58;

        float shoreLine = (smoothstep(0.18, 0.09, vUv.x) + smoothstep(0.82, 0.91, vUv.x))
                          * smoothstep(0.45, 0.78, vnoise(vec2(vUv.x * 8.0, flowV * 0.85)));

        float deepWave = smoothstep(0.32, 0.68, vnoise(vec2(vUv.x * 6.0, flowV * 0.42 + 2.1)));

        float cutBand = 0.0;
        if (uLayered > 0.5) {
          float wEdge = sin(vUv.x * 18.0 + flowV * 1.45) * 0.5 + 0.5;
          float fBand = fract(vUv.y * 9.0 - uTime * 0.34 + wEdge * 0.16);
          float waveRibbon = smoothstep(0.64, 0.68, fBand) * smoothstep(0.88, 0.84, fBand);
          cutBand = waveRibbon * 0.50;
        }

        float rainRipple = 0.0;
        if (uRain > 0.02) {
          vec2 cellUV = vec2(vUv.x * 5.0, vUv.y * 16.0);
          vec2 cid = floor(cellUV);
          vec2 cf  = fract(cellUV) - 0.5;
          float seed = hash(cid);
          float life = fract(uTime * (0.48 + seed * 0.25) + seed * 7.3);
          float rad  = life * 0.42;
          float dist = length(cf - (vec2(hash(cid + 3.1), hash(cid + 9.7)) - 0.5) * 0.35);
          float ring = smoothstep(0.055, 0.0, abs(dist - rad)) * (1.0 - life) * smoothstep(0.0, 0.12, life);
          rainRipple = ring * uRain * 0.54;
        }

        float boatWake = 0.0;
        if (uBoatActive > 0.01) {
          vec2 dBoat = vWorldPos.xz - uBoatPos;
          float rBoat = length(dBoat);
          float waveR = smoothstep(0.18, 0.0, abs(fract(rBoat * 0.65 - uTime * 0.85) - 0.5)) * exp(-rBoat * 0.42);
          boatWake = waveR * uBoatActive * 0.65;
        }

        vec3 colDeep  = mix(vec3(0.19, 0.36, 0.44), vec3(0.24, 0.43, 0.50), uWarmth);
        vec3 colLight = mix(vec3(0.85, 0.92, 0.94), vec3(0.98, 0.94, 0.84), uWarmth);

        float hi = clamp(foamLine * 0.70 + shoreLine * 0.46 + rainRipple + boatWake + cutBand, 0.0, 1.0);
        vec3 finalCol = mix(colDeep, colLight, smoothstep(0.08, 0.70, hi));
        float alpha = mask * clamp(0.18 * deepWave + hi * 0.68, 0.0, 0.80);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });

  const flowMesh = new THREE.Mesh(geo, mat);
  flowMesh.renderOrder = 1;
  group.add(flowMesh);

  // 方案 B（分层剪纸波浪带）：额外沿溪面滑行的 6 枚轻薄手剪水波纸片
  const paperWaves = [];
  if (style === 'layered') {
    const waveShape = P2.fromDrawing((g) => {
      g.beginPath();
      g.moveTo(-1.1, 0);
      g.quadraticCurveTo(-0.55, 0.36, 0, 0.06);
      g.quadraticCurveTo(0.55, 0.38, 1.1, 0);
      g.closePath();
      g.fill();
    }, { w: 2.3, h: 0.46, name: 'paper_wave' });
    const waveGeo = new THREE.ShapeGeometry(new THREE.Shape(waveShape.map(([x, y]) => new THREE.Vector2(x, y))));
    const waveMat = paperMaterial({ color: '#dce8ec', side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(waveGeo, waveMat);
      m.castShadow = false;
      m.receiveShadow = true;
      group.add(m);
      paperWaves.push({ mesh: m, v: i / 6, uOff: (i % 2 === 0 ? -0.95 : 0.90), phase: i * 1.3 });
    }
  }

  const syncPaperWaves = (t, dt, boatPos) => {
    if (!paperWaves.length) return;
    for (const w of paperWaves) {
      w.v = (w.v + Math.max(0, dt) * 0.055) % 1;
      const z = zMin + w.v * (zMax - zMin);
      const x = brookX(z) + w.uOff + Math.sin(t * 1.4 + w.phase) * 0.22;
      const y = bookRig.pageHeight(x, 'ch1') + 0.036;
      w.mesh.position.set(x, y, z);
      w.mesh.rotation.order = 'ZYX';
      w.mesh.rotation.set(0, Math.sin(t + w.phase) * 0.12, bookRig.pageSlope(x, 'ch1') * 0.85);
      // 经过断桥或纸船时柔和缩隐，绝不穿桥/穿船！
      const bridgeClear = sm(1.2, 3.0, Math.abs(z - bridgeZ));
      const boatClear = boatPos ? sm(1.6, 3.2, Math.hypot(x - boatPos.x, z - boatPos.z)) : 1.0;
      const fade = Math.sin(w.v * Math.PI) * bridgeClear * boatClear;
      w.mesh.scale.set(0.86, Math.max(0.001, 0.76 * fade), 1);
    }
  };
  syncPaperWaves(0, 0, null);

  return {
    group,
    resetWake() {
      uniforms.uBoatActive.value = 0;
    },
    update(t, dt, { rain = 1.0, warmth = 0.0, boatPos = null } = {}) {
      if (!group.visible) return;
      const h = Math.max(0, Number.isFinite(dt) ? dt : 0);
      uniforms.uTime.value = t;
      uniforms.uRain.value = rain;
      uniforms.uWarmth.value = warmth;
      if (boatPos) {
        uniforms.uBoatPos.value.set(boatPos.x, boatPos.z);
        uniforms.uBoatActive.value += (1 - uniforms.uBoatActive.value) * Math.min(1, h * 4);
      } else {
        uniforms.uBoatActive.value += (0 - uniforms.uBoatActive.value) * Math.min(1, h * 4);
      }
      syncPaperWaves(t, h, boatPos);
    }
  };
}

// ---- 4. 手绘水彩蝴蝶渲染群（归一化对称翼面 UV，零塑料感哑光纸质） ----
function makeButterflyWingTexture(THREE, mainHex, accHex) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = mainHex; g.fillRect(0, 0, 128, 128);
  g.fillStyle = accHex;
  g.beginPath(); g.arc(78, 42, 24, 0, Math.PI * 2); g.arc(60, 88, 16, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(52, 36, 26, 0.36)'; g.lineWidth = 3;
  g.beginPath();
  g.moveTo(6, 62); g.quadraticCurveTo(56, 36, 114, 28);
  g.moveTo(6, 64); g.quadraticCurveTo(54, 72, 102, 92);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createButterflyFlock({ THREE, bookRig, spreadKey = 'ch1', anchors, count = 7, palette, seed = 101 }) {
  const sim = createButterflySim({ count, anchors, seed, bounds: BOOK_DIM });
  const group = new THREE.Group();

  const buildWingGeo = (mirror) => {
    const s = mirror ? -1 : 1;
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.14);
    sh.bezierCurveTo(s * 0.42, 0.62, s * 0.98, 0.56, s * 0.94, 0.12);
    sh.bezierCurveTo(s * 0.90, -0.06, s * 0.56, -0.08, s * 0.46, -0.10);
    sh.bezierCurveTo(s * 0.72, -0.26, s * 0.64, -0.62, s * 0.24, -0.52);
    sh.bezierCurveTo(s * 0.08, -0.46, 0, -0.24, 0, -0.14);
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    // 归一化 UV 到 [0,1]，左右翼严格镜像对称！
    const posAttr = g.attributes.position;
    const uvAttr  = g.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i), py = posAttr.getY(i);
      uvAttr.setXY(i, clamp(Math.abs(px) / 0.98, 0, 1), clamp((py + 0.62) / 1.24, 0, 1));
    }
    uvAttr.needsUpdate = true;
    return g;
  };
  const geoR = buildWingGeo(false);
  const geoL = buildWingGeo(true);
  const bodyGeo = new THREE.BoxGeometry(0.08, 0.08, 0.54);
  const bodyMat = paperMaterial({ color: '#3b2c22' });

  const mats = palette.map(([main, acc]) => paperMaterial({
    map: makeButterflyWingTexture(THREE, main, acc),
    side: THREE.DoubleSide
  }));

  const rigs = sim.items.map((b, idx) => {
    const root = new THREE.Group();
    const wR = new THREE.Mesh(geoR, mats[idx % mats.length]);
    const wL = new THREE.Mesh(geoL, mats[idx % mats.length]);
    wR.rotation.x = Math.PI / 2;
    wL.rotation.x = Math.PI / 2;
    const pivR = new THREE.Group(); pivR.add(wR);
    const pivL = new THREE.Group(); pivL.add(wL);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    root.add(body, pivR, pivL);
    root.scale.setScalar(b.size);
    group.add(root);
    return { root, pivR, pivL };
  });

  let presence = 0;

  return {
    group,
    sim,
    startleNear: sim.startleNear,
    setVisibleImmediate(vis) {
      if (!vis) { presence = 0; group.visible = false; }
    },
    update(t, dt, { active = 1.0, windStrength = 1.0 } = {}) {
      presence += (active - presence) * Math.min(1, dt * 1.4);
      group.visible = presence > 0.02;
      if (!group.visible) return;
      sim.step(dt, t, { windStrength });
      const sPop = sm(0, 1, presence);
      for (let i = 0; i < sim.items.length; i++) {
        const b = sim.items[i], r = rigs[i];
        const gy = bookRig.surfaceY(b.x, b.z, spreadKey);
        r.root.position.set(b.x, gy + b.yRel, b.z);
        r.root.rotation.order = 'YXZ';
        r.root.rotation.set(b.pitch, b.yaw, b.bank);
        r.root.scale.setScalar(Math.max(0.001, b.size * sPop));
        r.pivR.rotation.z = b.wingAngle;
        r.pivL.rotation.z = -b.wingAngle;
      }
    }
  };
}

// ---- 5. 空气动力学落叶渲染群（按 3D 书页坡度平整着陆） ----
export function createAerodynamicLeaves({ THREE, bookRig, spreadKey = 'ch1', colors = ['#698c78'], count = 20, seed = 303 }) {
  const sim = createLeafFallSim({
    count,
    seed,
    spawnBounds: {
      x0: -BOOK_DIM.halfW + 4.2,
      x1:  BOOK_DIM.halfW - 4.2,
      z0:  BOOK_DIM.z0 + 4.2,
      z1:  BOOK_DIM.z1 - 4.2,
    },
    pageBounds: BOOK_DIM,
  });
  const group = new THREE.Group();

  const sh = new THREE.Shape();
  sh.moveTo(-0.52, 0);
  sh.quadraticCurveTo(0, 0.32, 0.52, 0);
  sh.quadraticCurveTo(0, -0.32, -0.52, 0);
  const leafGeo = new THREE.ShapeGeometry(sh);
  leafGeo.rotateX(-Math.PI / 2);

  const safeColors = Array.isArray(colors) && colors.length > 0 ? colors : ['#698c78'];
  const mats = safeColors.map(col => paperMaterial({ color: col, side: THREE.DoubleSide }));
  const meshes = sim.items.map((b, idx) => {
    const m = new THREE.Mesh(leafGeo, mats[idx % mats.length]);
    group.add(m);
    return m;
  });

  const syncMeshes = () => {
    for (let i = 0; i < sim.items.length; i++) {
      const b = sim.items[i], m = meshes[i];
      const gy = bookRig.surfaceY(b.x, b.z, spreadKey);
      const slope = bookRig.pageSlope(b.x, spreadKey);
      m.position.set(b.x, gy + b.yRel, b.z);
      if (b.landed) {
        m.rotation.order = 'ZYX';
        m.rotation.set(0, b.yaw, slope);
      } else {
        m.rotation.order = 'YXZ';
        m.rotation.set(b.pitch, b.yaw, b.bank);
      }
      m.scale.setScalar(b.size * Math.max(0.001, b.scale));
    }
  };
  syncMeshes();

  return {
    group,
    sim,
    update(t, dt, { active = true, windStrength = 1.0 } = {}) {
      group.visible = active;
      if (!active) return;
      sim.step(dt, t, { windStrength });
      syncMeshes();
    }
  };
}
