// 《纸间微光》第一章「雨声里的断桥」— 真实精装立体书（半皮圆脊+铜质护角+拱弧页垛+柔性曲面翻页+3D目录直点）
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { FeltPianoPlayer } from 'papercraft/lib/paper-music.js';
import { createHarness, MOODS } from './harness.js';
import { buildFoldingOrigami } from './origamiRigs.js';
import { BOOK_DIM, createHardcoverBookRig } from './bookRig.js';
import {
  C2, CH2_MILL_AT, CH2_MOUSE_AT, CH2_SPOTS, CH2_SPOT_ORDER, CH2_FLOWER_ANCHORS,
  buildChapter2SpreadTextures, createChapter2World
} from './chapter2.js';
import {
  WIND_UNIFORMS, attachFoliageWind, createAnimatedBrook,
  createButterflyFlock, createAerodynamicLeaves
} from './natureLife.js';
import {
  PAPERS, FORMS, formInfo, paperInfo, getAvailablePouch,
  getSpotFormOptions, pickSmartPapers, createPlacementController
} from './placementUX.js';

const Q = new URLSearchParams(location.search);
if (Q.has('capture')) document.body.classList.add('capture-mode');
const ARCH_MODE  = Q.get('arch') === 'stage' ? 'stage' : 'full';
const SHELL_MODE = Q.get('shell') === 'procedural' ? 'procedural' : 'blender';
const BRASS_MODE = Q.get('brass') === 'matte' ? 'matte' : 'brushed';
const WATER_MODE = Q.get('water') === 'layered' ? 'layered' : 'watercolor';
const UX_MODE    = Q.get('ux') === 'drag' ? 'drag' : 'radial';

// ---- 1. 雨夜童话溪谷色盘 ----
const C = {
  desk: '#463224',
  ground: '#bcc5ba',
  washCool: '#95a9a2',
  washPale: '#c9d0c6',
  path: '#dbd8cb',
  pathEdge: '#6f857b',
  brookRim: '#d7dfd7',
  brook: '#4b7e91',
  brookDeep: '#2e5769',
  ripple: '#dce9ed',
  willow: '#537b6c',
  willowDark: '#395a50',
  willowAccA: '#9ab89c',
  willowAccB: '#e3dbc4',
  pine: '#3b5f5c',
  bush: '#496e68',
  bushInner: '#7da196',
  hydrangeaA: '#7a9ec2',
  hydrangeaB: '#e8e2d0',
  hill: '#6e8787',
  trunk: '#634d3e',
  wood: '#8f6b4f',
  stone: '#8b9391',
  ink: '#243038',
  foxFur: '#d9693d',
  foxScarf: '#bd3f32',
  foxCream: '#f2e6cf',
  lampGlow: '#ffc966',
  mushroom: '#c45e46',
};

const PAGE_MOODS = {
  ...MOODS,
  rainy_dusk: {
    key: '#e2ecf0', ki: 2.65, dir: [-0.82, 0.72, 0.45],
    fill: '#7597a2', fi: 1.08,
    sky: '#a4bfc7', skyG: '#58696c', si: 0.80,
    leak: '#3c5e6c', wrap: 0.34, glow: 1.35, lamp: 6.2,
    post: {
      exposure: 0.91, tint: [0.99, 1.0, 1.02], saturation: 0.94,
      haze: '#7c979a', hazeStart: 42, hazeEnd: 132, hazeAmount: 0.28,
      vignette: 0.08, vignetteColor: '#1c262b', shadowTint: '#253944', shadowLift: 0.035,
      greenPull: 0.12
    }
  },
  sheltered_warm: {
    key: '#ffe0b6', ki: 3.18, dir: [-0.80, 0.62, 0.48],
    fill: '#b5b8c8', fi: 0.95,
    sky: '#f3dfc4', skyG: '#7d6e60', si: 0.56,
    leak: '#7c5339', wrap: 0.32, glow: 1.55, lamp: 7.4,
    post: {
      exposure: 0.89, tint: [1.03, 0.99, 0.96], saturation: 1.0,
      haze: '#b8b4a4', hazeStart: 44, hazeEnd: 134, hazeAmount: 0.24,
      vignette: 0.05, vignetteColor: '#2b2016', shadowTint: '#362314', shadowLift: 0.03,
      greenPull: 0.18
    }
  },
  autumn_calm: {
    key: '#ffe8c2', ki: 3.05, dir: [-0.76, 0.68, 0.46],
    fill: '#c2b69e', fi: 1.02,
    sky: '#f4e6cc', skyG: '#8f7d62', si: 0.72,
    leak: '#8f6b42', wrap: 0.32, glow: 1.15, lamp: 4.8,
    post: {
      exposure: 0.91, tint: [1.03, 1.0, 0.95], saturation: 0.98,
      haze: '#d8ccb2', hazeStart: 46, hazeEnd: 140, hazeAmount: 0.22,
      vignette: 0.06, vignetteColor: '#2e2214', shadowTint: '#44301c', shadowLift: 0.032,
      greenPull: 0.10
    }
  },
  autumn_golden: {
    key: '#ffd89a', ki: 3.35, dir: [-0.78, 0.60, 0.48],
    fill: '#c9b79c', fi: 0.98,
    sky: '#f8e0b8', skyG: '#997a54', si: 0.68,
    leak: '#9e6230', wrap: 0.30, glow: 1.65, lamp: 7.8,
    post: {
      exposure: 0.90, tint: [1.05, 0.99, 0.93], saturation: 1.04,
      haze: '#dfc69c', hazeStart: 46, hazeEnd: 140, hazeAmount: 0.20,
      vignette: 0.05, vignetteColor: '#2e1d0f', shadowTint: '#482c15', shadowLift: 0.03,
      greenPull: 0.14
    }
  }
};

const brookX = (z) => 10.2 - z * 0.32 + Math.sin(z * 0.14 + 0.6) * 2.5 + Math.sin(z * 0.24 - 0.8) * 1.7;
const pathX  = (z) => -4.5 + z * 0.50 + Math.sin(z * 0.13 - 0.5) * 2.4 + Math.sin(z * 0.22 + 1.4) * 1.9;

let bridgeZ = -8;
for (let z = -22; z < 6; z += 0.1) {
  if (Math.sign(pathX(z) - brookX(z)) !== Math.sign(pathX(z + 0.1) - brookX(z + 0.1))) {
    bridgeZ = z;
    break;
  }
}
const BRIDGE_AT = [brookX(bridgeZ), bridgeZ];
const FOX_AT    = [-6.6, -3.4];
const WILLOW_AT = [-10.0, -7.2];
const STAGE_AT  = [-1.2, -4.6];

// 3 个独立地面手绘圆环落点（彻底远离断桥与树干，且附清晰叙事定位）
const SPOTS = {
  fox:      { id: 'fox',      label: '小狐狸旁', role: '避雨心愿', x: FOX_AT[0] + 2.45,     z: FOX_AT[1] - 0.25, r: 2.1, yaw: 0.20 },
  clearing: { id: 'clearing', label: '溪畔空地', role: '小屋·造景', x: 3.6,                  z: 2.4,              r: 2.5, yaw: -0.14 },
  brook:    { id: 'brook',    label: '断桥溪面', role: '渡河主路', x: brookX(-1.4) - 0.2,   z: -1.4,             r: 2.3, yaw: 0.28 },
};
const SPOT_ORDER = ['fox', 'clearing', 'brook'];

const H = createHarness({
  ground: C.desk,
  stock: '#efe7d6',
  view: { pitch: 46, dist: 64, target: [0, 2.2, -5.5], fov: 26 },
  bounds: { x0: -96, x1: 96, z0: -90, z1: 68 },
  moods: PAGE_MOODS,
  mood: 'rainy_dusk',
  focus: [-1.2, 2.5, -5.0],
  subject: FOX_AT,
  autoOpen: false,
  roam: true,
  crossTurn: 36,
  play: false
});

const { THREE } = H;
const D = P2.draw2;
let rnd = P2.rng(407);
const between = (a, b) => a + rnd() * (b - a);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- 2. 桌面底图：纯手工温润胡桃木作坊桌（真 3D 精装书稳稳压在桌面上！） ----
H.printGround(({ g, ppu, X, Z, rnd: gr }) => {
  const x0 = H.bounds.x0, x1 = H.bounds.x1, z0 = H.bounds.z0, z1 = H.bounds.z1;
  const W = X(x1), Ht = Z(z1);
  g.fillStyle = '#483426';
  g.fillRect(0, 0, W, Ht);

  // 温润木板分缝与自然木纹
  const plankH = 12.5;
  for (let z = z0; z <= z1; z += plankH) {
    const shade = (gr() - 0.5) * 14;
    g.fillStyle = `rgb(${Math.round(74 + shade)}, ${Math.round(53 + shade * 0.8)}, ${Math.round(38 + shade * 0.6)})`;
    g.fillRect(0, Z(z), W, plankH * ppu);

    // 细密纵向柔和木纹丝
    for (let k = 0; k < 22; k++) {
      const wz = z + gr() * plankH;
      g.strokeStyle = gr() > 0.5 ? 'rgba(116,86,62,0.14)' : 'rgba(32,20,12,0.16)';
      g.lineWidth = (0.08 + gr() * 0.14) * ppu;
      g.beginPath();
      g.moveTo(0, Z(wz));
      g.bezierCurveTo(W * 0.33, Z(wz + (gr() - 0.5) * 0.9), W * 0.66, Z(wz + (gr() - 0.5) * 0.9), W, Z(wz));
      g.stroke();
    }
    // 木板接缝暗线
    g.strokeStyle = 'rgba(26, 16, 10, 0.42)';
    g.lineWidth = 0.16 * ppu;
    g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(W, Z(z)); g.stroke();
  }

  // 桌面温暖柔光渐晕（中央偏暖、四周微暗，衬托精装书本体）
  const vignette = g.createRadialGradient(X(0), Z(-5), 14 * ppu, X(0), Z(-5), 68 * ppu);
  vignette.addColorStop(0, 'rgba(255, 232, 198, 0.08)');
  vignette.addColorStop(1, 'rgba(20, 12, 7, 0.34)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, W, Ht);
});

// ---- 2b. 构建真实 3D 精装立体书（含第一章 + 第二章暖秋跨页贴图） ----
const ch2Tex = buildChapter2SpreadTextures(THREE, { paperSheet: H.paper.sheet });
const bookRig = createHardcoverBookRig({
  H, C, brookX, pathX, STAGE_AT, ch2Tex,
  archMode: ARCH_MODE,
  shellMode: SHELL_MODE,
  brassMode: BRASS_MODE,
});

// 统一将任何纸雕精确贴合到指定章节的 3D 曲面书页上（零悬空、零穿模！）
function seatHandleOnPage(handle, x, { extraY = 0, slopeFactor = 0.78, sink = 0.04, spreadKey = 'ch1' } = {}) {
  const y = bookRig.pageHeight(x, spreadKey);
  const slope = bookRig.pageSlope(x, spreadKey);
  handle.group.position.y = y + extraY - sink;
  handle.group.rotation.order = 'ZYX';
  handle.group.rotation.z = slope * slopeFactor;
  return handle;
}

const worldHinges = [];
const worldPopup = (pts, paint, o = {}) => {
  const { extraY = 0, slopeFactor = 0.78, sink = 0.04, ...popOpts } = o;
  const h = H.popup(pts, paint, popOpts);
  seatHandleOnPage(h, popOpts.x ?? 0, { extraY, slopeFactor, sink });
  worldHinges.push(h);
  return h;
};

// ---- 3. 3 个贴合曲面的地面手绘虚线圆环 + 3D 平铺彩纸预演片 ----
const spotRings = {};

function createInkRingMesh(spot) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2, R = S * 0.41;
  g.strokeStyle = '#382b20';
  g.lineCap = 'round';
  const r = P2.rng(Math.round(spot.x * 17 + spot.z * 31) & 1023);
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 + (r() - 0.5) * 0.06;
    const a1 = a0 + (Math.PI * 2 / 12) * (0.55 + r() * 0.14);
    g.lineWidth = 6 + r() * 3;
    g.beginPath();
    g.arc(cx, cy, R * (0.97 + r() * 0.06), a0, a1);
    g.stroke();
  }
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(cx - 14, cy); g.lineTo(cx + 14, cy);
  g.moveTo(cx, cy - 14); g.lineTo(cx, cy + 14);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0.48, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, color: new THREE.Color('#4a392b')
  });
  const mesh = new THREE.Mesh(bookRig.buildConformingRingGeo(spot, spot._spreadKey || 'ch1'), mat);
  mesh.position.set(spot.x, 0, spot.z);
  mesh.userData.spotId = spot.id;
  H.scene.add(mesh);
  return mesh;
}
Object.values(SPOTS).forEach(s => { spotRings[s.id] = createInkRingMesh(s); });
const ch2SpotRings = {};
Object.values(CH2_SPOTS).forEach(s => {
  ch2SpotRings[s.id] = createInkRingMesh({ ...s, _spreadKey: 'ch2' });
  ch2SpotRings[s.id].visible = false;
});

// 落纸前的 3D 平铺彩纸预演（支持单张纸与双纸叠放小屋，贴合 3D 书页坡度，零每帧分配！）
const paperPreviewGroup = new THREE.Group();
paperPreviewGroup.visible = false;
const previewSheetGeo = new THREE.BoxGeometry(2.55, 0.045, 2.55);
const previewSheet1Mat = paperMaterial({ color: '#d95c48', normalMap: H.paper.normalMap, normalScale: 0.35 });
const previewSheet2Mat = paperMaterial({ color: '#b58454', normalMap: H.paper.normalMap, normalScale: 0.35 });
const previewSheet1 = new THREE.Mesh(previewSheetGeo, previewSheet1Mat);
const previewSheet2 = new THREE.Mesh(previewSheetGeo, previewSheet2Mat);
previewSheet1.position.y = 0.04;
previewSheet2.position.y = 0.095;
previewSheet1.receiveShadow = previewSheet2.receiveShadow = true;
paperPreviewGroup.add(previewSheet1, previewSheet2);
H.scene.add(paperPreviewGroup);
const _projVec = new THREE.Vector3();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.2);
const _dragHit = new THREE.Vector3();
let dragWorldPos = null;

// ---- 4. 专属纸雕美术库 ----
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.16) => {
  const p = [[w / 2, 0]];
  for (let i = 1; i < 28; i++) {
    const t = i / 28, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean));
    p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.95 + 0.05 * Math.sin(t * 11))]);
  }
  p.push([-w / 2, 0]);
  return p;
};

const paintStone = (baseCol = C.stone) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(baseCol, 0.14), P2.shade(baseCol, -0.18), 0.5);
  P.felt(0.8);
  P.layer((g) => {
    g.beginPath(); g.moveTo(box.x0 + box.w * 0.52, box.y1); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.lineTo(box.x0 + box.w * 0.44, box.y0 - 0.1); g.closePath(); g.fill();
  }, P2.shade(baseCol, -0.22), { lip: 0.7 });
  P.layer((g) => {
    g.beginPath(); g.ellipse((box.x0 + box.x1) / 2, box.y1 - box.h * 0.12, box.w * 0.36, box.h * 0.16, 0, 0, Math.PI * 2); g.fill();
  }, '#5b7f69', { lip: 0.7 });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 8 });
};

const paintWood = (baseCol = C.wood, planks = 4, vertical = false) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(baseCol, 0.1), P2.shade(baseCol, -0.14), 0.5);
  P.felt(0.85);
  P.layer((g) => {
    for (let i = 0; i < planks; i++) {
      const f0 = i / planks, f1 = (i + 1) / planks;
      if (vertical) g.fillRect(box.x0 + box.w * f0 + box.w * 0.014, box.y0 - 0.1, box.w * (f1 - f0) - box.w * 0.028, box.h + 0.2);
      else g.fillRect(box.x0 - 0.1, box.y0 + box.h * f0 + box.h * 0.016, box.w + 0.2, box.h * (f1 - f0) - box.h * 0.032);
    }
  }, P2.shade(baseCol, 0.07), { lip: 0.65 });
  P.innerShade(C.ink, { alpha: 0.28, blurPx: 7 });
};

function weepingWillowPiece(scaleH = 10.5) {
  const w = scaleH * 0.92, rx = w / 2, ry = (scaleH * 0.72) / 2, cy = scaleH - ry;
  const outline = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy, rx, ry, lobes: 8, depth: 0.16, wobble: 0.05, stalk: { w: w * 0.25, base: 0 } }), rnd);
  const paint = (P) => {
    const { box, r } = P, cx = (box.x0 + box.x1) / 2;
    P.gradient(P2.shade(C.willow, 0.12), P2.shade(C.willowDark, -0.05), 0.55); P.felt(0.95);
    P.layer((g) => {
      P2.fillLimb(g, cx, box.y0 - box.h * 0.02, cx - box.w * 0.04, box.y0 + box.h * 0.3, cx, box.y0 + box.h * 0.55, box.w * 0.15, box.w * 0.08);
      for (const [ang, len] of [[-1.05, 0.36], [-0.48, 0.40], [0.05, 0.42], [0.55, 0.38], [1.08, 0.34]]) {
        const ex = cx + Math.sin(ang) * box.w * len, ey = box.y0 + box.h * 0.52 + Math.cos(ang) * box.h * 0.34;
        P2.fillLimb(g, cx, box.y0 + box.h * 0.48, (cx + ex) / 2, ey + box.h * 0.04, ex, ey, box.w * 0.055, box.w * 0.018);
      }
    }, C.trunk, { lip: 0.8 });
    for (const [col, count, sizeMul] of [[C.willowDark, 14, 0.15], [C.willowAccA, 16, 0.135]]) {
      P.layer((g) => {
        for (let i = 0; i < count; i++) {
          P2.fillLeaf(g, box.x0 + box.w * (0.14 + r() * 0.72), box.y0 + box.h * (0.34 + r() * 0.54), box.w * sizeMul * (0.85 + r() * 0.35), Math.PI / 2 + (r() - 0.5) * 0.55);
        }
      }, col, { lip: 0.75 });
    }
    P.layer((g) => {
      for (let i = 0; i < 8; i++) {
        const fx = box.x0 + box.w * (0.18 + r() * 0.64), fy = box.y0 + box.h * (0.42 + r() * 0.44), fr = box.w * 0.032;
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, fr * 0.75, 0, Math.PI * 2); g.fill(); }
      }
    }, C.willowAccB, { lip: 0.5 });
    P.innerShade(C.ink, { alpha: 0.25, blurPx: 10 });
  };
  return [outline, paint];
}

function rainPinePiece(h = 8.2) {
  const w = h * 0.62, tiers = 4, trunkW = w * 0.16, trunkH = h * 0.11, tierH = (h - trunkH) / tiers;
  const right = [[trunkW / 2, 0], [trunkW / 2, trunkH]];
  for (let i = 0; i < tiers; i++) {
    const tw = (w / 2) * (1 - (i / tiers) * 0.65) * (0.94 + rnd() * 0.12), ty = trunkH + i * tierH * 0.9;
    right.push([tw, ty]);
    if (i < tiers - 1) right.push([tw * 0.68, ty + tierH * 0.58]);
  }
  right.push([0, h]);
  const outline = P2.roughen([...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y])], rnd);
  const paint = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C.pine, 0.14), P2.shade(C.pine, -0.14), 0.55); P.felt(0.9);
    P.layer((g) => { g.fillRect((box.x0 + box.x1) / 2 - box.w * 0.08, box.y0 - 0.1, box.w * 0.16, box.h * 0.24); }, C.trunk, { lip: 0.7 });
    for (let i = 0; i < 3; i++) {
      const col = i === 1 ? '#578079' : (i === 2 ? '#789e94' : P2.shade(C.pine, -0.12)), yBase = box.y0 + box.h * (0.2 + i * 0.23);
      P.layer((g) => {
        const span = box.w * (0.42 - i * 0.09), cx = (box.x0 + box.x1) / 2;
        g.beginPath(); g.moveTo(cx - span, yBase); g.quadraticCurveTo(cx, yBase + box.h * 0.28, cx + span, yBase); g.quadraticCurveTo(cx, yBase - box.h * 0.06, cx - span, yBase); g.fill();
      }, col, { lip: 0.8 });
    }
    P.innerShade(C.ink, { alpha: 0.28, blurPx: 9 });
  };
  return [outline, paint];
}

function hydrangeaBush(x, z, { yaw = 0, scale = 1, sway = 0.05 } = {}) {
  const w = between(5.0, 6.6);
  const paintOuter = (P) => { P.gradient(P2.shade(C.bush, 0.1), P2.shade(C.bush, -0.16), 0.5); P.felt(0.85); P.innerShade(C.ink, { alpha: 0.28, blurPx: 8 }); };
  const paintInner = (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(C.bushInner, 0.1), P2.shade(C.bushInner, -0.1), 0.5); P.felt(0.85);
    for (const col of [C.hydrangeaA, C.hydrangeaB]) {
      P.layer((g) => {
        for (let i = 0; i < 4; i++) {
          const fx = box.x0 + box.w * (0.18 + r() * 0.64), fy = box.y0 + box.h * (0.28 + r() * 0.48), fr = box.w * 0.075;
          for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(fx + Math.cos(a) * fr * 0.65, fy + Math.sin(a) * fr * 0.65, fr * 0.58, 0, Math.PI * 2); g.fill(); }
        }
      }, col, { lip: 0.7 });
    }
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 7 });
  };
  const node = layeredCard([
    { pts: P2.roughen(mound(w, w * 0.44, 6, 0.2), rnd), paint: paintOuter },
    { pts: P2.roughen(mound(w * 0.74, w * 0.32, 5, 0.14), rnd), paint: paintInner, z: 0.42 }
  ], H.cardOpts(x, z, scale));
  const h = worldPopup(null, null, { node, height: w * 0.44, x, z, yaw, scale, sway, sink: 0.08 });
  attachFoliageWind(h.pivot, { amp: 0.22, height: w * 0.44, flutter: 0.024 });
  return h;
}

const K = {
  rock: () => { const w = between(3.2, 4.6); return [P2.roughen(mound(w, w * 0.56, 4, 0.1), rnd), paintStone()]; },
  reeds: () => [P2.shape.mound(rnd, { w: 3.2, h: 3.8, lobes: 8, depth: 0.45 }), (P) => {
    const { box, r } = P;
    P.gradient('#668773', '#435f52', 0.5); P.felt(0.85);
    P.layer((g) => {
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.ellipse(box.x0 + box.w * (0.2 + i * 0.2), box.y0 + box.h * (0.68 + r() * 0.18), box.w * 0.055, box.h * 0.14, 0, 0, Math.PI * 2); g.fill();
      }
    }, '#6c4d3b', { lip: 0.7 });
  }],
  tuft: () => [P2.shape.mound(rnd, { w: 3.2, h: 2.2, lobes: 7, depth: 0.38 }), (P) => { P.gradient('#789681', '#516c5c', 0.5); P.felt(0.85); }],
  mushroom: () => [
    P2.fromDrawing((g) => { D.rect(g, -0.22, 0, 0.44, 0.75, 0.08); D.ell(g, 0, 0.92, 0.66, 0.42); }, { w: 1.5, h: 1.45, name: 'mushroom' }).map(([x, y]) => [x * 1.4, y * 1.4]),
    (P) => {
      const { box } = P;
      P.gradient('#ede4d0', '#d2c6ae', 0.5); P.felt(0.8);
      P.layer((g) => { g.beginPath(); g.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.68, box.w * 0.52, box.h * 0.34, 0, 0, Math.PI * 2); g.fill(); }, C.mushroom, { lip: 0.8 });
      P.layer((g) => {
        for (const [fx, fy, fr] of [[0.32, 0.72, 0.08], [0.54, 0.80, 0.09], [0.72, 0.68, 0.07]]) { g.beginPath(); g.arc(box.x0 + box.w * fx, box.y0 + box.h * fy, box.w * fr, 0, Math.PI * 2); g.fill(); }
      }, '#f4ecd8', { lip: 0.5 });
    }
  ],
  fence: () => [
    P2.fromDrawing((g) => {
      D.rect(g, -2.4, 0.32, 4.8, 0.24, 0.04); D.rect(g, -2.4, 1.15, 4.8, 0.22, 0.04);
      for (let x = -2.1; x <= 2.11; x += 0.84) D.rect(g, x - 0.16, 0, 0.32, 1.85, 0.09);
    }, { w: 5.0, h: 1.9, name: 'fence' }),
    paintWood('#7d614a', 3, false)
  ],
  stoneLantern: () => [
    P2.fromDrawing((g) => {
      D.rect(g, -0.55, 0, 1.1, 0.45, 0.08); D.rect(g, -0.24, 0.4, 0.48, 1.25, 0.06);
      D.rect(g, -0.5, 1.6, 1.0, 0.82, 0.08); D.poly(g, [[-0.86, 2.38], [0, 3.05], [0.86, 2.38]]);
    }, { w: 1.8, h: 3.15, name: 'stone_lantern' }),
    (P) => {
      const { box } = P;
      paintStone('#8a918d')(P);
      P.layer((g) => { g.fillRect(box.x0 + box.w * 0.33, box.y0 + box.h * 0.55, box.w * 0.34, box.h * 0.20); }, C.lampGlow, { lip: 0.6 });
      P.glow((g) => { g.fillStyle = C.lampGlow; g.fillRect(box.x0 + box.w * 0.34, box.y0 + box.h * 0.56, box.w * 0.32, box.h * 0.18); });
    }
  ]
};

function buildLittleFox() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const frontPiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.foxFur);
    D.ell(gg, 0, 0.72, 0.64, 0.72);
    D.poly(gg, [[-0.58, 1.55], [-0.42, 2.22], [-0.08, 1.72]]);
    D.poly(gg, [[0.58, 1.55], [0.42, 2.22], [0.08, 1.72]]);
    D.ell(gg, 0, 1.55, 0.62, 0.52);
    gg.fillStyle = ink(C.foxCream);
    D.ell(gg, 0, 1.34, 0.44, 0.28); D.ell(gg, 0, 0.46, 0.36, 0.40);
    gg.fillStyle = ink(C.foxScarf);
    D.rect(gg, -0.52, 0.94, 1.04, 0.24, 0.09);
    D.poly(gg, [[0.18, 0.96], [0.46, 0.96], [0.56, 0.48], [0.24, 0.54]]);
    gg.fillStyle = ink('#261810', 'print');
    D.ell(gg, -0.22, 1.56, 0.06, 0.07); D.ell(gg, 0.22, 1.56, 0.06, 0.07); D.ell(gg, 0, 1.36, 0.08, 0.06);
  }, { w: 1.4, h: 2.35, name: 'fox_front' });
  const tailPiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(C.foxFur, -0.06));
    D.ell(gg, -0.28, 0.68, 0.72, 0.56); D.ell(gg, -0.78, 0.98, 0.42, 0.36);
    gg.fillStyle = ink(C.foxCream); D.ell(gg, -1.04, 1.15, 0.24, 0.22);
  }, { w: 1.55, h: 1.5, name: 'fox_tail' });
  const fMesh = makeCard(frontPiece[0], { paint: frontPiece[1], paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 64, seed: 501, back: 'mirror', folds: ['bottom'] });
  const tMesh = makeCard(tailPiece[0], { paint: tailPiece[1], paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 64, seed: 502, back: 'mirror', folds: ['bottom'] });
  tMesh.rotation.y = -Math.PI / 2; tMesh.position.z = -0.18;
  body.add(fMesh, tMesh);
  g.userData.body = body;
  return g;
}

function buildBubbleCard(kind) {
  const pts = P2.fromDrawing((g) => {
    D.ell(g, 0, 1.15, 0.92, 0.72); D.poly(g, [[-0.22, 0.52], [0.22, 0.52], [0, 0.05]]);
  }, { w: 2.0, h: 1.95, name: `bubble_${kind}` });
  const paint = (P) => {
    const { box } = P, cx = (box.x0 + box.x1) / 2, cy = box.y0 + box.h * 0.6;
    P.gradient('#faf4e6', '#eadfc8', 0.5); P.felt(0.7);
    if (kind === 'wish') {
      P.layer((g) => {
        g.beginPath(); g.moveTo(cx - box.w * 0.28, cy - box.h * 0.04); g.lineTo(cx, cy + box.h * 0.22); g.lineTo(cx + box.w * 0.28, cy - box.h * 0.04); g.closePath(); g.fill();
        g.fillRect(cx - box.w * 0.03, cy - box.h * 0.24, box.w * 0.06, box.h * 0.26);
      }, '#c7593d', { lip: 0.7 });
      P.layer((g) => {
        for (const dx of [-0.26, 0.26]) { g.beginPath(); g.ellipse(cx + box.w * dx, cy + box.h * 0.14, box.w * 0.05, box.h * 0.09, 0.2, 0, Math.PI * 2); g.fill(); }
      }, '#4b7e91', { lip: 0.5 });
    } else if (kind === 'boat') {
      // 断桥溪面提示气泡：手绘蓝色纸船 + 水波
      P.layer((g) => {
        g.beginPath();
        g.moveTo(cx - box.w * 0.28, cy - box.h * 0.04);
        g.lineTo(cx + box.w * 0.28, cy - box.h * 0.04);
        g.lineTo(cx + box.w * 0.18, cy - box.h * 0.18);
        g.lineTo(cx - box.w * 0.18, cy - box.h * 0.18);
        g.closePath(); g.fill();
        g.beginPath();
        g.moveTo(cx - box.w * 0.16, cy - box.h * 0.02);
        g.lineTo(cx, cy + box.h * 0.22);
        g.lineTo(cx + box.w * 0.16, cy - box.h * 0.02);
        g.closePath(); g.fill();
      }, '#477ba8', { lip: 0.7 });
    } else if (kind === 'house') {
      // 溪畔空地提示气泡：手绘双纸小屋图标
      P.layer((g) => {
        g.fillRect(cx - box.w * 0.19, cy - box.h * 0.19, box.w * 0.38, box.h * 0.22);
      }, '#e8ca86', { lip: 0.6 });
      P.layer((g) => {
        g.beginPath();
        g.moveTo(cx - box.w * 0.26, cy + box.h * 0.02);
        g.lineTo(cx, cy + box.h * 0.23);
        g.lineTo(cx + box.w * 0.26, cy + box.h * 0.02);
        g.closePath(); g.fill();
      }, '#c7593d', { lip: 0.7 });
    } else {
      P.layer((g) => {
        const r = box.w * 0.14;
        g.beginPath(); g.arc(cx - r * 0.75, cy + r * 0.3, r, 0, Math.PI * 2); g.arc(cx + r * 0.75, cy + r * 0.3, r, 0, Math.PI * 2);
        g.moveTo(cx - r * 1.65, cy + r * 0.1); g.lineTo(cx, cy - r * 1.45); g.lineTo(cx + r * 1.65, cy + r * 0.1); g.fill();
      }, '#d95443', { lip: 0.8 });
    }
  };
  const seeds = { wish: 511, happy: 512, boat: 513, house: 514 };
  return makeCard(pts, { paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 64, seed: seeds[kind] || 515, back: 'mirror', folds: ['bottom'] });
}

function buildBrokenWoodenBridge() {
  const g = new THREE.Group(), span = 12.2, width = 3.2, hs = span / 2, hw = width / 2;
  const base = { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 56 };
  const ramps = [];
  for (const [side, len, tilt, seed] of [[1, 4.7, 0.34, 601], [-1, 4.1, 0.24, 602]]) {
    const F = new THREE.Group(); F.position.set(0, 0.02, side * hs); F.rotation.y = side > 0 ? 0 : Math.PI;
    const rp = new THREE.Group(); F.add(rp);
    const deck = makeCard(P2.shape.rect(width, len), { ...base, seed, paint: paintWood(C.wood, 6, false), folds: ['bottom'], back: 'kraft' });
    if (side < 0) deck.rotation.z = 0.08;
    rp.add(deck); g.add(F); ramps.push({ rp, tilt });
  }
  const rails = [];
  for (const sg of [1, -1]) {
    for (const seg of [[-hs, -1.2], [1.4, hs]]) {
      const len = seg[1] - seg[0], cx = (seg[0] + seg[1]) / 2;
      const F = new THREE.Group(); F.position.set(sg * (hw + 0.14), 0, cx); F.rotation.y = sg > 0 ? -Math.PI / 2 : Math.PI / 2;
      const pv = new THREE.Group(); F.add(pv);
      const card = makeCard([[-len / 2, 0], [len / 2, 0], [len / 2, 1.55], [-len / 2, 2.05]], {
        ...base, seed: 610 + (sg > 0 ? 1 : 5) + (seg[0] > 0 ? 2 : 0),
        paint: (P) => { paintStone('#7c8786')(P); P.layer((gg) => { gg.fillRect(P.box.x0 - 0.1, P.box.y0 + P.box.h * 0.56, P.box.w + 0.2, P.box.h * 0.45); }, C.wood, { lip: 0.75 }); },
        back: 'mirror', folds: ['bottom']
      });
      pv.add(card); g.add(F); rails.push(pv);
    }
  }
  g.userData.follow = (p) => {
    const kr = sm(0, 0.65, p), ks = sm(0.32, 1, p);
    for (const { rp, tilt } of ramps) rp.rotation.x = -Math.PI / 2 + tilt * kr;
    for (const pv of rails) pv.rotation.x = -Math.PI / 2 + 0.01 + (Math.PI / 2 - 0.30) * ks;
  };
  g.userData.follow(1);
  return g;
}

function mistHillock(x, z, { w = 8.5, h = 6.2, n = 4, yaw = 0, lean = 0.18 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => ({
    pts: P2.roughen(peak(w * (1 - k * 0.11), h * (1 - k * 0.17), lean + (k % 2 ? 0.07 : -0.04)), rnd),
    paint: (P) => {
      const col = P2.shade(C.hill, -0.18 + k * 0.11);
      P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.1), 0.55); P.felt(0.75);
      P.layer((g) => { g.fillRect(P.box.x0 - 0.1, P.box.y1 - P.box.h * 0.18, P.box.w + 0.2, P.box.h * 0.22); }, P2.mix(col, '#dce4df', 0.45), { lip: 0.6 });
    },
    z: k * 0.55
  }));
  const node = layeredCard(layers.map((L, k) => ({ ...L, pts: L.pts.map(([px, py]) => [px + (k - 1.5) * w * 0.09, py]) })), H.cardOpts(x, z));
  return worldPopup(null, null, { node, height: h, x, z, yaw, sink: 0.14 });
}

// ---- 5. 摆放贴合曲面书页的第一章纸雕 ----
const inBook = (x, z, pad = 2.6) => x > -BOOK_DIM.halfW + pad && x < BOOK_DIM.halfW - pad && z > BOOK_DIM.z0 + pad && z < BOOK_DIM.z1 - pad;
const brookDist = (x, z) => { let d = 1e9; for (let s = -6; s <= 6; s += 0.3) d = Math.min(d, Math.hypot(x - brookX(z + s), s)); return d; };
const pathDist  = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.3) d = Math.min(d, Math.hypot(x - pathX(z + s), s)); return d; };
const keepOut = [];
const mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => inBook(x, z, 2.8) && brookDist(x, z) > 4.4 + m && pathDist(x, z) > 2.0 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

let willowHandle = null;
let foxHandle = null;
let lanternHandle = null;
let bridgeHandle = null;
let bridgeRepairHandle = null;
let foxWishBubble = null;
let foxHappyBubble = null;
let bridgeWishBubble = null;
let clearingHintBubble = null;
const sceneLanternSpecs = []; // 记录场景石灯，仅在第一章亮起，彻底消灭目录页幽灵光斑！
const LIFE_FLOWERS = [];

{
  willowHandle = worldPopup(...weepingWillowPiece(10.6), { x: WILLOW_AT[0], z: WILLOW_AT[1], cross: true, sway: 0.06, sink: 0.1 });
  attachFoliageWind(willowHandle.pivot, { amp: 0.38, height: 10.6, flutter: 0.032 });
  mark(WILLOW_AT[0], WILLOW_AT[1], 4.8);

  const foxNode = buildLittleFox();
  foxHandle = worldPopup(null, null, { node: foxNode, height: 3.1, x: FOX_AT[0], z: FOX_AT[1], yaw: 0.38, scale: 1.36, sway: 0.12 });
  mark(FOX_AT[0], FOX_AT[1], 3.4);

  foxWishBubble = worldPopup(null, null, { node: buildBubbleCard('wish'), height: 1.9, x: FOX_AT[0] + 0.15, z: FOX_AT[1] - 0.35, yaw: 0.1, scale: 0.88, sway: 0.5, extraY: 3.25, slopeFactor: 0.25 });
  foxHappyBubble = seatHandleOnPage(
    H.popup(null, null, { node: buildBubbleCard('happy'), height: 1.9, x: FOX_AT[0] + 0.15, z: FOX_AT[1] - 0.35, yaw: 0.1, scale: 0.88, sway: 0.5 }),
    FOX_AT[0] + 0.15, { extraY: 3.25, slopeFactor: 0.25 }
  );

  // 断桥溪面 3D 渡船气泡 + 溪畔空地 3D 双纸小屋引导气泡（让玩家一眼懂三个圆环分别放什么！）
  bridgeWishBubble = worldPopup(null, null, {
    node: buildBubbleCard('boat'), height: 1.9,
    x: SPOTS.brook.x, z: SPOTS.brook.z - 0.6, yaw: -0.1, scale: 0.92, sway: 0.45, extraY: 1.9, slopeFactor: 0.2
  });
  clearingHintBubble = worldPopup(null, null, {
    node: buildBubbleCard('house'), height: 1.9,
    x: SPOTS.clearing.x, z: SPOTS.clearing.z - 0.4, yaw: 0.08, scale: 0.84, sway: 0.45, extraY: 1.65, slopeFactor: 0.2
  });

  const lx = FOX_AT[0] - 2.9, lz = FOX_AT[1] + 1.3;
  lanternHandle = worldPopup(...K.stoneLantern(), { x: lx, z: lz, yaw: 0.25, scale: 1.15 });
  H.glowing(lanternHandle.group);
  sceneLanternSpecs.push({ idx: H.lamp(lx + 0.4, bookRig.pageHeight(lx) + 2.4, lz + 0.6, 0.0, 13) - 1, baseK: 0.95, light: null });
  mark(lx, lz, 2.2);

  // 为 3 个落点与小屋周围留出宽裕净空，彻底杜绝穿模！
  mark(STAGE_AT[0], STAGE_AT[1] - 1.0, 5.2);
  mark(SPOTS.fox.x, SPOTS.fox.z, 3.2);
  mark(SPOTS.clearing.x, SPOTS.clearing.z, 5.6);
  mark(SPOTS.brook.x, SPOTS.brook.z, 3.6);

  const brookSlope = (brookX(bridgeZ + 1) - brookX(bridgeZ - 1)) / 2;
  const yawB = Math.atan2(1, -brookSlope);
  bridgeHandle = worldPopup(null, null, { node: buildBrokenWoodenBridge(), height: 4.2, x: BRIDGE_AT[0], z: BRIDGE_AT[1], yaw: yawB, self: true, sink: 0.12, slopeFactor: 0.95 });
  const repairWrap = new THREE.Group();
  const repairNode = makeCard(P2.shape.rect(3.15, 4.1), {
    paper: H.paper, thickness: 0.09, edgeWidth: 0.05, pxPerUnit: 56, seed: 655,
    paint: paintWood('#c28a56', 5, false), folds: ['bottom'], back: 'kraft'
  });
  repairNode.rotation.x = Math.PI / 2;
  repairNode.position.set(0, 1.38, -2.05);
  repairWrap.add(repairNode);
  repairWrap.userData.follow = (p) => {
    const k = sm(0.05, 1, p);
    repairNode.scale.set(1, Math.max(0.001, k), 1);
    repairWrap.visible = k > 0.02;
  };
  repairWrap.userData.follow(0);
  bridgeRepairHandle = seatHandleOnPage(
    H.popup(null, null, { node: repairWrap, height: 1.6, x: BRIDGE_AT[0], z: BRIDGE_AT[1], yaw: yawB, self: true }),
    BRIDGE_AT[0], { sink: 0.12, slopeFactor: 0.95 }
  );
  mark(BRIDGE_AT[0], BRIDGE_AT[1], 8.2);

  const rx = BRIDGE_AT[0] + 7.2, rz = BRIDGE_AT[1] + 2.8;
  const rLamp = worldPopup(...K.stoneLantern(), { x: rx, z: rz, yaw: -0.35, scale: 1.05 });
  H.glowing(rLamp.group);
  sceneLanternSpecs.push({ idx: H.lamp(rx - 0.4, bookRig.pageHeight(rx) + 2.2, rz + 0.4, 0.0, 10) - 1, baseK: 0.65, light: null });
  mark(rx, rz, 2.2);

  // 木篱笆移至断桥北侧空地，绝不挡住溪畔空地与小屋！
  worldPopup(...K.fence(), { x: BRIDGE_AT[0] - 8.4, z: BRIDGE_AT[1] - 4.4, yaw: 0.24, scale: 0.9, sink: 0.07 });
  mark(BRIDGE_AT[0] - 8.4, BRIDGE_AT[1] - 4.4, 2.8);

  for (const [z, sd] of [[-19, -1], [-16, 1], [-14, -1], [2, 1], [5, -1], [9, 1]]) {
    const x = brookX(z) + sd * 4.6;
    if (!inBook(x, z, 2.6) || Math.hypot(x - BRIDGE_AT[0], z - BRIDGE_AT[1]) < 8.4 || Math.hypot(x - SPOTS.clearing.x, z - SPOTS.clearing.z) < 5.6) continue;
    const rh = worldPopup(...K.reeds(), { x, z, yaw: (rnd() - 0.5) * 0.5, sway: 0.06 });
    attachFoliageWind(rh.pivot, { amp: 0.30, height: 3.8, flutter: 0.028 });
    mark(x, z, 1.8);
  }

  for (const [hx, hz, o] of [
    [-19, -18, { w: 10, h: 7.4, yaw: 0.14 }],
    [-2, -20, { w: 11, h: 7.8, yaw: -0.05 }],
    [19, -18, { w: 10, h: 7.2, yaw: -0.18 }],
    [-20, -6, { w: 6.5, h: 5.0, n: 3, yaw: 0.25 }],
    [21, -2, { w: 6.8, h: 5.2, n: 3, yaw: -0.22 }]
  ]) {
    if (free(hx, hz, 0.8)) { mistHillock(hx, hz, o); mark(hx, hz, (o.w || 7) * 0.55); }
  }
}

{
  rnd = P2.rng(809);
  const placed = [], trees = [];
  const corridor = (x, z) => z > -6 && z < 12 && x > -11 && x < 7;
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const lush = (x, z) => 0.52 + 0.24 * Math.sin(x * 0.14 + 0.7) * Math.sin(z * 0.15 - 0.4) + 0.18 * Math.cos(x * 0.18 - z * 0.14);

  for (let gz = BOOK_DIM.z0 + 3.2; gz <= BOOK_DIM.z1 - 3.2; gz += 3.2) {
    for (let gx = -BOOK_DIM.halfW + 3.2; gx <= BOOK_DIM.halfW - 3.2; gx += 3.2) {
      rnd = P2.rng(cellSeed(gx, gz, 31));
      const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4;
      const l = lush(x, z);
      if (!inBook(x, z, 3.2) || l < 0.28 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.1)) continue;
      placed.push([x, z]);
      if (l > 0.55 && free(x, z, 1.4) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 5.0)) {
        trees.push([x, z]);
        if (rnd() < 0.45) {
          const th = between(6.8, 8.8);
          const h = worldPopup(...weepingWillowPiece(th), { x, z, cross: true, sway: 0.06, sink: 0.08 });
          attachFoliageWind(h.pivot, { amp: 0.35, height: th, flutter: 0.030 });
        } else {
          const th = between(7.0, 9.2);
          const h = worldPopup(...rainPinePiece(th), { x, z, cross: true, sway: 0.05, sink: 0.08 });
          attachFoliageWind(h.pivot, { amp: 0.26, height: th, flutter: 0.022 });
        }
      } else if (free(x, z, 0.8)) {
        const kinds = ['bush', 'rock', 'tuft', 'mushroom', 'reeds'].sort(() => rnd() - 0.5).slice(0, 3 + Math.floor(rnd() * 2));
        clusterLayout(x, z, { n: kinds.length, size: 4.5, seed: cellSeed(gx, gz, 77) & 1023 }).forEach((c, i) => {
          if (!free(c.x, c.z, 0.3)) return;
          if (kinds[i] === 'bush') { hydrangeaBush(c.x, c.z, { yaw: c.yaw, scale: c.scale * 0.92 }); LIFE_FLOWERS.push([c.x, c.z]); }
          else {
            const [pts, paint] = K[kinds[i]]();
            const isFoliage = kinds[i] === 'tuft' || kinds[i] === 'reeds';
            const h = worldPopup(pts, paint, { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * 0.92, sway: isFoliage ? 0.05 : 0, sink: 0.06 });
            if (isFoliage) {
              attachFoliageWind(h.pivot, {
                amp: kinds[i] === 'reeds' ? 0.30 : 0.22,
                height: kinds[i] === 'reeds' ? 3.8 : 2.2,
                flutter: 0.026
              });
            }
          }
        });
      }
    }
  }
}

// 预置第二章立体纸雕世界 + 机关（掀折页 & 拉纸舌）
const ch2World = createChapter2World({ H, bookRig, seatHandleOnPage, buildBubbleCard });
ch2World.setVisible(false);

// 预置两章所有落点暖灯与第二章烤炉灯（严格在 H.start() 前创建，恒定光源数量零重编译！）
const slotLampIdx = {};
const slotLamps = {};
for (const sid of SPOT_ORDER) {
  const s = SPOTS[sid];
  slotLampIdx[sid] = H.lamp(s.x, bookRig.pageHeight(s.x, 'ch1') + 2.6, s.z + 1.0, 0.0, 15) - 1;
}
const ch2SlotLampIdx = {};
const ch2SlotLamps = {};
for (const sid of CH2_SPOT_ORDER) {
  const s = CH2_SPOTS[sid];
  ch2SlotLampIdx[sid] = H.lamp(s.x, bookRig.pageHeight(s.x, 'ch2') + 2.6, s.z + 1.0, 0.0, 15) - 1;
}
const ch2OvenLampIdx = H.lamp(CH2_MILL_AT[0], bookRig.pageHeight(CH2_MILL_AT[0], 'ch2') + 2.2, CH2_MILL_AT[1] + 2.6, 0.0, 16) - 1;
let ch2OvenLamp = null;

// 预置 6 个可复用烟囱锚点（两章各 3 个落点）
const chimneyAnchors = {};
for (const sid of SPOT_ORDER) {
  const a = new THREE.Object3D();
  a.position.set(SPOTS[sid].x, bookRig.pageHeight(SPOTS[sid].x, 'ch1'), SPOTS[sid].z);
  a.rotation.x = Math.PI / 2;
  H.scene.add(a);
  a.updateMatrixWorld(true);
  chimneyAnchors[`1_${sid}`] = a;
}
for (const sid of CH2_SPOT_ORDER) {
  const a = new THREE.Object3D();
  a.position.set(CH2_SPOTS[sid].x, bookRig.pageHeight(CH2_SPOTS[sid].x, 'ch2'), CH2_SPOTS[sid].z);
  a.rotation.x = Math.PI / 2;
  H.scene.add(a);
  a.updateMatrixWorld(true);
  chimneyAnchors[`2_${sid}`] = a;
}

// 微互动粒子池
const pokeBursts = [];
const burstGeo = new THREE.PlaneGeometry(0.42, 0.26);
function clearPaperBursts() {
  for (let i = pokeBursts.length - 1; i >= 0; i--) {
    const b = pokeBursts[i];
    H.scene.remove(b.mesh);
    b.mesh.material.dispose();
  }
  pokeBursts.length = 0;
}
function spawnPaperBurst(x, y, z, colors, count = 10) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshLambertMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide });
    const m = new THREE.Mesh(burstGeo, mat);
    m.position.set(x + (Math.random() - 0.5) * 2.0, y + Math.random() * 1.3, z + (Math.random() - 0.5) * 1.6);
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    H.scene.add(m);
    pokeBursts.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 3.0,
      vy: 1.5 + Math.random() * 2.0,
      vz: (Math.random() - 0.5) * 2.4,
      life: 1.2 + Math.random() * 0.5
    });
  }
}

const life = createLife({
  scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 53, wind: [0.65, 0.32],
  groundY: (x, z) => bookRig.surfaceY(x, z, 'ch1')
});
// 雨丝与萤火虫随 moodBlendCurrent 平滑退场（雨夜活跃 -> 雨停转暖光淡去，彩蝶接棒飞出！）
life.fallers({ count: 65, cut: 'streak', streak: true, colors: ['#d6e4ea', '#b8ced9'], size: [0.22, 0.36], fall: [5.2, 7.6], land: 0.05, day: 0, night: 1 });
life.cloudShadows({ count: 4, day: 1, night: 0.35 });
life.flyers({ count: 10, colors: ['#ffe27a', '#ffbe55'], size: 0.14, anchors: LIFE_FLOWERS.slice(0, 8), roam: 1.9, glow: 1.65, day: 0, night: 1 });
life.puffs({
  at: Object.values(chimneyAnchors).map(a => ({ object: a, offset: [0, 0, 0] })),
  perEmitter: 3, life: 4.2, rise: 0.48, size: [0.22, 0.46], colors: ['#f4ead6', '#e8dcc4'], day: 1, night: 1
});
life.setNight(1.0);
life.reset(H.target);

// 第一章动态手绘溪水（支持 ?water=watercolor | layered 双方案对比）
const ch1Brook = createAnimatedBrook({ THREE, bookRig, brookX, bridgeZ, style: WATER_MODE });
ch1Brook.group.visible = false;
H.scene.add(ch1Brook.group);

// 第一章雨停暖光彩蝶（雨夜先藏身花丛，雨停转暖光后轻盈飞出、停花歇翅！）
const ch1Butterflies = createButterflyFlock({
  THREE, bookRig, spreadKey: 'ch1',
  anchors: LIFE_FLOWERS.length ? LIFE_FLOWERS : [[WILLOW_AT[0], WILLOW_AT[1]], [SPOTS.clearing.x, SPOTS.clearing.z]],
  count: 7,
  palette: [['#faf0d6', '#e8b36a'], ['#f7ddd0', '#d9765f'], ['#dceef5', '#78a8c7'], ['#e8f2dc', '#8fb578']],
  seed: 109,
});
ch1Butterflies.setVisibleImmediate(false);
H.scene.add(ch1Butterflies.group);

// 第一章空气动力学柳叶飘落
const ch1Leaves = createAerodynamicLeaves({
  THREE, bookRig, spreadKey: 'ch1',
  colors: ['#698c78', '#8ba88e', '#c9be96'],
  count: 16, seed: 311,
});
ch1Leaves.group.visible = false;
H.scene.add(ch1Leaves.group);

// 第二章专属飘浮蒲公英绒毛生态 + 秋日彩蝶 + 金秋飘落树叶
const lifeCh2 = createLife({
  scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 207, wind: [0.85, 0.28],
  groundY: (x, z) => bookRig.surfaceY(x, z, 'ch2')
});
lifeCh2.fallers({ count: 42, cut: 'disc', colors: ['#fffdf4', '#f7eed4', '#efe2bd'], size: [0.16, 0.28], fall: [0.45, 0.85], sway: 0.9, land: 2.5, day: 1, night: 1 });
lifeCh2.puffs({
  at: Object.values(chimneyAnchors).map(a => ({ object: a, offset: [0, 0, 0] })),
  perEmitter: 3, life: 4.2, rise: 0.48, size: [0.22, 0.46], colors: ['#f8efe0', '#efe2cc'], day: 1, night: 1
});
lifeCh2.setNight(0.10);
lifeCh2.reset(H.target);
if (lifeCh2?.group) lifeCh2.group.visible = false;

const ch2Butterflies = createButterflyFlock({
  THREE, bookRig, spreadKey: 'ch2',
  anchors: CH2_FLOWER_ANCHORS,
  count: 7,
  palette: [['#f7e2a8', '#d9843b'], ['#fbf2dc', '#cf5c42'], ['#f2d085', '#9c622b'], ['#f5e8cc', '#7b9c65']],
  seed: 217,
});
ch2Butterflies.setVisibleImmediate(false);
H.scene.add(ch2Butterflies.group);

const ch2Leaves = createAerodynamicLeaves({
  THREE, bookRig, spreadKey: 'ch2',
  colors: ['#d69c46', '#c45838', '#e3c068', '#8a995c'],
  count: 20, seed: 419,
});
ch2Leaves.group.visible = false;
H.scene.add(ch2Leaves.group);

// ---- 6. 多章翻书仪式状态机（封面 -> 目录 -> 第 1 章 <-> 第 2 章） ----
const CAM_CLOSED = { yaw: -16, pitch: 44, dist: 92, tx: 13.0, tz: -4.8 };
const CAM_TOC    = { yaw: 0,   pitch: 56, dist: 98, tx: 0.0,  tz: -4.6 };
const CAM_OPEN   = { yaw: 0,   pitch: 44, dist: 68, tx: 0.0,  tz: -5.4 };
const CAM_LOW    = { yaw: -22, pitch: 24, dist: 66, tx: 0.5,  tz: -5.2 };
const camGoal = { ...CAM_CLOSED };
const camCur  = { ...CAM_CLOSED };
const DEG = Math.PI / 180;

const CHAPTER_META = {
  1: {
    spread: 'ch1', vol: '第一卷 · 第一章', kicker: '《纸间微光》· 第一章',
    name: '雨声里的断桥',
    quote: '雨落溪谷，一只湿漉漉的小狐狸正守在断桥边。',
    openingLine: '细雨拍打着断桥，树下的小狐狸正缩着身子发抖。',
    spots: SPOTS, order: SPOT_ORDER, rings: spotRings, lamps: slotLamps,
    moodA: 'rainy_dusk', moodB: 'sheltered_warm',
  },
  2: {
    spread: 'ch2', vol: '第一卷 · 第二章', kicker: '《纸间微光》· 第二章',
    name: '停转的蒲公英磨坊',
    quote: '风停在山坡上，田鼠面包师的烤炉也凉了下来。',
    openingLine: '风车齿轮被枯枝卡住了——先掀开磨坊前的「枯枝小折页」，再折风帆、拉动书边红纸舌！',
    spots: CH2_SPOTS, order: CH2_SPOT_ORDER, rings: ch2SpotRings, lamps: ch2SlotLamps,
    moodA: 'autumn_calm', moodB: 'autumn_golden',
  },
};

let bookPhase = 'closed';
let activeChapter = 1;
let prefaceChapter = 1;
let currentSpread = 'preface1';
let turnState = { from: 'preface1', to: 'ch1', low: 'preface1', high: 'ch1', dir: 1, targetChapter: 1 };
let bookOpenCur = 0;
let leafTurnCur = 0;
let turnFoldDelay = 0;
let closeFoldDelay = 0;
let closingFromSpread = 'preface1';
let worldPopupsVisible = false;
let worldPopupsRaised = false;
let userCameraOverride = false;
let introTimerId = null;

// 跨章彩纸袋与同伴羁绊状态
const paperPouch = { red: 2, blue: 2, kraft: 2, seed: 2 };
let ch2Unlocked = true;
let foxCompanionBond = false;
let foxCompanionBonusGiven = false;
let ch2FlapBonusGiven = false;
let ch2MillPowered = false;
let ch2HasSail = false;
let ch2OvenWarmed = false;
let ch2Celebrated = false;

const slotsByCh = {
  1: { fox: null, clearing: null, brook: null },
  2: { mill: null, oven: null, meadow: null },
};
const slots = slotsByCh[1]; // 保留别名兼容第一章逻辑
const curMeta = () => CHAPTER_META[activeChapter];
const curSlots = () => slotsByCh[activeChapter];

let moodBlendCurrent = 0;
let moodBlendTarget = 0;
let foxIsHappy = false;
let foxHopTime = 0;
let bridgeGoalDone = false;
let bridgeRepaired = false;
let bothGoalsCelebrated = false;

// ---- 6b. 活体小狐狸自主移动与过河/乘船状态机 ----
const EAST_BANK_HOME = { x: BRIDGE_AT[0] + 6.4, z: BRIDGE_AT[1] + 5.2 };
const foxNav = {
  x: FOX_AT[0],
  z: FOX_AT[1],
  yaw: 0.38,
  goalKey: 'rain',
  waypoints: [],
  wpIdx: 0,
  walkPhase: 0,
  sailing: false,
  sailProgress: 0,
  lastExtraY: 0,
  patrolTimer: 0,
  patrolDir: 1,
};

function updateFoxNavigationPlan() {
  const brookSlot = slots.brook;
  const hasBrookBoat = Boolean(brookSlot && brookSlot.completed && !brookSlot.removing && brookSlot.formKey === 'boat');
  const clearingSlot = slots.clearing;
  const hasClearingHouse = Boolean(clearingSlot && clearingSlot.completed && !clearingSlot.removing && clearingSlot.formKey === 'house');
  const alreadyOnEastBank = foxNav.x > brookX(foxNav.z) + 2.2;

  // 1) 断桥修通（放了小屋）：若已在东岸则安稳留守东岸；否则先看小屋再沿西坡正口踏桥过河！
  if (bridgeRepaired) {
    if (foxNav.goalKey === 'bridge_cross') return;
    foxNav.goalKey = 'bridge_cross';
    foxNav.sailing = false;
    if (alreadyOnEastBank) {
      foxNav.waypoints = [{ x: EAST_BANK_HOME.x, z: EAST_BANK_HOME.z }];
      foxNav.wpIdx = 0;
      return;
    }
    const pts = [];
    if (hasClearingHouse) {
      pts.push({ x: SPOTS.clearing.x - 2.6, z: SPOTS.clearing.z + 2.0 });
    }
    pts.push(
      { x: BRIDGE_AT[0] - 5.6, z: BRIDGE_AT[1] - 2.2 },
      { x: BRIDGE_AT[0],       z: BRIDGE_AT[1],       bridgeDeck: true },
      { x: BRIDGE_AT[0] + 5.6, z: BRIDGE_AT[1] + 2.2 },
      { x: EAST_BANK_HOME.x,   z: EAST_BANK_HOME.z }
    );
    foxNav.waypoints = pts;
    foxNav.wpIdx = 0;
    return;
  }

  // 2) 断桥溪面放了纸船：若已在东岸则留守东岸；否则跑去登船划过雨溪！
  if (hasBrookBoat) {
    if (foxNav.goalKey === 'boat_cross') return;
    foxNav.goalKey = 'boat_cross';
    foxNav.sailing = false;
    foxNav.sailProgress = 0;
    if (alreadyOnEastBank) {
      foxNav.waypoints = [{ x: EAST_BANK_HOME.x, z: EAST_BANK_HOME.z }];
      foxNav.wpIdx = 0;
      return;
    }
    foxNav.waypoints = [
      { x: SPOTS.brook.x - 3.3, z: SPOTS.brook.z + 0.4 },
      { x: SPOTS.brook.x - 0.5, z: SPOTS.brook.z, boardBoat: true },
    ];
    foxNav.wpIdx = 0;
    return;
  }

  // 3) 替小狐狸避雨（未过河）：开心跑去伞下/灯旁躲雨！
  if (foxIsHappy) {
    const shelterSpotId = (slots.fox && slots.fox.completed && !slots.fox.removing && slots.fox.eval?.helpedFox)
      ? 'fox'
      : ((slots.clearing && slots.clearing.completed && !slots.clearing.removing && slots.clearing.eval?.helpedFox) ? 'clearing' : 'fox');
    const key = `shelter_${shelterSpotId}`;
    if (foxNav.goalKey === key) return;
    foxNav.goalKey = key;
    foxNav.sailing = false;
    const sp = SPOTS[shelterSpotId];
    foxNav.waypoints = [{ x: sp.x - 1.35, z: sp.z + 0.45 }];
    foxNav.wpIdx = 0;
    return;
  }

  // 4) 无庇护且未过河：乖乖跑回老柳树下原位
  if (foxNav.goalKey === 'rain') return;
  foxNav.goalKey = 'rain';
  foxNav.sailing = false;
  foxNav.waypoints = [{ x: FOX_AT[0], z: FOX_AT[1] }];
  foxNav.wpIdx = 0;
}

const coverPromptEl   = document.getElementById('cover-prompt');
const tocHintEl       = document.getElementById('toc-hint');
const tocHintMsgEl    = document.getElementById('toc-hint-msg');
const topStripEl      = document.getElementById('top-strip');
const pouchDockEl     = document.getElementById('pouch-dock');
const pouchChipsEl    = document.getElementById('pouch-chips');
const playWhisperEl   = document.getElementById('play-whisper');
const spotPopoverEl   = document.getElementById('spot-popover');
const popTitleEl      = document.getElementById('pop-title');
const popRoleEl       = document.getElementById('pop-role');
const popReclaimBtn   = document.getElementById('pop-reclaim-btn');
const popFormsEl      = document.getElementById('pop-forms');
const housePairBarEl  = document.getElementById('house-pair-bar');
const houseSlot0Btn   = document.getElementById('house-slot-0');
const houseSlot1Btn   = document.getElementById('house-slot-1');
const houseGoBtn      = document.getElementById('house-go-btn');
const popColorLabelEl = document.getElementById('pop-color-label');
const popColorDotsEl  = document.getElementById('pop-color-dots');
const dragStripEl     = document.getElementById('drag-strip');
const dragStripCardsEl = document.getElementById('drag-strip-cards');
const nextChapBtn     = document.getElementById('next-chapter-btn');
const prevChapBtn     = document.getElementById('prev-chapter-btn');
const switchCh2Btn    = document.getElementById('switch-ch2-btn');

function clearIntroTimer() {
  if (introTimerId !== null) { clearTimeout(introTimerId); introTimerId = null; }
}

function setEdgePromptVisible(el, vis) {
  el.classList.toggle('sleeping', !vis);
  el.inert = !vis;
}

function setChapterChromeActive(active) {
  topStripEl.classList.toggle('ui-sleeping', !active);
  pouchDockEl.classList.toggle('ui-sleeping', !active);
  topStripEl.inert = !active;
  pouchDockEl.inert = !active;
  if (UX_MODE === 'drag') {
    dragStripEl.classList.remove('hidden');
    dragStripEl.classList.toggle('ui-sleeping', !active);
    dragStripEl.inert = !active;
  }
  if (!active) {
    nextChapBtn.classList.add('hidden');
    placementUX.dismiss();
    paperPreviewGroup.visible = false;
    dragWorldPos = null;
  }
}

function syncChimneyAnchor(chNum, spotId) {
  const a = chimneyAnchors[`${chNum}_${spotId}`];
  if (!a) return;
  const sl = slotsByCh[chNum]?.[spotId];
  const ch = sl?.rig?.chimney;
  if (bookPhase === 'chapter' && activeChapter === chNum && worldPopupsVisible && sl && sl.completed && !sl.removing && sl.p >= 0.95 && ch?.object) {
    sl.group.updateMatrixWorld(true);
    ch.object.updateWorldMatrix(true, false);
    const wp = new THREE.Vector3(...(ch.offset || [0, 0, 0])).applyMatrix4(ch.object.matrixWorld);
    a.position.copy(wp);
    a.rotation.x = 0;
  } else {
    a.rotation.x = Math.PI / 2;
  }
  a.updateMatrixWorld(true);
}

function syncAllChimneys() {
  for (const sid of SPOT_ORDER) syncChimneyAnchor(1, sid);
  for (const sid of CH2_SPOT_ORDER) syncChimneyAnchor(2, sid);
}

function setAllCutoutsVisibility(vis) {
  worldPopupsVisible = vis;
  const showCh1 = vis && activeChapter === 1;
  const showCh2 = vis && activeChapter === 2;

  for (const h of worldHinges) {
    if (h === foxWishBubble) h.group.visible = showCh1 && !foxIsHappy;
    else if (h === bridgeWishBubble) h.group.visible = showCh1 && !bridgeGoalDone;
    else if (h === clearingHintBubble) h.group.visible = showCh1 && !bothGoalsCelebrated && !(slotsByCh[1].clearing && !slotsByCh[1].clearing.removing);
    else h.group.visible = showCh1;
  }
  if (foxHappyBubble) foxHappyBubble.group.visible = showCh1 && foxIsHappy;
  if (bridgeRepairHandle) bridgeRepairHandle.group.visible = showCh1 && bridgeRepaired;

  ch2World.setVisible(showCh2, { hasSail: ch2HasSail, ovenWarmed: ch2OvenWarmed });
  ch1Brook.group.visible = showCh1;
  if (!showCh1) ch1Brook.resetWake();
  ch1Leaves.group.visible = showCh1;
  ch2Leaves.group.visible = showCh2;
  if (!showCh1) ch1Butterflies.setVisibleImmediate(false);
  if (!showCh2) ch2Butterflies.setVisibleImmediate(false);

  if (!showCh1) {
    for (const spec of sceneLanternSpecs) {
      if (spec.light) { spec.light.userData.k = 0; spec.light.intensity = 0; }
    }
  }
  if (!showCh2 && ch2OvenLamp) {
    ch2OvenLamp.userData.k = 0; ch2OvenLamp.intensity = 0;
  }

  for (const chNum of [1, 2]) {
    const showThis = vis && activeChapter === chNum;
    for (const sid of CHAPTER_META[chNum].order) {
      if (slotsByCh[chNum][sid]?.group) slotsByCh[chNum][sid].group.visible = showThis;
      const lmp = CHAPTER_META[chNum].lamps[sid];
      if (!showThis && lmp) { lmp.userData.k = 0; lmp.intensity = 0; }
    }
  }
  syncAllChimneys();
}

function foldActiveChapterPopups(up) {
  if (activeChapter === 1) {
    const maxOrder = worldHinges.length ? Math.max(...worldHinges.map(h => h.order)) : 0;
    for (const h of worldHinges) {
      if (up && h === foxWishBubble && foxIsHappy) continue;
      if (up && h === bridgeWishBubble && bridgeGoalDone) continue;
      if (up && h === clearingHintBubble && (bothGoalsCelebrated || (slotsByCh[1].clearing && !slotsByCh[1].clearing.removing))) continue;
      const delay = up ? (0.04 + h.order * 0.055 + h.jit) : ((maxOrder - h.order) * 0.022);
      H.fold(h, up, delay);
    }
    if (foxHappyBubble) H.fold(foxHappyBubble, up && foxIsHappy, up ? 0.2 : 0);
    if (bridgeRepairHandle) H.fold(bridgeRepairHandle, up && bridgeRepaired, up ? 0.2 : 0);
  } else {
    ch2World.foldAll(up, { hasSail: ch2HasSail, ovenWarmed: ch2OvenWarmed });
  }
  for (const sid of curMeta().order) {
    const sl = curSlots()[sid];
    if (sl && !sl.removing) { sl.target = up ? 1 : 0; sl.auto = true; }
  }
}

function updateSpotRingVisuals(t = 0) {
  const st = placementUX.state;
  const focusSpot = st.openSpotId || st.dragSnapSpotId || st.hoveredSpotId;
  for (const chNum of [1, 2]) {
    const meta = CHAPTER_META[chNum];
    const showRings = bookPhase === 'chapter' && activeChapter === chNum;
    for (const sid of meta.order) {
      const m = meta.rings[sid];
      const active = showRings && sid === focusSpot;
      const hasItem = Boolean(slotsByCh[chNum][sid] && !slotsByCh[chNum][sid].removing);
      m.visible = showRings;
      if (active) {
        m.material.color.set('#bf5438');
        m.material.opacity = 0.92;
      } else if (hasItem) {
        m.material.color.set('#3e6453');
        m.material.opacity = 0.34;
      } else {
        // 空落点柔和呼吸，自然指引玩家轻点折纸
        m.material.color.set('#594331');
        m.material.opacity = 0.44 + 0.14 * Math.sin(t * 2.4 + sid.length);
      }
    }
  }
}

function syncBookState() {
  const isTurning = bookPhase === 'turning' && turnFoldDelay <= 0;
  bookRig.sync({
    bookPhase,
    bookOpenCur,
    leafTurnCur,
    currentSpread: bookPhase === 'closing_book' ? closingFromSpread : currentSpread,
    turnLowSpread: turnState.low,
    turnHighSpread: turnState.high,
    turnVisible: isTurning,
  });
  const isCh1 = bookPhase === 'chapter' && activeChapter === 1;
  const isCh2 = bookPhase === 'chapter' && activeChapter === 2;
  if (life?.group) life.group.visible = isCh1;
  if (lifeCh2?.group) lifeCh2.group.visible = isCh2;
  ch1Brook.group.visible = isCh1;
  ch1Leaves.group.visible = isCh1;
  ch2Leaves.group.visible = isCh2;
  if (!isCh1) ch1Butterflies.setVisibleImmediate(false);
  if (!isCh2) ch2Butterflies.setVisibleImmediate(false);
  updateSpotRingVisuals();
}

function triggerOpenCover() {
  if (bookPhase !== 'closed') return;
  clearIntroTimer();
  bookPhase = 'opening_cover';
  prefaceChapter = 1;
  currentSpread = 'preface1';
  closingFromSpread = 'preface1';
  userCameraOverride = false;
  setEdgePromptVisible(coverPromptEl, false);
  dom.classList.remove('hover-link');
  H.recordFlap({ size: 1.0, up: true, pan: 0, distance: 1, key: 'book_cover_open' });
}

const SPREAD_RANK = { toc: 0, preface1: 0, ch1: 1, preface2: 2, ch2: 3 };

function beginPageTurn(fromSpread, toSpread) {
  clearIntroTimer();
  clearPaperBursts();
  placementUX.dismiss();
  paperPreviewGroup.visible = false;
  dragWorldPos = null;
  tabDragState = null;
  ptrState = null;
  dom.classList.remove('hover-link');
  setEdgePromptVisible(tocHintEl, false);
  setChapterChromeActive(false);
  userCameraOverride = false;

  const dir = SPREAD_RANK[toSpread] >= SPREAD_RANK[fromSpread] ? 1 : -1;
  const targetChapter = (toSpread === 'ch2' || toSpread === 'preface2') ? 2 : 1;
  turnState = {
    from: fromSpread,
    to: toSpread,
    low: dir > 0 ? fromSpread : toSpread,
    high: dir > 0 ? toSpread : fromSpread,
    dir,
    targetChapter,
  };

  if (worldPopupsRaised) {
    worldPopupsRaised = false;
    foldActiveChapterPopups(false);
    turnFoldDelay = 0.40;
  } else {
    turnFoldDelay = 0;
  }

  bookPhase = 'turning';
  leafTurnCur = dir > 0 ? 0 : 1;
  syncAllChimneys();
  H.recordFlap({ size: 0.85, up: dir > 0, pan: dir * 0.15, distance: 1, key: `turn_${fromSpread}_${toSpread}` });
}

// 展示当前章节序言页，约 2.6 秒后自动翻入立体故事页（也可随时轻点右页立即翻开）
function enterPrefaceSpread(chNum, { autoTurn = true } = {}) {
  clearIntroTimer();
  prefaceChapter = chNum;
  currentSpread = chNum === 2 ? 'preface2' : 'preface1';
  bookPhase = 'preface';
  userCameraOverride = false;
  const m = CHAPTER_META[chNum];
  if (tocHintMsgEl) {
    tocHintMsgEl.textContent = `正在翻阅「${m.name}」序言，稍后自动翻开立体页…`;
  }
  setEdgePromptVisible(tocHintEl, true);
  if (autoTurn) {
    introTimerId = setTimeout(() => {
      introTimerId = null;
      if (bookPhase === 'preface' && prefaceChapter === chNum) {
        advanceFromPreface();
      }
    }, 2600);
  }
}

function advanceFromPreface() {
  if (bookPhase !== 'preface') return;
  const fromSp = prefaceChapter === 2 ? 'preface2' : 'preface1';
  const toSp   = prefaceChapter === 2 ? 'ch2' : 'ch1';
  beginPageTurn(fromSp, toSp);
}

// 翻页落地瞬间直接进入立体场景并自动立起所有纸雕（零多余点击、零阻塞弹窗！）
function enterChapterScene(chNum) {
  clearIntroTimer();
  activeChapter = chNum;
  currentSpread = CHAPTER_META[chNum].spread;
  bookPhase = 'chapter';
  userCameraOverride = false;

  // 第一章达成「小狐狸同行」首次踏入第二章：小狐狸赠送 +1 暖红纸！
  if (activeChapter === 2 && foxCompanionBond && !foxCompanionBonusGiven) {
    foxCompanionBonusGiven = true;
    paperPouch.red += 1;
  }

  // 进入章节保持画面极致清爽：不默认弹出任何折纸面板，玩家轻点书页圆环即就地展开！
  placementUX.dismiss();

  const m = curMeta();
  document.getElementById('story-kicker').textContent = m.kicker;
  document.getElementById('story-title').textContent = m.name;
  prevChapBtn.classList.toggle('hidden', activeChapter !== 2);
  switchCh2Btn.classList.toggle('hidden', activeChapter !== 1);

  setAllCutoutsVisibility(true);
  worldPopupsRaised = true;
  foldActiveChapterPopups(true);
  setChapterChromeActive(true);
  recomputeSceneState(activeChapter === 2 && foxCompanionBond ? '小狐狸摇着红围巾跟来了第二章，还替你多带了 1 张暖红纸！先掀开磨坊前的「枯枝小折页」试试吧。' : m.openingLine);
  // 重返已有进度的章节时，立刻同步当前天光与雨停状态，避免闪回 1~2 秒暴雨黑夜与萤火虫！
  moodBlendCurrent = moodBlendTarget;
  H.mixMood(m.moodA, m.moodB, moodBlendCurrent);
  if (activeChapter === 1) {
    life.setNight(Math.max(0, 1 - moodBlendCurrent * 1.12));
    ch1Brook.resetWake();
  }
  renderPlacementUI();
  updateSpotRingVisuals();
}

function triggerCloseBook() {
  if (bookPhase === 'closed' || bookPhase === 'closing_book') return;
  clearIntroTimer();
  clearPaperBursts();
  placementUX.dismiss();
  paperPreviewGroup.visible = false;
  dragWorldPos = null;
  tabDragState = null;
  ptrState = null;
  dom.classList.remove('hover-link');
  closingFromSpread = bookPhase === 'preface' ? (prefaceChapter === 2 ? 'preface2' : 'preface1') : currentSpread;
  turnFoldDelay = 0;
  setEdgePromptVisible(tocHintEl, false);
  setChapterChromeActive(false);
  userCameraOverride = false;
  if (worldPopupsRaised) {
    worldPopupsRaised = false;
    foldActiveChapterPopups(false);
    closeFoldDelay = 0.36;
  } else {
    closeFoldDelay = 0;
  }
  bookPhase = 'closing_book';
  syncAllChimneys();
  H.recordFlap({ size: 1.0, up: false, pan: 0, distance: 1, key: 'book_cover_close' });
}

// ---- 7. 相机控制器与 3D 射线交互（含 3D 目录多章点击 + 第二章掀折页 & 拖拉纸舌） ----
let ptrState = null;
let tabDragState = null;
let freezeTurnAt = null;

H.setCameraController((t, dt, { camera, target, lights, fitShadow, shadowAt, setFocus }) => {
  const stepDt = Math.min(dt, 0.05);

  if (bookPhase === 'opening_cover') {
    bookOpenCur = Math.min(1, bookOpenCur + stepDt * 0.72);
    if (bookOpenCur >= 1) {
      enterPrefaceSpread(1, { autoTurn: true });
    }
  } else if (bookPhase === 'turning') {
    if (turnFoldDelay > 0) {
      turnFoldDelay = Math.max(0, turnFoldDelay - stepDt);
      if (turnFoldDelay === 0) setAllCutoutsVisibility(false);
    } else if (freezeTurnAt !== null) {
      leafTurnCur = freezeTurnAt;
    } else if (turnState.dir > 0) {
      leafTurnCur = Math.min(1, leafTurnCur + stepDt * 0.96);
      if (leafTurnCur >= 1) {
        if (turnState.to === 'preface2') enterPrefaceSpread(2, { autoTurn: true });
        else enterChapterScene(turnState.targetChapter);
      }
    } else {
      leafTurnCur = Math.max(0, leafTurnCur - stepDt * 1.02);
      if (leafTurnCur <= 0) {
        if (turnState.to === 'preface1' || turnState.to === 'toc') enterPrefaceSpread(1, { autoTurn: true });
        else enterChapterScene(turnState.targetChapter);
      }
    }
  } else if (bookPhase === 'closing_book') {
    if (closeFoldDelay > 0) {
      closeFoldDelay = Math.max(0, closeFoldDelay - stepDt);
      if (closeFoldDelay === 0 && worldPopupsVisible) setAllCutoutsVisibility(false);
    } else {
      bookOpenCur = Math.max(0, bookOpenCur - stepDt * 0.76);
      if (bookOpenCur < 0.50 && worldPopupsVisible) setAllCutoutsVisibility(false);
      if (bookOpenCur <= 0) {
        bookPhase = 'closed';
        currentSpread = 'preface1';
        leafTurnCur = 0;
        setAllCutoutsVisibility(false);
        setEdgePromptVisible(coverPromptEl, true);
      }
    }
  }

  syncBookState();

  if (!userCameraOverride) {
    let dst = CAM_CLOSED;
    if (bookPhase === 'opening_cover' || bookPhase === 'closing_book') {
      const kCam = sm(0.06, 1.0, bookOpenCur);
      const isPrefClose = closingFromSpread === 'preface1' || closingFromSpread === 'preface2' || closingFromSpread === 'toc';
      const openRef = isPrefClose ? CAM_TOC : CAM_OPEN;
      dst = {
        yaw:   CAM_CLOSED.yaw   + (openRef.yaw   - CAM_CLOSED.yaw)   * kCam,
        pitch: CAM_CLOSED.pitch + (openRef.pitch - CAM_CLOSED.pitch) * kCam,
        dist:  CAM_CLOSED.dist  + (openRef.dist  - CAM_CLOSED.dist)  * kCam,
        tx:    CAM_CLOSED.tx    + (openRef.tx    - CAM_CLOSED.tx)    * kCam,
        tz:    CAM_CLOSED.tz    + (openRef.tz    - CAM_CLOSED.tz)    * kCam,
      };
    } else if (bookPhase === 'preface' || (bookPhase === 'turning' && (turnState.to === 'preface1' || turnState.to === 'preface2'))) {
      dst = CAM_TOC;
    } else if (bookPhase === 'turning' || bookPhase === 'chapter') {
      dst = CAM_OPEN;
    }
    Object.assign(camGoal, dst);
  }

  const k = 1 - Math.exp(-stepDt * 7.2);
  camCur.yaw   += (camGoal.yaw   - camCur.yaw)   * k;
  camCur.pitch += (camGoal.pitch - camCur.pitch) * k;
  camCur.dist  += (camGoal.dist  - camCur.dist)  * k;
  camCur.tx    += (camGoal.tx    - camCur.tx)    * k;
  camCur.tz    += (camGoal.tz    - camCur.tz)    * k;

  target.set(camCur.tx, 2.2, camCur.tz);
  const yawRad = (camCur.yaw + Math.sin(t * 0.22) * 0.24) * DEG;
  const pitRad = (camCur.pitch + Math.sin(t * 0.17) * 0.14) * DEG;
  camera.position.set(
    target.x + Math.sin(yawRad) * Math.cos(pitRad) * camCur.dist,
    target.y + Math.sin(pitRad) * camCur.dist,
    target.z + Math.cos(yawRad) * Math.cos(pitRad) * camCur.dist
  );
  camera.lookAt(target);
  setFocus(target.x, target.y, target.z);
  if (target.distanceTo(shadowAt) > 2.5) {
    shadowAt.copy(target);
    fitShadow(lights, shadowAt);
  }
});

const dom = H.renderer.domElement;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function setRayFromEvent(e) {
  const rect = dom.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, H.camera);
}

function resolvePullTabRelease(pullVal) {
  if (activeChapter !== 2) return;
  if (!ch2World.isFlapOpen()) {
    ch2World.triggerJamShake();
    ch2World.setTabTarget(0.0);
    H.recordFlap({ size: 0.45, up: false, pan: 0.5, distance: 1, key: 'mill_jam' });
    document.getElementById('story-line').textContent = '风车齿轮咯吱卡住了！先点磨坊前的「枯枝小折页」掀开清理吧。';
    return;
  }
  if (!ch2HasSail) {
    ch2World.setTabTarget(0.35);
    H.recordFlap({ size: 0.45, up: true, pan: 0.5, distance: 1, key: 'mill_weak' });
    document.getElementById('story-line').textContent = '齿轮畅通了，但风轮缺风帆——在「风车塔旁」折纸鹤或纸伞，再拉纸舌！';
    return;
  }
  if (pullVal >= 0.45) {
    ch2World.setTabTarget(1.0);
    ch2MillPowered = true;
    H.recordFlap({ size: 0.9, up: true, pan: 0.45, distance: 1, key: 'mill_spin' });
    spawnPaperBurst(CH2_MILL_AT[0], bookRig.pageHeight(CH2_MILL_AT[0], 'ch2') + 5.2, CH2_MILL_AT[1] + 2.2, ['#fffdf4', '#f7eed4', '#e8ca86'], 16);
    recomputeSceneState('纸舌拉到位，大风车呼呼飞转起来，蒲公英绒毛漫天飞舞，面包吊篮缓缓升起！');
    renderPlacementUI();
  } else {
    ch2World.setTabTarget(0.0);
  }
}

function hitTestPlacedSlot(rc) {
  const m = curMeta();
  let bestSpot = null, bestDist = Infinity;
  for (const sid of m.order) {
    const sl = curSlots()[sid];
    if (!sl || sl.removing || !sl.group || !sl.group.visible) continue;
    const hits = rc.intersectObject(sl.group, true);
    if (hits.length > 0 && hits[0].distance < bestDist) {
      bestDist = hits[0].distance;
      bestSpot = sid;
    }
  }
  return bestSpot;
}

function findNearestSnapSpot(wx, wz, radius = 4.8) {
  const m = curMeta();
  let best = null, bestD = radius;
  for (const sid of m.order) {
    const s = m.spots[sid];
    const d = Math.hypot(wx - s.x, wz - s.z);
    if (d < bestD) { bestD = d; best = sid; }
  }
  return best;
}

dom.addEventListener('contextmenu', (e) => e.preventDefault());
dom.addEventListener('pointerdown', (e) => {
  // 第二章：按住 3D 书边红纸舌时进入专属拖拽模式（不旋转视角）
  if (bookPhase === 'chapter' && activeChapter === 2 && e.button === 0) {
    setRayFromEvent(e);
    if (raycaster.intersectObject(ch2World.pullTabMesh, false).length > 0) {
      placementUX.dismiss();
      tabDragState = { startX: e.clientX, startPull: ch2World.getTabPull(), moved: 0 };
      return;
    }
  }
  ptrState = { x: e.clientX, y: e.clientY, moved: 0, pan: e.button === 2 || e.shiftKey };
});

window.addEventListener('pointermove', (e) => {
  // A/B 实验模式 (?ux=drag)：拖纸在 3D 书页上方滑动并磁吸圆环
  if (placementUX.state.mode === 'dragging') {
    setRayFromEvent(e);
    if (raycaster.ray.intersectPlane(_dragPlane, _dragHit)) {
      const clampedX = THREE.MathUtils.clamp(_dragHit.x, -BOOK_DIM.halfW + 1.5, BOOK_DIM.halfW - 1.5);
      const clampedZ = THREE.MathUtils.clamp(_dragHit.z, BOOK_DIM.z0 + 1.5, BOOK_DIM.z1 - 1.5);
      dragWorldPos = { x: clampedX, z: clampedZ };
      const prevSnap = placementUX.state.dragSnapSpotId;
      const snap = findNearestSnapSpot(clampedX, clampedZ, 4.8);
      placementUX.updateDragSnap(snap);
      if (snap && snap !== prevSnap) {
        H.recordFlap({ size: 0.25, up: true, pan: clampedX / 28, distance: 1, key: `snap_${snap}` });
      }
    }
    return;
  }

  if (tabDragState) {
    const dx = e.clientX - tabDragState.startX;
    tabDragState.moved = Math.max(tabDragState.moved, Math.abs(dx));
    const nextPull = Math.min(1, Math.max(0, tabDragState.startPull + dx / 110));
    ch2World.setTabTarget(nextPull);
    return;
  }

  if (!ptrState && e.target === dom) {
    if (bookPhase === 'preface') {
      setRayFromEvent(e);
      dom.classList.toggle('hover-link', bookRig.hitTestRightPage(raycaster));
      return;
    }
    if (bookPhase === 'closed') {
      setRayFromEvent(e);
      const hit = raycaster.intersectObjects([bookRig.frontCoverMesh, bookRig.frontBoardMesh], false).length > 0;
      dom.classList.toggle('hover-link', hit);
      return;
    }
    if (bookPhase === 'chapter') {
      setRayFromEvent(e);
      const ringHits = raycaster.intersectObjects(Object.values(curMeta().rings), false);
      const placedHit = hitTestPlacedSlot(raycaster);
      const hoverSpot = placedHit || (ringHits.length > 0 ? ringHits[0].object.userData.spotId : null);
      placementUX.setHoveredSpot(hoverSpot);
      let hitAny = Boolean(hoverSpot);
      if (!hitAny && activeChapter === 2) {
        hitAny = raycaster.intersectObjects([ch2World.flapLidMesh, ch2World.pullTabMesh], false).length > 0;
      }
      dom.classList.toggle('hover-link', hitAny);
      return;
    }
    placementUX.setHoveredSpot(null);
    dom.classList.remove('hover-link');
    return;
  }

  if (!ptrState) return;
  const dx = e.clientX - ptrState.x, dy = e.clientY - ptrState.y;
  ptrState.x = e.clientX; ptrState.y = e.clientY;
  ptrState.moved += Math.abs(dx) + Math.abs(dy);
  if (bookPhase !== 'chapter' && bookPhase !== 'preface' && bookPhase !== 'closed') return;
  if (ptrState.moved > 4) userCameraOverride = true;
  if (ptrState.pan) {
    const yawR = camCur.yaw * DEG, scale = camCur.dist * 0.0014;
    camGoal.tx = THREE.MathUtils.clamp(camGoal.tx - (dx * Math.cos(yawR) + dy * Math.sin(yawR)) * scale, -22, 22);
    camGoal.tz = THREE.MathUtils.clamp(camGoal.tz - (-dx * Math.sin(yawR) + dy * Math.cos(yawR)) * scale, -22, 12);
  } else {
    camGoal.yaw   = THREE.MathUtils.clamp(camGoal.yaw - dx * 0.24, -72, 72);
    camGoal.pitch = THREE.MathUtils.clamp(camGoal.pitch + dy * 0.18, 22, 68);
  }
});

let willowShake = 0;
let lanternShake = 0;
let bridgeShake = 0;
let foxPokeHop = 0;

window.addEventListener('pointerup', (e) => {
  if (placementUX.state.mode === 'dragging') {
    dragWorldPos = null;
    placementUX.endDrag(true);
    return;
  }

  if (tabDragState) {
    const wasClick = tabDragState.moved < 8;
    const finalPull = wasClick ? 1.0 : ch2World.getTabTarget();
    tabDragState = null;
    resolvePullTabRelease(finalPull);
    return;
  }

  if (!ptrState) return;
  const wasClick = ptrState.moved < 6 && !ptrState.pan;
  ptrState = null;
  if (!wasClick || e.target !== dom) return;

  setRayFromEvent(e);

  if (bookPhase === 'closed') {
    if (raycaster.intersectObjects([bookRig.frontCoverMesh, bookRig.frontBoardMesh], false).length > 0) {
      triggerOpenCover();
    }
    return;
  }

  if (bookPhase === 'preface') {
    if (bookRig.hitTestRightPage(raycaster)) advanceFromPreface();
    return;
  }

  if (bookPhase !== 'chapter') return;

  // 第二章实体纸艺机关最高优先：掀折页（点开直接掀 140°）
  if (activeChapter === 2 && raycaster.intersectObject(ch2World.flapLidMesh, false).length > 0) {
    placementUX.dismiss();
    const firstOpen = ch2World.openFlap();
    H.recordFlap({ size: 0.72, up: true, pan: 0.2, distance: 1, key: 'ch2_flap_open' });
    const [fx, fz] = ch2World.flapPos;
    ch2Butterflies.startleNear(fx, fz, 8.0);
    spawnPaperBurst(fx, bookRig.pageHeight(fx, 'ch2') + 1.0, fz, ['#c45338', '#d9c59e', '#8b6343'], 12);
    if (firstOpen && !ch2FlapBonusGiven) {
      ch2FlapBonusGiven = true;
      paperPouch.kraft += 1;
      recomputeSceneState('你掀开枯枝小折页，卡死的齿轮哗啦松开了，还在暗格里捡到 +1 张牛皮纸！');
    } else {
      recomputeSceneState('齿轮暗格已经清干净了，折好风帆后向右拉动书边红纸舌即可启动风车！');
    }
    renderPlacementUI();
    return;
  }

  // 通用优先：直接点击已放好的 3D 纸雕（就地弹出换纸 / 收回纸盘！）或点击 3 个地面圆环
  const placedSpotHit = hitTestPlacedSlot(raycaster);
  if (placedSpotHit) {
    placementUX.openSpot(placedSpotHit);
    return;
  }
  const ringHits = raycaster.intersectObjects(Object.values(curMeta().rings), false);
  if (ringHits.length > 0) {
    placementUX.openSpot(ringHits[0].object.userData.spotId);
    return;
  }

  // ---- 第二章角色微互动 ----
  if (activeChapter === 2) {
    if (raycaster.intersectObject(ch2World.mouseHandle.group, true).length > 0) {
      H.recordFlap({ size: 0.35, up: true, pan: 0.1, distance: 1, key: 'poke_mouse' });
      placementUX.openSpot('oven');
      document.getElementById('story-line').textContent = (ch2MillPowered && ch2OvenWarmed)
        ? '田鼠面包师开心地捧出刚出炉的热面包：“多亏了你的折纸，整个山坡都香喷喷的！”'
        : '田鼠面包师擦擦厨师帽：“掀开枯枝、让风车转起来，再帮我烘暖烤炉好吗？”';
      return;
    }
    if (raycaster.intersectObject(ch2World.millHandle.group, true).length > 0) {
      placementUX.openSpot('mill');
      document.getElementById('story-line').textContent = ch2MillPowered
        ? '大风车正迎着暖风呼呼旋转，把磨好的麦粉送进面包房！'
        : '磨坊大风车一动不动——掀开前方枯枝小折页，在「风车塔旁」折纸鹤/纸伞，再拉动书边红纸舌！';
      return;
    }
    placementUX.dismiss();
    return;
  }

  // ---- 第一章微互动 ----
  if (raycaster.intersectObjects([foxHandle.group, foxWishBubble.group, foxHappyBubble.group], true).length > 0) {
    foxPokeHop = 1.0;
    H.recordFlap({ size: 0.35, up: true, pan: -0.3, distance: 1, key: 'poke_fox' });
    placementUX.openSpot('fox');
    document.getElementById('story-line').textContent = foxIsHappy
      ? '小狐狸摇了摇红围巾，眼睛弯成了暖融融的月牙。'
      : '小狐狸抖了抖湿润的耳朵，轻轻望向身旁的圆环。';
    return;
  }

  if (raycaster.intersectObject(willowHandle.group, true).length > 0) {
    willowShake = 1.0;
    if (moodBlendCurrent > 0.42) ch1Butterflies.startleNear(WILLOW_AT[0], WILLOW_AT[1], 8.5);
    H.recordFlap({ size: 0.65, up: true, pan: -0.45, distance: 1.2, key: 'poke_willow' });
    spawnPaperBurst(WILLOW_AT[0], bookRig.pageHeight(WILLOW_AT[0]) + 6.5, WILLOW_AT[1], [C.willow, C.willowAccA, C.willowAccB], 12);
    document.getElementById('story-line').textContent = '老柳树轻轻一颤，几片青色纸叶打着旋儿落了下来。';
    placementUX.dismiss();
    return;
  }

  if (raycaster.intersectObject(lanternHandle.group, true).length > 0) {
    lanternShake = 1.0;
    H.recordFlap({ size: 0.3, up: true, pan: -0.5, distance: 1, key: 'poke_lantern' });
    spawnPaperBurst(FOX_AT[0] - 2.9, bookRig.pageHeight(FOX_AT[0] - 2.9) + 2.6, FOX_AT[1] + 1.3, [C.lampGlow, '#fff3cf'], 7);
    document.getElementById('story-line').textContent = '石灯里的暖火跳动了一下，映亮了脚边的青石路。';
    placementUX.dismiss();
    return;
  }

  if (raycaster.intersectObjects([bridgeHandle.group, bridgeWishBubble.group], true).length > 0) {
    bridgeShake = 1.0;
    H.recordFlap({ size: 0.55, up: false, pan: 0.45, distance: 1.3, key: 'poke_bridge' });
    spawnPaperBurst(BRIDGE_AT[0], bookRig.pageHeight(BRIDGE_AT[0]) + 1.2, BRIDGE_AT[1], [C.ripple, C.brook, '#f0f5f7'], 10);
    placementUX.openSpot('brook');
    document.getElementById('story-line').textContent = '木桥在雨水中轻轻晃动，在「断桥溪面」折纸船，或在「溪畔空地」双纸合折小屋都能帮它过河。';
    return;
  }

  if (clearingHintBubble && clearingHintBubble.group.visible && raycaster.intersectObject(clearingHintBubble.group, true).length > 0) {
    placementUX.openSpot('clearing');
    document.getElementById('story-line').textContent = '这片宽敞草坪可以双纸合折「小屋」（同时避雨并修桥），也可以自由摆放纸灯或纸鹤装点故事。';
    return;
  }

  // 点击空白书页或桌面，轻巧收起就地纸盘
  placementUX.dismiss();
});

dom.addEventListener('wheel', (e) => {
  if (bookPhase !== 'chapter' && bookPhase !== 'preface' && bookPhase !== 'closed') return;
  e.preventDefault();
  userCameraOverride = true;
  camGoal.dist = THREE.MathUtils.clamp(camGoal.dist * Math.exp(e.deltaY * 0.001), 24, 110);
}, { passive: false });

dom.addEventListener('dblclick', () => {
  if (bookPhase === 'chapter') { userCameraOverride = true; Object.assign(camGoal, CAM_OPEN); }
  else if (bookPhase === 'preface') { userCameraOverride = true; Object.assign(camGoal, CAM_TOC); }
  else if (bookPhase === 'closed') { userCameraOverride = true; Object.assign(camGoal, CAM_CLOSED); }
});

window.addEventListener('pointercancel', () => {
  if (placementUX.state.mode === 'dragging') { dragWorldPos = null; placementUX.endDrag(false); }
  if (tabDragState) { const v = ch2World.getTabTarget(); tabDragState = null; resolvePullTabRelease(v); }
  ptrState = null;
});
window.addEventListener('blur', () => {
  if (placementUX.state.mode === 'dragging') { dragWorldPos = null; placementUX.endDrag(false); }
  tabDragState = null;
  ptrState = null;
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && bookPhase === 'chapter') {
    placementUX.dismiss();
  } else if (e.key === 'Enter' && bookPhase === 'preface' && document.activeElement === document.body) {
    advanceFromPreface();
  }
});

// ---- 8. 极简就地折纸系统（与 placementUX.js 纯状态机绑定，零确定按钮！） ----
function removeSlot(chNum, spotId, refund = false) {
  const sl = slotsByCh[chNum]?.[spotId];
  if (!sl) return;
  if (refund && !sl.refunded && sl.paperIds) {
    sl.refunded = true;
    for (const pid of sl.paperIds) paperPouch[pid] = (paperPouch[pid] || 0) + 1;
  }
  if (sl.group) {
    H.scene.remove(sl.group);
    sl.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
      for (const m of mats) {
        if (m.map && m.map !== H.paper.map) m.map.dispose();
        if (m.normalMap && m.normalMap !== H.paper.normalMap) m.normalMap.dispose();
        if (m.emissiveMap && m.emissiveMap !== H.paper.map) m.emissiveMap.dispose();
        m.dispose();
      }
    });
  }
  slotsByCh[chNum][spotId] = null;
  syncChimneyAnchor(chNum, spotId);
}

function evaluatePlacement(formKey, papers, spotId) {
  const ids = papers.map(p => p.id);
  if (formKey === 'house') {
    if (spotId === 'brook') {
      return {
        helpedFox: true, crossBridge: true, repairBridge: true, warmLamp: 8.2, warmMood: 1.0,
        text: '双纸合折的暖屋横跨溪面，化作温暖的木廊桥，小狐狸欢快地跑了过去。'
      };
    }
    return {
      helpedFox: true, crossBridge: true, repairBridge: true, warmLamp: 8.2, warmMood: 1.0,
      text: '双纸折成的暖屋亮起窗灯，烘暖了小狐狸，多余的木梁也顺势接通了断桥。'
    };
  }
  if (formKey === 'umbrella') {
    if (spotId === 'fox') {
      return {
        helpedFox: true, crossBridge: false, repairBridge: false, warmLamp: ids.includes('red') ? 4.8 : 2.6, warmMood: 0.62,
        text: '纸伞在小狐狸头顶轻轻撑开，雨滴顺着伞沿滑落，它终于不再发抖。'
      };
    }
    if (spotId === 'brook') {
      return {
        helpedFox: false, crossBridge: false, repairBridge: false, warmLamp: 1.5, warmMood: 0.18,
        text: '倒扣的纸伞在溪面上打着转儿漂浮，像一叶顽皮的伞舟。'
      };
    }
    return {
      helpedFox: true, crossBridge: false, repairBridge: false, warmLamp: 2.5, warmMood: 0.45,
      text: '纸伞立在溪畔空地上，小狐狸踮脚凑近伞檐，躲开了细密雨丝。'
    };
  }
  if (formKey === 'boat') {
    if (spotId === 'brook') {
      return {
        helpedFox: false, crossBridge: true, repairBridge: false, warmLamp: 2.8, warmMood: 0.55,
        text: '纸船轻盈落入涨水的溪面，随波轻晃，稳稳接通了两岸渡口。'
      };
    }
    return {
      helpedFox: true, crossBridge: false, repairBridge: false, warmLamp: 2.2, warmMood: 0.4,
      text: '落在干地上的纸船成了小摇篮，小狐狸好奇地钻进去蜷成一团。'
    };
  }
  if (formKey === 'lantern') {
    return {
      helpedFox: spotId !== 'brook', crossBridge: false, repairBridge: false, warmLamp: 7.4, warmMood: 0.72,
      text: spotId === 'brook'
        ? '暖黄灯火映在雨溪水面上，碎成一片温柔摇曳的金色波光。'
        : '四壁合拢的瞬间，柔和的暖光漫开在树下，驱散了雨夜的凉意。'
    };
  }
  return {
    helpedFox: spotId === 'fox', crossBridge: false, repairBridge: false, warmLamp: 2.2, warmMood: 0.36,
    text: '纸鹤舒展双翼迎风昂首，带着纸页间的微风守望溪谷。'
  };
}

function evaluateCh2Placement(formKey, papers, spotId) {
  const ids = papers.map(p => p.id);
  if (spotId === 'mill') {
    if (formKey === 'crane' || formKey === 'umbrella' || formKey === 'house') {
      return {
        providesSail: true, warmsOven: formKey === 'house' || ids.includes('red'), warmLamp: formKey === 'house' ? 7.8 : 3.2, warmMood: 0.65,
        text: formKey === 'house'
          ? '双纸暖屋连着风帆立在磨坊旁！拉动右缘红纸舌让大风车呼呼转起来吧！'
          : `轻盈的${formInfo(formKey)?.label}正好补齐了缺损的风帆——现在向右拉动书边「红纸舌」启动风车！`
      };
    }
    return {
      providesSail: false, warmsOven: formKey === 'lantern', warmLamp: formKey === 'lantern' ? 6.8 : 2.2, warmMood: 0.35,
      text: `${formInfo(formKey)?.label}立在风车塔旁挺好看，不过补齐风帆还得用「纸鹤」或「纸伞」才兜得住风哦！`
    };
  }
  if (spotId === 'oven') {
    if (formKey === 'lantern' || formKey === 'house' || ids.includes('red')) {
      return {
        providesSail: false, warmsOven: true, warmLamp: 8.0, warmMood: 0.78,
        text: '暖融融的光芒映进面包烤炉，沉寂的炉膛重新跳起橘黄火苗，麦香飘满了石阶！'
      };
    }
    return {
      providesSail: false, warmsOven: false, warmLamp: 2.0, warmMood: 0.25,
      text: `${formInfo(formKey)?.label}放在烤炉边还不够暖和——换「纸灯」或用「暖红纸」折一件来烘暖烤炉吧！`
    };
  }
  // meadow（蒲公英坡自由造景与彩蛋）
  if (formKey === 'boat') {
    return {
      providesSail: false, warmsOven: false, warmLamp: 2.0, warmMood: 0.35,
      text: '田鼠面包师笑眯眯地把草坡上的纸船借去当成大号面粉盆，装得满满当当！'
    };
  }
  if (formKey === 'house') {
    return {
      providesSail: true, warmsOven: true, warmLamp: 7.8, warmMood: 0.85,
      text: '蒲公英坡上立起一座暖烘烘的谷仓小屋，连风车与烤炉都借到了它的暖意！'
    };
  }
  return {
    providesSail: false, warmsOven: formKey === 'lantern', warmLamp: formKey === 'lantern' ? 6.6 : 2.2, warmMood: 0.4,
    text: `${formInfo(formKey)?.label}立在蒲公英坡上，让秋日山坡更有童话气息了。`
  };
}

function recomputeSceneState(latestText = null) {
  const goal1El = document.getElementById('goal-1');
  const goal2El = document.getElementById('goal-2');
  const bondEl  = document.getElementById('bond-pill');
  const storyEl = document.getElementById('story-line');

  if (activeChapter === 1) {
    let anyFox = false, anyBridge = false, anyRepair = false, bestMood = 0;
    for (const sid of SPOT_ORDER) {
      const sl = slotsByCh[1][sid];
      if (!sl || !sl.completed || sl.removing || !sl.eval) continue;
      if (sl.eval.helpedFox) anyFox = true;
      if (sl.eval.crossBridge) anyBridge = true;
      if (sl.eval.repairBridge) anyRepair = true;
      bestMood = Math.max(bestMood, sl.eval.warmMood);
    }

    const prevBoth = bothGoalsCelebrated;
    const bothNow = anyFox && anyBridge;
    bothGoalsCelebrated = bothNow;
    if (anyFox) foxCompanionBond = true;
    if (bothNow && !ch2Unlocked) {
      ch2Unlocked = true;
      bookRig.setChapter2Unlocked(true);
    }

    if (anyFox && !foxIsHappy) foxHopTime = 0;
    foxIsHappy = anyFox;
    bridgeGoalDone = anyBridge;
    bridgeRepaired = anyRepair;
    moodBlendTarget = bothNow ? 1.0 : bestMood;
    updateFoxNavigationPlan();

    if (bookPhase === 'chapter') {
      if (foxWishBubble) { foxWishBubble.group.visible = !anyFox; H.fold(foxWishBubble, !anyFox, 0); }
      if (foxHappyBubble) { foxHappyBubble.group.visible = anyFox; H.fold(foxHappyBubble, anyFox, 0.12); }
      if (bridgeWishBubble) { bridgeWishBubble.group.visible = !anyBridge; H.fold(bridgeWishBubble, !anyBridge, 0); }
      if (clearingHintBubble) {
        const showClearingHint = !bothNow && !(slotsByCh[1].clearing && !slotsByCh[1].clearing.removing);
        clearingHintBubble.group.visible = showClearingHint;
        H.fold(clearingHintBubble, showClearingHint, 0);
      }
      if (bridgeRepairHandle) { bridgeRepairHandle.group.visible = anyRepair; H.fold(bridgeRepairHandle, anyRepair, 0.15); }
      nextChapBtn.classList.toggle('hidden', !bothNow);
    }

    goal1El.textContent = anyBridge ? '✓ 已渡断桥' : '渡过断桥（溪面放船 / 空地小屋）';
    goal1El.classList.toggle('done', anyBridge);
    goal2El.textContent = anyFox ? '✓ 狐狸暖和了' : '替狐狸避雨（狐狸旁放伞/灯）';
    goal2El.classList.toggle('done', anyFox);
    bondEl.classList.toggle('hidden', !foxCompanionBond);
    if (foxCompanionBond) bondEl.textContent = '🦊 小狐狸同行';

    if (bothNow && !prevBoth) {
      storyEl.textContent = '雨声渐歇，微光洒满溪谷——小狐狸欢快渡河，点右下角书签翻往「第二章 · 蒲公英磨坊」吧！';
    } else if (latestText) {
      storyEl.textContent = latestText;
    } else if (!anyFox && !anyBridge && !SPOT_ORDER.some(id => slotsByCh[1][id] && !slotsByCh[1][id].removing)) {
      storyEl.textContent = CHAPTER_META[1].openingLine;
    }
    return;
  }

  // ---- 第二章状态重算 ----
  let hasSail = false, ovenWarm = false, bestMood = 0;
  for (const sid of CH2_SPOT_ORDER) {
    const sl = slotsByCh[2][sid];
    if (!sl || !sl.completed || sl.removing || !sl.eval) continue;
    if (sl.eval.providesSail) hasSail = true;
    if (sl.eval.warmsOven) ovenWarm = true;
    bestMood = Math.max(bestMood, sl.eval.warmMood);
  }
  ch2HasSail = hasSail;
  ch2OvenWarmed = ovenWarm;
  if (!hasSail || !ch2World.isFlapOpen()) {
    ch2MillPowered = false;
    ch2World.setTabTarget(0);
  }

  const prevCh2Done = ch2Celebrated;
  const ch2Done = ch2MillPowered && ch2OvenWarmed;
  ch2Celebrated = ch2Done;
  moodBlendTarget = ch2Done ? 1.0 : Math.max(bestMood, ch2MillPowered ? 0.72 : 0.0);
  nextChapBtn.classList.add('hidden');

  const flapOpen = ch2World.isFlapOpen();
  goal1El.textContent = ch2MillPowered
    ? '✓ 风车已运转'
    : (!flapOpen ? '① 掀枯枝折页 → 折风帆 → 拉红纸舌' : (!hasSail ? '② 风车塔旁折纸鹤/纸伞 → 拉红纸舌' : '③ 向右拉动书边「红纸舌」转风车！'));
  goal1El.classList.toggle('done', ch2MillPowered);
  goal2El.textContent = ch2OvenWarmed ? '✓ 烤炉已烘暖' : '烘暖烤炉（烤炉石阶放纸灯/暖红纸）';
  goal2El.classList.toggle('done', ch2OvenWarmed);
  bondEl.classList.toggle('hidden', !ch2Done && !foxCompanionBond);
  bondEl.textContent = ch2Done ? '🥖 获得【热面包便当】' : '🦊 小狐狸同行（+1暖红纸）';

  if (ch2Done && !prevCh2Done) {
    storyEl.textContent = '大风车呼呼飞转，刚出炉的热面包香气飘过整片麦坡——第二章圆满落笔！可点左上角翻回第一章查看留下的纸雕。';
  } else if (latestText) {
    storyEl.textContent = latestText;
  }
}

function finalizeSlotFold(chNum, spotId) {
  const sl = slotsByCh[chNum]?.[spotId];
  if (!sl || sl.completed || sl.removing) return;
  sl.completed = true;
  const meta = CHAPTER_META[chNum];
  const spot = meta.spots[spotId];
  const papers = sl.paperIds.map(paperInfo);
  sl.eval = chNum === 1
    ? evaluatePlacement(sl.formKey, papers, spotId)
    : evaluateCh2Placement(sl.formKey, papers, spotId);

  syncChimneyAnchor(chNum, spotId);
  if (bookPhase === 'chapter' && chNum === activeChapter) {
    spawnPaperBurst(spot.x, bookRig.pageHeight(spot.x, meta.spread) + 1.5, spot.z, [papers[0].base, papers[0].acc, '#fbf2dd'], 10);
    if (chNum === 1 && moodBlendCurrent > 0.42) ch1Butterflies.startleNear(spot.x, spot.z, 7.5);
    else if (chNum === 2) ch2Butterflies.startleNear(spot.x, spot.z, 7.5);
    recomputeSceneState(sl.eval.text);
    if (sl.formKey === 'lantern' || sl.formKey === 'house') {
      H.mixMood(meta.moodA, meta.moodB, moodBlendCurrent);
    }
    renderPlacementUI();
    updateSpotRingVisuals();
  }
}

function startFoldAtSpot(chNum, spotId, formKey, paperIds, initialP = 0, autoPlay = true) {
  const papers = paperIds.map(paperInfo);
  if (!papers.length) return;
  const hadPrevious = Boolean(slotsByCh[chNum][spotId]);
  removeSlot(chNum, spotId, true); // 替换时自动退还旧折纸消耗的彩纸！
  for (const pid of paperIds) paperPouch[pid] = Math.max(0, (paperPouch[pid] || 0) - 1);
  if (hadPrevious && chNum === activeChapter) recomputeSceneState();

  const meta = CHAPTER_META[chNum];
  const spot = meta.spots[spotId];
  const rig = buildFoldingOrigami({ formKey, papers, H, C, paintWood, paintStone });
  const baseSlope = bookRig.pageSlope(spot.x, meta.spread);
  rig.group.position.set(spot.x, bookRig.pageHeight(spot.x, meta.spread) + 0.02, spot.z);
  rig.group.rotation.order = 'ZYX';
  rig.group.rotation.y = spot.yaw;
  rig.group.rotation.z = baseSlope * 0.85;
  rig.group.visible = worldPopupsVisible && activeChapter === chNum;
  H.scene.add(rig.group);
  rig.setProgress(initialP);

  slotsByCh[chNum][spotId] = {
    rig,
    group: rig.group,
    baseSlopeZ: baseSlope * 0.85,
    p: initialP,
    target: autoPlay ? 1 : initialP,
    auto: autoPlay,
    completed: false,
    removing: false,
    formKey,
    paperIds: [...paperIds],
    sounds: [false, false, false],
    eval: null,
  };
  // 不强制抢夺相机！让玩家始终保有整本立体书的舒展视角
}

function reclaimSpotAnimated(chNum, spotId) {
  const sl = slotsByCh[chNum]?.[spotId];
  if (!sl || sl.removing) return;
  sl.removing = true;
  sl.target = 0;
  sl.auto = true;
  // 立即结算退纸并标记 refunded=true，避免 0.8s 动画期间纸袋不可用及重复退纸！
  if (!sl.refunded && sl.paperIds) {
    sl.refunded = true;
    for (const pid of sl.paperIds) paperPouch[pid] = (paperPouch[pid] || 0) + 1;
  }
  syncChimneyAnchor(chNum, spotId);
  H.recordFlap({ size: 0.4, up: false, pan: 0, distance: 1, key: 'reclaim_origami' });
  if (bookPhase === 'chapter' && chNum === activeChapter) {
    recomputeSceneState('纸雕沿折痕收平，彩纸已退回纸袋。');
    renderPlacementUI();
    updateSpotRingVisuals();
  } else {
    renderPouchDock();
  }
}

const placementUX = createPlacementController({
  getChapter: () => activeChapter,
  getSlot: (spotId) => curSlots()[spotId],
  getPouch: () => paperPouch,
  onPlace: (chNum, spotId, formKey, paperIds) => {
    startFoldAtSpot(chNum, spotId, formKey, paperIds, 0, true);
    renderPlacementUI();
    updateSpotRingVisuals();
  },
  onReclaim: (chNum, spotId) => reclaimSpotAnimated(chNum, spotId),
  onChange: (_st, reason) => {
    // 悬停折纸或 3D 圆环时绝不重建按钮 DOM（避免吞 click 和打断 hover 动画！）
    if (reason === 'hover_spot') {
      updateSpotRingVisuals();
      return;
    }
    if (reason === 'hover_form' || reason === 'color' || reason === 'house_mode') {
      syncPopoverColorHighlight();
      if (reason === 'house_mode') updatePopoverScreenPos();
      return;
    }
    renderPlacementUI();
    updateSpotRingVisuals();
  },
});

// ---- 9. 主循环 ----
H.onStep((t, dt) => {
  const stepDt = Math.min(dt, 0.05);

  // 统一治愈系行进微风场：仅在章节立体展开态生效，合书/翻页时平滑归零确保纸片平整贴合
  WIND_UNIFORMS.uWindTime.value = t;
  const windGoal = bookPhase !== 'chapter'
    ? 0.0
    : (activeChapter === 1 ? 0.85 : (ch2MillPowered ? 1.65 : 0.92));
  WIND_UNIFORMS.uWindStrength.value += (windGoal - WIND_UNIFORMS.uWindStrength.value) * Math.min(1, stepDt * 3.5);
  const curWind = WIND_UNIFORMS.uWindStrength.value;

  if (bookPhase === 'chapter' && activeChapter === 1) {
    life.setNight(Math.max(0, 1 - moodBlendCurrent * 1.12));
    life.update(stepDt, H.target);
    const boatSl = slots.brook;
    const boatPos = (boatSl && boatSl.completed && !boatSl.removing && boatSl.formKey === 'boat') ? boatSl.group.position : null;
    ch1Brook.update(t, stepDt, {
      rain: Math.max(0, 1 - moodBlendCurrent * 1.15),
      warmth: moodBlendCurrent,
      boatPos,
    });
    // 雨夜先有萤火虫，雨停转暖光(moodBlendCurrent > 0.42)后彩蝶优雅飞出！
    const bfActive = moodBlendCurrent > 0.42 ? sm(0.42, 0.88, moodBlendCurrent) : 0;
    ch1Butterflies.update(t, stepDt, { active: bfActive, windStrength: curWind });
    ch1Leaves.update(t, stepDt, { active: true, windStrength: curWind });
    ch2Butterflies.update(t, stepDt, { active: 0, windStrength: 0 });
    ch2Leaves.update(t, stepDt, { active: false, windStrength: 0 });
  } else if (bookPhase === 'chapter' && activeChapter === 2) {
    lifeCh2.update(stepDt, H.target);
    ch2Butterflies.update(t, stepDt, { active: 1.0, windStrength: curWind });
    ch2Leaves.update(t, stepDt, { active: true, windStrength: curWind });
    ch1Butterflies.update(t, stepDt, { active: 0, windStrength: 0 });
    ch1Leaves.update(t, stepDt, { active: false, windStrength: 0 });
  } else {
    ch1Butterflies.update(t, stepDt, { active: 0, windStrength: 0 });
    ch2Butterflies.update(t, stepDt, { active: 0, windStrength: 0 });
    ch1Leaves.update(t, stepDt, { active: false, windStrength: 0 });
    ch2Leaves.update(t, stepDt, { active: false, windStrength: 0 });
  }

  const meta = curMeta();
  const moodLampScale = THREE.MathUtils.lerp(PAGE_MOODS[meta.moodA].lamp, PAGE_MOODS[meta.moodB].lamp, moodBlendCurrent);

  // 第一章石灯仅在第一章亮起
  for (const spec of sceneLanternSpecs) {
    if (!spec.light) continue;
    const targetK = (bookPhase === 'chapter' && activeChapter === 1) ? spec.baseK : 0;
    spec.light.userData.k += (targetK - spec.light.userData.k) * Math.min(1, stepDt * 6);
    spec.light.intensity = moodLampScale * spec.light.userData.k;
  }

  // 第二章烤炉暖灯
  if (ch2OvenLamp) {
    const ovenK = (bookPhase === 'chapter' && activeChapter === 2 && ch2OvenWarmed) ? 1.15 : 0;
    ch2OvenLamp.userData.k += (ovenK - ch2OvenLamp.userData.k) * Math.min(1, stepDt * 4);
    ch2OvenLamp.intensity = moodLampScale * ch2OvenLamp.userData.k;
  }

  // 更新两章所有折纸槽位动画与灯光
  for (const chNum of [1, 2]) {
    const cm = CHAPTER_META[chNum];
    for (const sid of cm.order) {
      const sl = slotsByCh[chNum][sid];
      const lamp = cm.lamps[sid];
      if (!sl) {
        if (lamp) {
          lamp.userData.k += (0 - lamp.userData.k) * Math.min(1, stepDt * 4);
          lamp.intensity = moodLampScale * lamp.userData.k;
        }
        continue;
      }

      if (sl.auto) {
        const speed = sl.target > sl.p ? 0.68 : 1.25;
        if (Math.abs(sl.target - sl.p) > 0.002) {
          sl.p += Math.sign(sl.target - sl.p) * Math.min(Math.abs(sl.target - sl.p), stepDt * speed);
          sl.rig.setProgress(sl.p);
          [0.18, 0.50, 0.80].forEach((th, idx) => {
            if (sl.target === 1 && !sl.sounds[idx] && sl.p >= th) {
              sl.sounds[idx] = true;
              H.recordFlap({ size: 0.34 + idx * 0.13, up: true, pan: 0, distance: 0.9, key: `crease_${chNum}_${sid}_${idx}` });
            }
          });
        } else {
          sl.p = sl.target;
          sl.rig.setProgress(sl.p);
          sl.auto = false;
          if (sl.p >= 0.99 && !sl.removing) {
            if (!sl.completed) finalizeSlotFold(chNum, sid);
            else syncChimneyAnchor(chNum, sid);
          } else if (sl.p <= 0.01 && sl.removing) {
            removeSlot(chNum, sid, true);
            if (bookPhase === 'chapter' && chNum === activeChapter) {
              recomputeSceneState();
              renderPlacementUI();
              updateSpotRingVisuals();
            } else {
              renderPouchDock();
            }
            continue;
          }
        }
      }

      if (sl.p > 0.96 && !sl.removing) {
        if (sl.rig.bob) sl.group.rotation.z = sl.baseSlopeZ + Math.sin(t * 2.2) * 0.05;
        if (sl.rig.wings) {
          const flap = Math.sin(t * 3.1) * 0.09;
          sl.rig.wings[0].rotation.x = 1.12 + flap;
          sl.rig.wings[1].rotation.x = -1.12 - flap;
        }
      }

      const lampKGoal = (bookPhase === 'chapter' && activeChapter === chNum && sl.completed && !sl.removing && sl.eval)
        ? (sl.eval.warmLamp / Math.max(1, moodLampScale)) : 0;
      if (lamp) {
        lamp.userData.k += (lampKGoal - lamp.userData.k) * Math.min(1, stepDt * 3.0);
        lamp.intensity = moodLampScale * lamp.userData.k;
      }
    }
  }

  // 更新第二章机关与风车动画
  if (activeChapter === 2) {
    ch2World.update(t, stepDt, { millPowered: ch2MillPowered, ovenWarmed: ch2OvenWarmed, hasSail: ch2HasSail });
  }

  // 活体小狐狸寻路、蹦跳行走、乘船渡溪与对岸悠闲散步！
  if (bookPhase === 'chapter' && activeChapter === 1 && foxHandle?.pivot?.children[0]?.userData?.body) {
    const b = foxHandle.pivot.children[0].userData.body;
    let isWalking = false;
    let bridgeExtraY = foxNav.lastExtraY;

    if (bookPhase === 'chapter') {
      bridgeExtraY = 0;
      if (foxNav.sailing) {
        const boatSl = slots.brook;
        if (!boatSl || boatSl.removing || boatSl.formKey !== 'boat') {
          foxNav.sailing = false;
          updateFoxNavigationPlan();
        } else if (boatSl.p >= 0.95) {
          foxNav.sailProgress = Math.min(1, foxNav.sailProgress + stepDt * 0.42);
          const bx = (SPOTS.brook.x - 0.5) + sm(0, 1, foxNav.sailProgress) * 3.4;
          const bz = SPOTS.brook.z + Math.sin(foxNav.sailProgress * Math.PI) * 0.55;
          boatSl.baseSlopeZ = bookRig.pageSlope(bx) * 0.85;
          boatSl.group.position.set(bx, bookRig.pageHeight(bx) + 0.04, bz);
          foxNav.x = bx;
          foxNav.z = bz;
          foxNav.yaw = 0.25;
          bridgeExtraY = 0.52;
          if (foxNav.sailProgress >= 1) {
            foxNav.sailing = false;
            foxNav.waypoints = [{ x: EAST_BANK_HOME.x, z: EAST_BANK_HOME.z }];
            foxNav.wpIdx = 0;
          }
        } else {
          bridgeExtraY = 0.52 * boatSl.p;
        }
      } else if (foxNav.wpIdx < foxNav.waypoints.length) {
        const wp = foxNav.waypoints[foxNav.wpIdx];
        const dx = wp.x - foxNav.x, dz = wp.z - foxNav.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.14) {
          isWalking = true;
          const step = Math.min(dist, stepDt * 3.6);
          foxNav.x += (dx / dist) * step;
          foxNav.z += (dz / dist) * step;
          foxNav.yaw = Math.atan2(dx, dz) * 0.55;
          foxNav.walkPhase += stepDt * 9.5;
        } else {
          foxNav.x = wp.x; foxNav.z = wp.z;
          foxNav.wpIdx++;
          if (wp.boardBoat && slots.brook && !slots.brook.removing && slots.brook.formKey === 'boat') {
            foxNav.sailing = true;
            foxNav.sailProgress = 0;
          }
        }
      } else if (foxNav.goalKey === 'bridge_cross' || foxNav.goalKey === 'boat_cross') {
        // 已顺利渡河：在东岸开阔安全区（远离桥栏与石灯）每隔几秒悠闲踱步
        foxNav.patrolTimer += stepDt;
        if (foxNav.patrolTimer > 4.2) {
          foxNav.patrolTimer = 0;
          foxNav.patrolDir *= -1;
          foxNav.waypoints = [{ x: EAST_BANK_HOME.x + foxNav.patrolDir * 1.1, z: EAST_BANK_HOME.z + foxNav.patrolDir * 0.75 }];
          foxNav.wpIdx = 0;
        }
      }

      if (!foxNav.sailing && bridgeRepaired) {
        const dBridge = Math.hypot(foxNav.x - BRIDGE_AT[0], foxNav.z - BRIDGE_AT[1]);
        if (dBridge < 5.6) bridgeExtraY = 1.38 * sm(0, 1, 1 - dBridge / 5.6);
      }
      foxNav.lastExtraY = bridgeExtraY;
    }

    const foxGroundY = bookRig.pageHeight(foxNav.x);
    foxHandle.group.position.set(foxNav.x, foxGroundY + bridgeExtraY - 0.04, foxNav.z);
    foxHandle.group.rotation.y += (foxNav.yaw - foxHandle.group.rotation.y) * Math.min(1, stepDt * 6);
    foxHandle.group.rotation.z = bookRig.pageSlope(foxNav.x) * 0.78;

    if (foxPokeHop > 0) {
      foxPokeHop = Math.max(0, foxPokeHop - stepDt * 2.2);
      b.position.y = Math.sin(foxPokeHop * Math.PI) * 0.68;
      b.rotation.z = Math.sin(foxPokeHop * Math.PI * 4) * 0.14;
    } else if (isWalking) {
      b.position.y = Math.abs(Math.sin(foxNav.walkPhase)) * 0.42;
      b.rotation.z = Math.sin(foxNav.walkPhase) * 0.09;
    } else if (foxNav.sailing) {
      b.position.y = Math.sin(t * 3.0) * 0.06;
      b.rotation.z = Math.sin(t * 2.2) * 0.06;
    } else if (foxIsHappy) {
      foxHopTime += stepDt;
      b.position.y = Math.abs(Math.sin(foxHopTime * 6.5)) * (foxHopTime < 2.2 ? 0.45 : 0.08);
      b.rotation.z = Math.sin(t * 2.2) * 0.04;
    } else {
      b.position.y = 0;
      b.rotation.z = Math.sin(t * 22) * 0.032;
    }

    // 气泡紧随小狐狸移动！
    const bx = foxNav.x + 0.15, bz = foxNav.z - 0.35;
    const by = foxGroundY + bridgeExtraY + 3.22;
    if (foxWishBubble) {
      foxWishBubble.group.position.set(bx, by + Math.sin(t * 2.6) * 0.12, bz);
    }
    if (foxHappyBubble) {
      foxHappyBubble.group.position.set(bx, by + Math.sin(t * 3.2) * 0.15, bz);
    }
  }
  if (bridgeWishBubble) {
    bridgeWishBubble.group.position.y = bookRig.pageHeight(SPOTS.brook.x) + 1.88 + Math.sin(t * 2.4 + 1.1) * 0.14;
  }
  if (clearingHintBubble) {
    clearingHintBubble.group.position.y = bookRig.pageHeight(SPOTS.clearing.x) + 1.62 + Math.sin(t * 2.2 + 2.0) * 0.12;
  }

  if (willowShake > 0) {
    willowShake = Math.max(0, willowShake - stepDt * 1.4);
    willowHandle.pivot.rotation.z = Math.sin(willowShake * Math.PI * 5) * 0.08 * willowShake;
  }
  if (lanternShake > 0) {
    lanternShake = Math.max(0, lanternShake - stepDt * 1.8);
    lanternHandle.pivot.rotation.z = Math.sin(lanternShake * Math.PI * 6) * 0.12 * lanternShake;
  }
  if (bridgeShake > 0) {
    bridgeShake = Math.max(0, bridgeShake - stepDt * 2.0);
    bridgeHandle.pivot.position.y = Math.sin(bridgeShake * Math.PI * 4) * 0.12 * bridgeShake;
  }

  for (let i = pokeBursts.length - 1; i >= 0; i--) {
    const b = pokeBursts[i];
    b.life -= stepDt;
    b.vy -= 5.2 * stepDt;
    const floorY = bookRig.surfaceY(b.mesh.position.x, b.mesh.position.z, curMeta().spread) + 0.06;
    b.mesh.position.x += b.vx * stepDt;
    b.mesh.position.y = Math.max(floorY, b.mesh.position.y + b.vy * stepDt);
    b.mesh.position.z += b.vz * stepDt;
    b.mesh.rotation.x += 2.4 * stepDt;
    b.mesh.rotation.y += 1.8 * stepDt;
    if (b.life <= 0) {
      H.scene.remove(b.mesh);
      b.mesh.material.dispose();
      pokeBursts.splice(i, 1);
    }
  }

  if (Math.abs(moodBlendCurrent - moodBlendTarget) > 0.002) {
    moodBlendCurrent += (moodBlendTarget - moodBlendCurrent) * Math.min(1, stepDt * 2.4);
    H.mixMood(meta.moodA, meta.moodB, moodBlendCurrent);
  }

  // 更新圆环微呼吸、3D 平铺彩纸预演与就地纸盘的 3D->2D 屏幕锚点
  if (bookPhase === 'chapter') {
    updateSpotRingVisuals(t);
    updatePaperPreview3D(t);
    updatePopoverScreenPos();
  } else {
    paperPreviewGroup.visible = false;
  }
});

// ---- 10. 极简纸艺就地纸盘 UI（3D 空间锚定 + 手绘折纸线稿图标 + 左下彩纸袋徽标 + ?ux=drag 对比模式） ----
let piano = null, musicOn = false;

const ORIGAMI_SVG = {
  umbrella: '<svg class="origami-icon" viewBox="0 0 28 28"><path d="M4 15 Q14 4 24 15 Z"/><path d="M14 7 V22 Q14 25 11 24"/></svg>',
  boat:     '<svg class="origami-icon" viewBox="0 0 28 28"><path d="M3 17 H25 L21 22 H7 Z"/><path d="M8 17 L14 6 L20 17"/></svg>',
  lantern:  '<svg class="origami-icon" viewBox="0 0 28 28"><rect x="8" y="8" width="12" height="14" rx="2"/><path d="M11 8 V5 H17 V8"/><path d="M11 22 V24 H17 V22"/><circle cx="14" cy="15" r="2.2"/></svg>',
  crane:    '<svg class="origami-icon" viewBox="0 0 28 28"><path d="M4 19 L12 12 L24 9 L16 17 L20 22 L11 18 Z"/><path d="M12 12 L8 6 L15 11"/></svg>',
  house:    '<svg class="origami-icon" viewBox="0 0 28 28"><path d="M4 14 L14 6 L24 14"/><path d="M7 13 V23 H21 V13"/><rect x="12" y="17" width="4" height="6"/></svg>',
};

function updatePaperPreview3D(t) {
  const meta = curMeta();
  const st = placementUX.state;
  const spec = placementUX.getPreviewSpec();
  const isFreeDrag = st.mode === 'dragging' && !spec && dragWorldPos && st.draggingForm;

  if (!spec && !isFreeDrag) {
    paperPreviewGroup.visible = false;
    return;
  }

  let px, pz, yaw, paperIds;
  if (spec) {
    const sp = meta.spots[spec.spotId];
    const existing = curSlots()[spec.spotId];
    // 如果落点已有折纸且用户尚未悬停新折纸，不铺平纸盖住已有纸雕
    if (existing && !existing.removing && !spec.isHover) {
      paperPreviewGroup.visible = false;
      return;
    }
    px = sp.x; pz = sp.z; yaw = sp.yaw;
    paperIds = spec.paperIds;
  } else {
    px = dragWorldPos.x; pz = dragWorldPos.z; yaw = 0;
    paperIds = pickSmartPapers({
      chapter: activeChapter, spotId: meta.order[0], formKey: st.draggingForm,
      preferredColorId: st.preferredColorId, paperPouch
    });
    if (!paperIds) {
      paperPreviewGroup.visible = false;
      return;
    }
  }

  const py = bookRig.pageHeight(px, meta.spread) + 0.04;
  const slope = bookRig.pageSlope(px, meta.spread) * 0.85;
  paperPreviewGroup.visible = true;
  paperPreviewGroup.position.set(px, py, pz);
  paperPreviewGroup.rotation.order = 'ZYX';
  paperPreviewGroup.rotation.set(0, yaw, slope);

  const pulse = 1 + 0.035 * Math.sin(t * 4.5);
  previewSheet1Mat.color.set(paperInfo(paperIds[0]).base);
  previewSheet1.scale.set(pulse, 1, pulse);
  if (paperIds.length >= 2) {
    previewSheet2.visible = true;
    previewSheet2Mat.color.set(paperInfo(paperIds[1]).base);
    previewSheet1.rotation.y = -0.22;
    previewSheet2.rotation.y =  0.24;
    previewSheet2.scale.set(pulse * 0.96, 1, pulse * 0.96);
  } else {
    previewSheet2.visible = false;
    previewSheet1.rotation.y = 0.08 * Math.sin(t * 2.2);
  }
}

function updatePopoverScreenPos() {
  const spotId = placementUX.state.openSpotId;
  if (!spotId || bookPhase !== 'chapter') return;
  const meta = curMeta();
  const spot = meta.spots[spotId];
  if (!spot) return;
  const existing = curSlots()[spotId];
  const hasActiveObj = Boolean(existing && !existing.removing && existing.group);
  // 若纸雕（如乘船渡河的纸船）已移动离原圆环，弹窗精确锚定在纸雕当前位置！
  const ax = hasActiveObj ? existing.group.position.x : spot.x;
  const az = hasActiveObj ? existing.group.position.z : spot.z;
  const liftY = hasActiveObj ? 2.4 : 0.65;
  _projVec.set(ax, bookRig.pageHeight(ax, meta.spread) + liftY, az);
  _projVec.project(H.camera);

  // 锚点落入相机后方时隐藏弹窗，防止透视反镜像甩飞
  const behindCam = _projVec.z > 1 || _projVec.z < -1;
  spotPopoverEl.classList.toggle('offscreen', behindCam);
  if (behindCam) return;

  const sx = (_projVec.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-_projVec.y * 0.5 + 0.5) * window.innerHeight - 18;
  const halfW = (spotPopoverEl.offsetWidth || 316) * 0.5 + 8;
  const popH  = (spotPopoverEl.offsetHeight || 168) + 14;
  const minX = halfW, maxX = window.innerWidth - halfW;
  const minY = popH,  maxY = window.innerHeight - 24;
  const clampedX = minX > maxX ? window.innerWidth * 0.5 : Math.max(minX, Math.min(maxX, sx));
  const clampedY = minY > maxY ? Math.max(120, window.innerHeight - 24) : Math.max(minY, Math.min(maxY, sy));
  spotPopoverEl.style.left = `${Math.round(clampedX)}px`;
  spotPopoverEl.style.top  = `${Math.round(clampedY)}px`;
}

function syncPopoverColorHighlight() {
  const st = placementUX.state;
  if (st.mode !== 'spot_menu' || !st.openSpotId) return;
  const previewSpec = placementUX.getPreviewSpec();
  const activePaperIds = previewSpec?.paperIds || [];

  // 同步双纸小屋的「屋顶 + 墙面」槽位显示（差量更新，不重建折纸按钮 DOM！）
  housePairBarEl.classList.toggle('hidden', !st.pendingHouse);
  if (st.pendingHouse && st.housePaperIds.length === 2) {
    const pRoof = paperInfo(st.housePaperIds[0]);
    const pWall = paperInfo(st.housePaperIds[1]);
    houseSlot0Btn.innerHTML = `<span class="pouch-dot" style="background:${pRoof.base}"></span>屋顶·${pRoof.name.slice(0, 2)}`;
    houseSlot1Btn.innerHTML = `<span class="pouch-dot" style="background:${pWall.base}"></span>墙面·${pWall.name.slice(0, 2)}`;
    houseSlot0Btn.classList.toggle('editing', st.houseEditIdx === 0);
    houseSlot1Btn.classList.toggle('editing', st.houseEditIdx === 1);
    popColorLabelEl.textContent = st.houseEditIdx === 0 ? '选屋顶纸' : '选墙面纸';
  } else {
    popColorLabelEl.textContent = st.preferredColorId ? `指定 ${paperInfo(st.preferredColorId).name}` : '自动配纸';
  }

  for (const btn of popFormsEl.children) {
    btn.classList.toggle('house-picking', st.pendingHouse && btn.dataset.formKey === 'house');
  }
  for (const btn of popColorDotsEl.children) {
    const pid = btn.dataset.colorId;
    const isUsed = st.pendingHouse
      ? st.housePaperIds.includes(pid)
      : (st.preferredColorId ? (st.preferredColorId === pid) : activePaperIds.includes(pid));
    btn.classList.toggle('active', isUsed);
  }
}

function renderDragStripAvailability() {
  if (UX_MODE !== 'drag') return;
  const totalPapers = Object.values(paperPouch).reduce((a, b) => a + b, 0);
  for (const btn of dragStripCardsEl.children) {
    const need = Number(btn.dataset.needPapers || 1);
    btn.disabled = totalPapers < need;
  }
}

function renderPouchDock() {
  pouchChipsEl.innerHTML = '';
  for (const p of PAPERS) {
    const cnt = paperPouch[p.id] || 0;
    const chip = document.createElement('span');
    chip.className = `pouch-chip${cnt <= 0 ? ' depleted' : ''}`;
    chip.title = `${p.name}（${p.meta}）剩余 ${cnt} 张`;
    chip.innerHTML = `<span class="pouch-dot" style="background:${p.base}"></span>×${cnt}`;
    pouchChipsEl.appendChild(chip);
  }
  playWhisperEl.classList.toggle('faded', placementUX.state.hasInteracted);
  renderDragStripAvailability();
}

function renderSpotPopover() {
  const st = placementUX.state;
  const open = bookPhase === 'chapter' && st.mode === 'spot_menu' && Boolean(st.openSpotId);
  spotPopoverEl.classList.toggle('open', open);
  spotPopoverEl.setAttribute('aria-hidden', open ? 'false' : 'true');
  spotPopoverEl.inert = !open;
  if (!open) return;

  const meta = curMeta();
  const spot = meta.spots[st.openSpotId];
  if (!spot) return;
  const existing = curSlots()[spot.id];
  const hasPlaced = Boolean(existing && !existing.removing);

  popTitleEl.textContent = spot.label;
  popRoleEl.textContent = hasPlaced ? `已放 ${formInfo(existing.formKey)?.label || ''}` : spot.role;
  popReclaimBtn.classList.toggle('hidden', !hasPlaced);

  // 5 个手绘折纸图标按钮：一点即刻落纸开折，无确定键！
  const options = getSpotFormOptions(activeChapter, spot.id);
  popFormsEl.innerHTML = '';
  for (const opt of options) {
    const papers = pickSmartPapers({
      chapter: activeChapter,
      spotId: spot.id,
      formKey: opt.key,
      preferredColorId: st.preferredColorId,
      paperPouch,
      replacingSlot: existing,
    });
    const affordable = Boolean(papers);
    const isCurrent = hasPlaced && existing.formKey === opt.key;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.formKey = opt.key;
    btn.className = `origami-card${opt.recommended && !hasPlaced ? ' recommended' : ''}${isCurrent ? ' current-placed' : ''}${st.pendingHouse && opt.key === 'house' ? ' house-picking' : ''}`;
    btn.disabled = !affordable;
    btn.innerHTML = `${opt.badge ? `<span class="origami-badge${opt.recommended ? '' : ' muted'}">${opt.badge}</span>` : ''}${ORIGAMI_SVG[opt.key] || ''}<span class="origami-name">${opt.label}</span>`;
    btn.onmouseenter = () => placementUX.setHoveredForm(opt.key);
    btn.onmouseleave = () => placementUX.setHoveredForm(null);
    btn.onclick = (e) => {
      e.stopPropagation();
      if (opt.key === 'house') placementUX.selectOrConfirmHouse(spot.id);
      else placementUX.placeAtSpot(spot.id, opt.key);
    };
    popFormsEl.appendChild(btn);
  }

  // 底部 4 个轻巧纸色圆点（单纸自动配纸/一键切色；双纸小屋可分别选定屋顶+墙面两张纸！）
  const avail = getAvailablePouch(paperPouch, existing);
  popColorDotsEl.innerHTML = '';
  for (const p of PAPERS) {
    const cnt = avail[p.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.colorId = p.id;
    btn.className = 'color-dot-btn';
    btn.disabled = cnt <= 0;
    btn.title = `${p.name}（${p.meta}）可用 ${cnt} 张`;
    btn.innerHTML = `<span class="pouch-dot" style="background:${p.base}"></span>${cnt}`;
    btn.onclick = (e) => {
      e.stopPropagation();
      placementUX.setPreferredColor(p.id);
    };
    popColorDotsEl.appendChild(btn);
  }

  syncPopoverColorHighlight();
  updatePopoverScreenPos();
}

function initDragStrip() {
  if (UX_MODE !== 'drag') return;
  dragStripCardsEl.innerHTML = '';
  for (const f of FORMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.needPapers = String(f.needPapers);
    btn.className = 'origami-card';
    btn.innerHTML = `${f.needPapers === 2 ? '<span class="origami-badge muted">双纸</span>' : ''}${ORIGAMI_SVG[f.key] || ''}<span class="origami-name">${f.label}</span>`;
    btn.onpointerdown = (e) => {
      if (bookPhase !== 'chapter' || e.button !== 0 || btn.disabled) return;
      e.preventDefault();
      e.stopPropagation();
      placementUX.beginDrag(f.key);
    };
    dragStripCardsEl.appendChild(btn);
  }
  renderDragStripAvailability();
}

function renderPlacementUI() {
  renderPouchDock();
  renderSpotPopover();
}

// 绑定事件
document.getElementById('open-book-btn').onclick = () => triggerOpenCover();
document.getElementById('preface-skip-btn').onclick = () => advanceFromPreface();
document.getElementById('toc-close-btn').onclick = () => triggerCloseBook();
document.getElementById('pop-close-btn').onclick = (e) => { e.stopPropagation(); placementUX.dismiss(); };
popReclaimBtn.onclick = (e) => { e.stopPropagation(); placementUX.reclaimSpot(); };
houseSlot0Btn.onclick = (e) => { e.stopPropagation(); placementUX.setHouseEditSlot(0); };
houseSlot1Btn.onclick = (e) => { e.stopPropagation(); placementUX.setHouseEditSlot(1); };
houseGoBtn.onclick    = (e) => { e.stopPropagation(); placementUX.confirmPendingHouse(); };

nextChapBtn.onclick = () => {
  if (bookPhase === 'chapter' && activeChapter === 1) {
    beginPageTurn('ch1', 'preface2');
  }
};
switchCh2Btn.onclick = () => {
  if (bookPhase === 'chapter' && activeChapter === 1) {
    beginPageTurn('ch1', 'preface2');
  }
};
prevChapBtn.onclick = () => {
  if (bookPhase === 'chapter' && activeChapter === 2) {
    beginPageTurn('ch2', 'ch1');
  }
};

document.getElementById('toggle-world-btn').onclick = () => triggerCloseBook();
document.getElementById('reset-cam-btn').onclick = () => { userCameraOverride = true; Object.assign(camGoal, CAM_OPEN); };

document.getElementById('music-btn').onclick = () => {
  if (!piano) piano = new FeltPianoPlayer({ mood: 'mist' });
  musicOn = !musicOn;
  if (musicOn) { piano.start(); document.getElementById('music-btn').textContent = '静音'; }
  else { piano.stop(); document.getElementById('music-btn').textContent = '配乐'; }
};

// 初始化
initDragStrip();
setEdgePromptVisible(coverPromptEl, true);
setEdgePromptVisible(tocHintEl, false);
setChapterChromeActive(false);
setAllCutoutsVisibility(false);
syncBookState();
renderPlacementUI();
H.start();
for (const sid of SPOT_ORDER) slotLamps[sid] = H.lampLights?.[slotLampIdx[sid]] || null;
for (const sid of CH2_SPOT_ORDER) ch2SlotLamps[sid] = H.lampLights?.[ch2SlotLampIdx[sid]] || null;
ch2OvenLamp = H.lampLights?.[ch2OvenLampIdx] || null;
for (const spec of sceneLanternSpecs) spec.light = H.lampLights?.[spec.idx] || null;
recomputeSceneState();

// 支持 ?phase=closed|toc|preface1|preface2|turn|chapter|ch2 快速预览验证
const reqPhase = Q.get('phase');
const reqCam   = Q.get('cam');
if (reqPhase) {
  if (reqPhase === 'toc' || reqPhase === 'preface1' || reqPhase === 'preface2') {
    const pCh = reqPhase === 'preface2' ? 2 : 1;
    bookOpenCur = 1;
    leafTurnCur = 0;
    setEdgePromptVisible(coverPromptEl, false);
    enterPrefaceSpread(pCh, { autoTurn: false });
    Object.assign(camGoal, CAM_TOC);
    Object.assign(camCur, CAM_TOC);
  } else if (reqPhase === 'turn') {
    bookPhase = 'turning';
    currentSpread = 'preface1';
    turnState = { from: 'preface1', to: 'ch1', low: 'preface1', high: 'ch1', dir: 1, targetChapter: 1 };
    bookOpenCur = 1;
    freezeTurnAt = Math.min(0.95, Math.max(0.05, Number(Q.get('turn') || 0.45)));
    leafTurnCur = freezeTurnAt;
    setEdgePromptVisible(coverPromptEl, false);
    setEdgePromptVisible(tocHintEl, false);
    Object.assign(camGoal, { yaw: -12, pitch: 38, dist: 74, tx: 0, tz: -4.8 });
    Object.assign(camCur, camGoal);
  } else if (reqPhase === 'chapter' || reqPhase === 'ch2') {
    activeChapter = reqPhase === 'ch2' ? 2 : 1;
    currentSpread = CHAPTER_META[activeChapter].spread;
    bookPhase = 'chapter';
    bookOpenCur = 1;
    leafTurnCur = 1;
    setEdgePromptVisible(coverPromptEl, false);
    setEdgePromptVisible(tocHintEl, false);
    document.getElementById('story-kicker').textContent = curMeta().kicker;
    document.getElementById('story-title').textContent = curMeta().name;
    prevChapBtn.classList.toggle('hidden', activeChapter !== 2);
    switchCh2Btn.classList.toggle('hidden', activeChapter !== 1);
    setAllCutoutsVisibility(true);
    worldPopupsRaised = true;
    setChapterChromeActive(true);
    foldActiveChapterPopups(true);
    if (activeChapter === 1) for (const h of worldHinges) H.fold(h, true, 0);
    else for (const h of ch2World.hinges) H.fold(h, true, 0);
    H.mixMood(curMeta().moodA, curMeta().moodB, 0);
    recomputeSceneState(curMeta().openingLine);
    renderPlacementUI();
    Object.assign(camGoal, CAM_OPEN);
    Object.assign(camCur, CAM_OPEN);
  }
  if (reqCam === 'low') {
    userCameraOverride = true;
    Object.assign(camGoal, CAM_LOW);
    Object.assign(camCur, CAM_LOW);
  } else if (reqCam === 'toc_wide_low') {
    // 精确复现用户红框截图的 22° 全书低角度全景（左右铜护角 + 完整书口 + 红丝带全入镜）
    userCameraOverride = true;
    Object.assign(camGoal, { yaw: 0, pitch: 22, dist: 112, tx: 0, tz: -3.2 });
    Object.assign(camCur, camGoal);
  } else if (reqCam === 'corner_left') {
    // 左红框放大特写：左铜护角 + 左外斜阶梯书口 + 3 层散页 + 硬壳接触暗影
    userCameraOverride = true;
    Object.assign(camGoal, { yaw: -16, pitch: 24, dist: 38, tx: -24.5, tz: 11.2 });
    Object.assign(camCur, camGoal);
  } else if (reqCam === 'corner_right') {
    // 右红框放大特写：右铜护角 + 右外斜阶梯书口 + 3 层散页 + 硬壳接触暗影
    userCameraOverride = true;
    Object.assign(camGoal, { yaw: 16, pitch: 24, dist: 38, tx: 24.5, tz: 11.2 });
    Object.assign(camCur, camGoal);
  } else if (reqCam === 'closed_corner') {
    // 合书态铜护角雕花微距特写（完整看清凹刻卷草、花结与带垫片铆钉）
    userCameraOverride = true;
    Object.assign(camGoal, { yaw: -22, pitch: 38, dist: 36, tx: 24.8, tz: 10.6 });
    Object.assign(camCur, camGoal);
  } else if (reqCam === 'closed_hero') {
    userCameraOverride = true;
    Object.assign(camGoal, { yaw: -24, pitch: 34, dist: 84, tx: 13.0, tz: -4.8 });
    Object.assign(camCur, camGoal);
  }
  syncBookState();
}
