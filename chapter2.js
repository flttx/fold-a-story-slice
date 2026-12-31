// 《纸间微光》第二章「停转的蒲公英磨坊」— 暖秋水彩跨页 + 风车磨坊 + 田鼠面包师 + 3D 掀折页(Lift-the-flap) + 3D 拉纸舌(Pull-tab)
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { BOOK_DIM } from './bookRig.js';
import { attachFoliageWind } from './natureLife.js';

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 暖秋金麦童话色盘（与第一章冷雨蓝绿形成温暖鲜明对比）
export const C2 = {
  ground: '#dfd6be',
  washGold: '#e6d3a3',
  washSage: '#c9d1b6',
  washWarm: '#eadbc0',
  path: '#e7dfd0',
  pathEdge: '#b6a382',
  millWall: '#ede3cc',
  millRoof: '#b84c35',
  wood: '#8b6343',
  woodDark: '#63432c',
  leaf: '#6b8759',
  leafGold: '#cf9e4a',
  dandelion: '#f6f0de',
  mouseFur: '#9d8a7a',
  mouseCream: '#efe6d6',
  apron: '#f7f2e8',
  ovenGlow: '#ff9d3b',
  ink: '#31261e',
  tabRed: '#c24734',
};

export const CH2_MILL_AT  = [9.5, -8.5];
export const CH2_MOUSE_AT = [4.6, -2.6];
export const CH2_FOX_START = [-11.5, -2.0];

export const CH2_SPOTS = {
  mill:   { id: 'mill',   label: '风车塔旁', role: '补齐风帆', x: 14.4, z: -2.0, r: 2.4, yaw: -0.25 },
  oven:   { id: 'oven',   label: '烤炉石阶', role: '烘暖烤炉', x: 4.4,  z: 2.6,  r: 2.3, yaw: 0.16 },
  meadow: { id: 'meadow', label: '蒲公英坡', role: '自由造景', x: -8.8, z: 2.6,  r: 2.5, yaw: 0.22 },
};
export const CH2_SPOT_ORDER = ['mill', 'oven', 'meadow'];
export const CH2_FLOWER_ANCHORS = [
  [-17.5, -9.5], [-13.5, -13.5], [-18.5, 1.5], [-8.8, 2.6],
  [-3.2, 8.6], [6.5, 8.0], [19.5, -9.0], [20.5, -1.5],
];

// ---- 1. 第二章暖秋水彩跨页贴图（金黄麦坡 + 暖石径 + 磨坊广场 + 页码 3/4） ----
export function buildChapter2SpreadTextures(THREE, { paperSheet }) {
  const W = 2048, H = 1400;
  const fullC = document.createElement('canvas'); fullC.width = W; fullC.height = H;
  const g = fullC.getContext('2d');
  const rnd = P2.rng(2042);
  const { halfW, z0, depth } = BOOK_DIM;
  const X = (wx) => ((wx + halfW) / (halfW * 2)) * W;
  const Z = (wz) => ((wz - z0) / depth) * H;
  const ppu = W / (halfW * 2);

  // 温润棉纸基底
  g.fillStyle = '#efe5d0';
  g.fillRect(0, 0, W, H);

  const pad = 1.15 * ppu;
  g.save();
  g.beginPath();
  g.rect(pad, pad, W - pad * 2, H - pad * 2);
  g.clip();

  // 暖秋金麦底色与柔和晕染
  g.fillStyle = C2.ground;
  g.fillRect(pad, pad, W - pad * 2, H - pad * 2);
  const washes = [C2.washGold, C2.washSage, C2.washWarm, '#d8c593', '#d4d8bc'];
  for (const [n, r0, r1, a] of [[38, 130, 350, 0.30], [95, 45, 130, 0.20], [260, 14, 38, 0.12]]) {
    for (let i = 0; i < n; i++) {
      const wx = rnd() * W, wy = rnd() * H, r = r0 + rnd() * (r1 - r0);
      const col = washes[Math.floor(rnd() * washes.length)];
      const gr = g.createRadialGradient(wx, wy, 0, wx, wy, r);
      gr.addColorStop(0, P2.rgba(col, a * 0.6));
      gr.addColorStop(0.78, P2.rgba(col, a));
      gr.addColorStop(1, P2.rgba(col, 0));
      g.fillStyle = gr; g.fillRect(wx - r, wy - r, r * 2, r * 2);
    }
  }

  // 麦田波浪等高纹
  for (let row = 0; row < 12; row++) {
    const wz = z0 + 2.5 + row * 3.0;
    g.strokeStyle = row % 2 === 0 ? 'rgba(186, 152, 88, 0.24)' : 'rgba(148, 162, 114, 0.22)';
    g.lineWidth = 0.55 * ppu;
    g.beginPath();
    for (let wx = -halfW; wx <= halfW; wx += 1.2) {
      const yOff = Math.sin(wx * 0.16 + row * 0.9) * 1.1;
      (wx === -halfW ? g.moveTo : g.lineTo).call(g, X(wx), Z(wz + yOff));
    }
    g.stroke();
  }

  // 蜿蜒暖石山坡小路（从左页入口通往磨坊广场）
  const pathZ = (x) => -2.2 + Math.sin(x * 0.11 + 0.6) * 3.8 + (x > 4 ? -(x - 4) * 0.22 : 0);
  g.strokeStyle = C2.pathEdge;
  g.lineWidth = 4.2 * ppu; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  for (let wx = -halfW + 1; wx <= 15; wx += 0.6) {
    (wx === -halfW + 1 ? g.moveTo : g.lineTo).call(g, X(wx), Z(pathZ(wx)));
  }
  g.stroke();
  g.strokeStyle = C2.path;
  g.lineWidth = 3.2 * ppu;
  g.stroke();

  // 磨坊前圆形石砖广场
  const drawCirclePatch = (cx, cz, rx, rz, fill, rim) => {
    g.beginPath();
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const w = 1 + 0.06 * Math.sin(a * 3 + 0.7);
      const px = X(cx + Math.cos(a) * rx * w), py = Z(cz + Math.sin(a) * rz * w);
      (i === 0 ? g.moveTo : g.lineTo).call(g, px, py);
    }
    g.closePath();
    g.fillStyle = fill; g.fill();
    g.strokeStyle = rim; g.lineWidth = 0.16 * ppu; g.stroke();
  };
  drawCirclePatch(8.8, -5.0, 9.6, 7.2, 'rgba(232, 224, 206, 0.85)', 'rgba(182, 162, 130, 0.55)');
  drawCirclePatch(CH2_SPOTS.meadow.x, CH2_SPOTS.meadow.z, 5.4, 3.8, 'rgba(236, 228, 208, 0.66)', 'rgba(190, 174, 138, 0.45)');

  // 稀疏麦穗笔触与小白蒲公英点缀
  for (let k = 0; k < 1200; k++) {
    const gx = pad + rnd() * (W - pad * 2), gy = pad + rnd() * (H - pad * 2);
    if (rnd() < 0.76) {
      g.strokeStyle = rnd() < 0.55 ? 'rgba(176, 142, 74, 0.58)' : 'rgba(116, 142, 92, 0.58)';
      g.lineWidth = 2.0;
      g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + (rnd() - 0.3) * 5, gy - 8 - rnd() * 7); g.stroke();
    } else {
      g.fillStyle = 'rgba(252, 248, 236, 0.86)';
      g.beginPath(); g.arc(gx, gy, 2.4 + rnd() * 1.8, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();

  // 温润棉纸画框 + 页码 3 / 4 + 柔和中缝脊影
  g.strokeStyle = 'rgba(128, 102, 68, 0.36)';
  g.lineWidth = 2.5;
  g.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  g.fillStyle = 'rgba(98, 76, 52, 0.72)';
  g.font = 'italic 22px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('3', pad + 44, H - 14);
  g.fillText('4', W - pad - 44, H - 14);

  const sp = g.createLinearGradient(W * 0.5 - 120, 0, W * 0.5 + 120, 0);
  sp.addColorStop(0, 'rgba(66,46,28,0)');
  sp.addColorStop(0.42, 'rgba(58,40,24,0.14)');
  sp.addColorStop(0.5, 'rgba(42,28,16,0.34)');
  sp.addColorStop(0.58, 'rgba(58,40,24,0.14)');
  sp.addColorStop(1, 'rgba(66,46,28,0)');
  g.fillStyle = sp; g.fillRect(W * 0.5 - 120, 0, 240, H);

  if (paperSheet) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.72;
    g.fillStyle = g.createPattern(paperSheet, 'repeat');
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  const sliceHalf = (isLeft) => {
    const hc = document.createElement('canvas'); hc.width = W / 2; hc.height = H;
    hc.getContext('2d').drawImage(fullC, isLeft ? 0 : W / 2, 0, W / 2, H, 0, 0, W / 2, H);
    const tex = new THREE.CanvasTexture(hc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  return { leftTex: sliceHalf(true), rightTex: sliceHalf(false) };
}

// ---- 2. 构建第二章立体纸雕群落与 2 大实体纸艺机关 ----
export function createChapter2World({ H, bookRig, seatHandleOnPage, buildBubbleCard }) {
  const { THREE } = H;
  const D = P2.draw2;
  let rnd = P2.rng(2207);
  const between = (a, b) => a + rnd() * (b - a);

  const hinges = [];
  const ch2Popup = (pts, paint, o = {}) => {
    const { extraY = 0, slopeFactor = 0.78, sink = 0.04, ...popOpts } = o;
    const h = H.popup(pts, paint, popOpts);
    seatHandleOnPage(h, popOpts.x ?? 0, { extraY, slopeFactor, sink, spreadKey: 'ch2' });
    hinges.push(h);
    return h;
  };

  // A. 立体风车磨坊塔（严格使用 boxFold 契约：front 在 z=0，wallH/roofH/paints/print）
  const millRoot = new THREE.Group();
  const paintMillFront = (P) => {
    const { box } = P, cx = (box.x0 + box.x1) / 2;
    P.gradient('#f2ead7', '#dfd2b5', 0.55); P.felt(0.85);
    P.layer((g) => {
      g.fillRect(box.x0, box.y0, box.w * 0.09, box.h);
      g.fillRect(box.x1 - box.w * 0.09, box.y0, box.w * 0.09, box.h);
      g.fillRect(box.x0, box.y0 + box.h * 0.48, box.w, box.h * 0.08);
    }, C2.wood, { lip: 0.7 });
    // 正面石砌面包烤炉拱门
    P.layer((g) => {
      g.beginPath();
      g.arc(cx, box.y0 + box.h * 0.24, box.w * 0.22, 0, Math.PI, false);
      g.lineTo(cx - box.w * 0.22, box.y0);
      g.lineTo(cx + box.w * 0.22, box.y0);
      g.closePath(); g.fill();
    }, '#7c766d', { lip: 0.7 });
    P.layer((g) => {
      g.beginPath();
      g.arc(cx, box.y0 + box.h * 0.21, box.w * 0.14, 0, Math.PI, false);
      g.lineTo(cx - box.w * 0.14, box.y0 + box.h * 0.04);
      g.lineTo(cx + box.w * 0.14, box.y0 + box.h * 0.04);
      g.closePath(); g.fill();
    }, C2.ovenGlow, { lip: 0.5 });
    P.glow((g) => {
      g.fillStyle = C2.ovenGlow;
      g.beginPath();
      g.arc(cx, box.y0 + box.h * 0.21, box.w * 0.13, 0, Math.PI, false);
      g.fill();
    });
    // 二楼圆窗
    P.layer((g) => {
      g.beginPath(); g.arc(cx, box.y0 + box.h * 0.72, box.w * 0.13, 0, Math.PI * 2); g.fill();
    }, '#ffe29c', { lip: 0.7 });
    P.glow((g) => {
      g.fillStyle = '#ffd57a';
      g.beginPath(); g.arc(cx, box.y0 + box.h * 0.72, box.w * 0.11, 0, Math.PI * 2); g.fill();
    });
    P.innerShade(C2.ink, { alpha: 0.25, blurPx: 8 });
  };
  const paintMillSide = (P) => {
    const { box } = P;
    P.gradient('#ece2cc', '#d8c9aa', 0.55); P.felt(0.85);
    P.layer((g) => {
      g.fillRect(box.x0, box.y0, box.w * 0.09, box.h);
      g.fillRect(box.x1 - box.w * 0.09, box.y0, box.w * 0.09, box.h);
      g.fillRect(box.x0, box.y0 + box.h * 0.48, box.w, box.h * 0.08);
    }, C2.wood, { lip: 0.7 });
    P.innerShade(C2.ink, { alpha: 0.25, blurPx: 8 });
  };
  const paintMillRoof = (P) => {
    const { box } = P;
    P.gradient(P2.shade(C2.millRoof, 0.12), P2.shade(C2.millRoof, -0.15), 0.55); P.felt(0.9);
    P.layer((g) => {
      for (let y = 0.14; y < 0.92; y += 0.18) g.fillRect(box.x0, box.y0 + box.h * y, box.w, box.h * 0.035);
    }, P2.shade(C2.millRoof, -0.22), { lip: 0.5 });
  };

  const millBaseBox = boxFold({
    w: 5.0, d: 4.2, wallH: 5.6, roofH: 2.3, overhang: 0.42,
    paper: H.paper, thickness: 0.08, edgeWidth: 0.05, seed: 2301,
    print: { pxPerUnit: 52 },
    paints: { front: paintMillFront, back: paintMillSide, gable: paintMillSide, roof: paintMillRoof }
  });
  millBaseBox.userData.follow(1);
  H.glowing(millBaseBox);
  millRoot.add(millBaseBox);

  // 4 叶木质风车叶轮（紧贴 z=0 磨坊正面墙壁，带水平木轴伸出 0.48 避开屋檐）
  const rotorPivot = new THREE.Group();
  rotorPivot.position.set(0, 4.45, 0.52);
  millRoot.add(rotorPivot);

  const bladePts = P2.fromDrawing((g) => {
    D.rect(g, -0.16, 0, 0.32, 3.6, 0.04);
    D.rect(g, 0.12, 0.85, 1.05, 2.6, 0.06);
  }, { w: 1.4, h: 3.7, name: 'mill_blade' });
  const bladePaint = (P) => {
    const { box } = P;
    P.gradient('#efe4cc', '#d7c5a1', 0.5); P.felt(0.85);
    P.layer((g) => {
      g.fillRect(box.x0, box.y0, box.w * 0.24, box.h);
      for (let y = 0.26; y <= 0.96; y += 0.17) g.fillRect(box.x0, box.y0 + box.h * y, box.w, box.h * 0.04);
    }, C2.wood, { lip: 0.65 });
  };
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2 + 0.35;
    const bCard = makeCard(bladePts, {
      paint: bladePaint, paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 52, seed: 2320 + i, back: 'mirror'
    });
    arm.add(bCard);
    rotorPivot.add(arm);
  }
  const hubMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.62, 12),
    paperMaterial({ color: C2.woodDark })
  );
  hubMesh.rotation.x = Math.PI / 2;
  hubMesh.position.z = -0.22;
  rotorPivot.add(hubMesh);

  // 磨坊右侧滑轮横梁与面包吊篮（贴靠右山墙 z=-0.9，带竖绳悬挂）
  const beamMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.18), paperMaterial({ color: C2.woodDark }));
  beamMesh.position.set(2.9, 5.1, -0.9);
  millRoot.add(beamMesh);
  const ropeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.2, 0.06), paperMaterial({ color: '#c4ab82' }));
  ropeMesh.position.set(3.45, 3.0, -0.9);
  millRoot.add(ropeMesh);

  const basketGroup = new THREE.Group();
  basketGroup.position.set(3.45, 0.85, -0.9);
  const basketPts = P2.fromDrawing((g) => {
    D.rect(g, -0.72, 0, 1.44, 0.92, 0.12);
    D.ell(g, -0.22, 0.98, 0.42, 0.24);
    D.ell(g, 0.26, 0.96, 0.38, 0.22);
  }, { w: 1.6, h: 1.3, name: 'bread_basket' });
  const basketCard = makeCard(basketPts, {
    paper: H.paper, thickness: 0.06, edgeWidth: 0.04, pxPerUnit: 64, seed: 2340, back: 'mirror',
    paint: (P) => {
      const { box } = P;
      P.gradient('#c79256', '#9a6835', 0.5); P.felt(0.8);
      P.layer((g) => {
        g.beginPath();
        g.ellipse(box.x0 + box.w * 0.38, box.y1 - box.h * 0.18, box.w * 0.24, box.h * 0.16, 0, 0, Math.PI * 2);
        g.ellipse(box.x0 + box.w * 0.65, box.y1 - box.h * 0.20, box.w * 0.22, box.h * 0.15, 0, 0, Math.PI * 2);
        g.fill();
      }, '#e3aa56', { lip: 0.7 });
    }
  });
  basketGroup.add(basketCard);
  millRoot.add(basketGroup);

  // 使用标准 popup 铰链（无 self: true），合书/翻页时整座磨坊干净折平到书页上！
  const millHandle = ch2Popup(null, null, {
    node: millRoot, height: 8.2, x: CH2_MILL_AT[0], z: CH2_MILL_AT[1], yaw: -0.22, sink: 0.12
  });

  // B. 机关 ①：3D 掀折页（Lift-the-flap — 覆在磨坊前齿轮暗格上的可掀起枯枝纸门！）
  const flapGroup = new THREE.Group();
  const flapX = CH2_MILL_AT[0] - 0.8, flapZ = CH2_MILL_AT[1] + 4.4;
  flapGroup.position.set(flapX, bookRig.pageHeight(flapX, 'ch2') + 0.06, flapZ);
  flapGroup.rotation.order = 'ZYX';
  flapGroup.rotation.y = -0.18;
  flapGroup.rotation.z = bookRig.pageSlope(flapX, 'ch2') * 0.85;
  H.scene.add(flapGroup);

  // 暗格底片（掀开后露出干净的小麦齿轮与金色牛皮纸礼签）
  const underFlapC = document.createElement('canvas'); underFlapC.width = 256; underFlapC.height = 192;
  {
    const g = underFlapC.getContext('2d');
    g.fillStyle = '#4a3829'; g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#d9b15e'; g.lineWidth = 4; g.strokeRect(10, 10, 236, 172);
    // 齿轮纹样
    g.strokeStyle = '#e6c57a'; g.lineWidth = 5;
    g.beginPath(); g.arc(128, 96, 42, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f2d99a'; g.font = 'bold 24px "PingFang SC", sans-serif'; g.textAlign = 'center';
    g.fillText('⚙ 齿轮已畅通', 128, 104);
  }
  const underFlapTex = new THREE.CanvasTexture(underFlapC); underFlapTex.colorSpace = THREE.SRGBColorSpace;
  const underFlapMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.5),
    paperMaterial({ map: underFlapTex })
  );
  underFlapMesh.rotation.x = -Math.PI / 2;
  underFlapMesh.position.set(0, 0.01, 0);
  flapGroup.add(underFlapMesh);

  // 可绕北边铰链向上 140° 掀开的枯枝纸盖
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.05, -1.25); // 铰链在 -Z 边缘
  flapGroup.add(flapPivot);

  const flapTopC = document.createElement('canvas'); flapTopC.width = 256; flapTopC.height = 192;
  {
    const g = flapTopC.getContext('2d');
    g.fillStyle = '#d9c59e'; g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#8b6343'; g.lineWidth = 5; g.strokeRect(6, 6, 244, 180);
    // 交叉枯枝与红落叶
    g.strokeStyle = '#5c3c24'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(34, 42); g.lineTo(222, 138); g.moveTo(214, 36); g.lineTo(44, 146); g.stroke();
    g.fillStyle = '#c45338';
    for (const [lx, ly] of [[74, 62], [176, 86], [122, 114]]) {
      g.beginPath(); g.ellipse(lx, ly, 16, 9, 0.4, 0, Math.PI * 2); g.fill();
    }
    // 醒目手绘掀起小折角提示
    g.fillStyle = '#b8462e';
    g.beginPath(); g.moveTo(192, 192); g.lineTo(256, 134); g.lineTo(256, 192); g.closePath(); g.fill();
    g.fillStyle = '#33241a'; g.font = 'bold 24px "PingFang SC", sans-serif'; g.textAlign = 'center';
    g.fillText('点击掀开枯枝', 118, 174);
  }
  const flapTopTex = new THREE.CanvasTexture(flapTopC); flapTopTex.colorSpace = THREE.SRGBColorSpace;
  const flapLidGeo = new THREE.BoxGeometry(3.4, 0.08, 2.5);
  flapLidGeo.translate(0, 0.04, 1.25); // 铰链位于 z=0，盖板向 +Z 延伸
  const flapEdgeMat = paperMaterial({ color: '#9c7e58' });
  const flapLidMesh = new THREE.Mesh(flapLidGeo, [
    flapEdgeMat, flapEdgeMat,
    paperMaterial({ map: flapTopTex }),
    paperMaterial({ color: '#eadcc0' }),
    flapEdgeMat, flapEdgeMat
  ]);
  flapLidMesh.castShadow = true;
  flapLidMesh.receiveShadow = true;
  flapPivot.add(flapLidMesh);

  // C. 机关 ②：3D 嵌页模切槽红卡纸拉舌（Pull-tab — 位于右页焦段清晰区 x=9.8..16.2, z=3.0，窄屏/宽屏均清晰锐利！）
  const pullSlotGroup = new THREE.Group();
  const tabBaseX = 9.8;
  const tabZ = 3.0;
  const slotSlit = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 3.1),
    paperMaterial({ color: '#3b2a1e' })
  );
  slotSlit.position.set(tabBaseX, bookRig.pageHeight(tabBaseX, 'ch2') + 0.04, tabZ);
  pullSlotGroup.add(slotSlit);
  H.scene.add(pullSlotGroup);

  const pullTabGroup = new THREE.Group();
  pullTabGroup.position.set(tabBaseX, bookRig.pageHeight(tabBaseX + 2.5, 'ch2') + 0.08, tabZ);
  pullTabGroup.rotation.z = bookRig.pageSlope(tabBaseX + 2.5, 'ch2') * 0.85;
  H.scene.add(pullTabGroup);

  const tabC = document.createElement('canvas'); tabC.width = 320; tabC.height = 128;
  {
    const g = tabC.getContext('2d');
    g.fillStyle = C2.tabRed; g.fillRect(0, 0, 320, 128);
    g.strokeStyle = '#f2d38a'; g.lineWidth = 4; g.strokeRect(10, 12, 296, 104);
    g.fillStyle = '#fbf2de'; g.font = 'bold 34px "PingFang SC", sans-serif'; g.textAlign = 'center';
    g.fillText('拉动转风车 →', 164, 76);
  }
  const tabTex = new THREE.CanvasTexture(tabC); tabTex.colorSpace = THREE.SRGBColorSpace;
  const tabGeo = new THREE.BoxGeometry(6.4, 0.12, 2.5);
  tabGeo.translate(3.2, 0.06, 0);
  const tabSideMat = paperMaterial({ color: '#8a2d20' });
  const pullTabMesh = new THREE.Mesh(tabGeo, [
    tabSideMat, tabSideMat,
    paperMaterial({ map: tabTex }),
    tabSideMat, tabSideMat, tabSideMat
  ]);
  pullTabMesh.castShadow = true;
  pullTabMesh.receiveShadow = true;
  pullTabGroup.add(pullTabMesh);

  // D. 田鼠面包师立体纸雕
  const mouseGroup = new THREE.Group();
  const mouseBody = new THREE.Group();
  mouseGroup.add(mouseBody);
  const mousePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C2.mouseFur);
    D.ell(gg, 0, 0.72, 0.62, 0.70);
    D.ell(gg, -0.46, 1.80, 0.28, 0.28);
    D.ell(gg, 0.46, 1.80, 0.28, 0.28);
    D.ell(gg, 0, 1.48, 0.56, 0.48);
    gg.fillStyle = ink(C2.mouseCream);
    D.ell(gg, -0.46, 1.80, 0.15, 0.15);
    D.ell(gg, 0.46, 1.80, 0.15, 0.15);
    D.ell(gg, 0, 1.32, 0.34, 0.22);
    // 白色厨师高帽与小围裙
    gg.fillStyle = ink(C2.apron);
    D.rect(gg, -0.36, 1.84, 0.72, 0.26, 0.06);
    D.ell(gg, 0, 2.22, 0.46, 0.30);
    D.rect(gg, -0.38, 0.20, 0.76, 0.74, 0.08);
    gg.fillStyle = ink('#261810', 'print');
    D.ell(gg, -0.18, 1.52, 0.055, 0.065);
    D.ell(gg, 0.18, 1.52, 0.055, 0.065);
    D.ell(gg, 0, 1.36, 0.065, 0.05);
  }, { w: 1.5, h: 2.65, name: 'mouse_baker' });
  const mCard = makeCard(mousePiece[0], {
    paint: mousePiece[1], paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 64, seed: 2401, back: 'mirror', folds: ['bottom']
  });
  mouseBody.add(mCard);
  mouseGroup.userData.body = mouseBody;
  const mouseHandle = ch2Popup(null, null, {
    node: mouseGroup, height: 3.2, x: CH2_MOUSE_AT[0], z: CH2_MOUSE_AT[1], yaw: -0.25, scale: 1.28, sway: 0.14
  });

  // E. 蒲公英纸树、金麦丛、干草垛与远山
  function dandelionTreePiece(scaleH = 7.4) {
    const w = scaleH * 0.76, r = w * 0.42, cy = scaleH - r;
    const outline = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy, rx: r, ry: r * 0.94, lobes: 14, depth: 0.11, wobble: 0.04, stalk: { w: w * 0.14, base: 0 } }), rnd);
    const paint = (P) => {
      const { box, r: pr } = P, cx = (box.x0 + box.x1) / 2;
      P.gradient('#faf4e3', '#e2d7bc', 0.55); P.felt(0.9);
      P.layer((g) => {
        g.fillRect(cx - box.w * 0.06, box.y0, box.w * 0.12, box.h * 0.56);
      }, C2.leaf, { lip: 0.75 });
      P.layer((g) => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const rr = box.w * (0.20 + pr() * 0.18);
          g.beginPath(); g.arc(cx + Math.cos(a) * rr, box.y0 + box.h * 0.66 + Math.sin(a) * rr * 0.9, box.w * 0.055, 0, Math.PI * 2); g.fill();
        }
      }, '#ffffff', { lip: 0.5 });
      P.innerShade(C2.ink, { alpha: 0.22, blurPx: 9 });
    };
    return [outline, paint];
  }

  function autumnHillock(x, z, w, h, yaw = 0) {
    const peak = (pw, ph) => {
      const p = [[pw / 2, 0]];
      for (let i = 1; i < 24; i++) {
        const t = i / 24, px = pw / 2 - t * pw, k = Math.min(1, Math.abs(px / (pw / 2)));
        p.push([px, ph * (1 - Math.pow(k, 1.6))]);
      }
      p.push([-pw / 2, 0]);
      return p;
    };
    const layers = Array.from({ length: 3 }, (_, k) => ({
      pts: P2.roughen(peak(w * (1 - k * 0.14), h * (1 - k * 0.2)), rnd),
      paint: (P) => {
        const col = ['#b6a06e', '#c8b37c', '#d8c896'][k];
        P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.1), 0.5); P.felt(0.75);
      },
      z: k * 0.5
    }));
    const node = layeredCard(layers, H.cardOpts(x, z));
    ch2Popup(null, null, { node, height: h, x, z, yaw, sink: 0.14 });
  }

  const wheatTuft = () => [P2.shape.mound(rnd, { w: 3.4, h: 2.5, lobes: 8, depth: 0.42 }), (P) => {
    P.gradient('#d6ad58', '#a8833a', 0.5); P.felt(0.85);
  }];
  const haystack = () => [P2.roughen(P2.shape.mound(rnd, { w: 4.0, h: 2.6, lobes: 5, depth: 0.12 }), rnd), (P) => {
    P.gradient('#dfbe71', '#b48d42', 0.55); P.felt(0.9);
    P.innerShade(C2.ink, { alpha: 0.24, blurPx: 8 });
  }];

  // 远山
  autumnHillock(-17, -18, 12, 7.2, 0.12);
  autumnHillock(-2, -19, 11, 6.8, -0.05);
  autumnHillock(19, -18, 10, 6.6, -0.16);

  // 蒲公英大树与麦穗草垛（严格避开 3 个落点与磨坊前广场；挂入世界空间柔性风弯，根部零漂移）
  const dandelionPts = [[-17.5, -9.5, 8.2], [-13.5, -13.5, 7.2], [-18.5, 1.5, 7.6], [19.5, -9.0, 8.0], [20.5, -1.5, 6.8]];
  for (const [dx, dz, dh] of dandelionPts) {
    const h = ch2Popup(...dandelionTreePiece(dh), { x: dx, z: dz, cross: true, sway: 0.06, sink: 0.08 });
    attachFoliageWind(h.pivot, { amp: 0.34, height: dh, flutter: 0.030 });
  }
  for (const [hx, hz] of [[-14.5, -5.5], [-4.2, -12.8], [19.6, 5.2], [-16.0, 7.5]]) {
    ch2Popup(...haystack(), { x: hx, z: hz, yaw: between(-0.3, 0.3), scale: 0.92, sink: 0.08 });
  }
  for (const [tx, tz] of [[-11.2, 8.2], [-3.2, 8.6], [6.5, 8.0], [14.5, 8.2], [-7.5, -8.8], [2.2, -11.5]]) {
    const h = ch2Popup(...wheatTuft(), { x: tx, z: tz, yaw: between(-0.4, 0.4), sway: 0.05, sink: 0.06 });
    attachFoliageWind(h.pivot, { amp: 0.24, height: 2.5, flutter: 0.025 });
  }

  // F. 第二章 3D 场景直觉引导气泡（风车旁风帆提示 + 烤炉旁暖意提示）
  const millWishBubble = ch2Popup(null, null, {
    node: buildBubbleCard('wish'), height: 1.9,
    x: CH2_SPOTS.mill.x, z: CH2_SPOTS.mill.z - 0.5, yaw: -0.1, scale: 0.86, sway: 0.45, extraY: 1.9, slopeFactor: 0.2
  });
  const ovenWishBubble = ch2Popup(null, null, {
    node: buildBubbleCard('house'), height: 1.9,
    x: CH2_SPOTS.oven.x, z: CH2_SPOTS.oven.z - 0.5, yaw: 0.1, scale: 0.84, sway: 0.45, extraY: 1.75, slopeFactor: 0.2
  });

  // G. 状态控制（掀折页进度、拉纸舌位移、风车转速、烤炉与吊篮动画）
  let flapOpen = false;
  let flapAngle = 0;
  let tabPull = 0;       // 0..1 纸舌拉出比例
  let tabTarget = 0;
  let rotorAngle = 0;
  let rotorSpeed = 0;
  let jamShake = 0;
  let visible = false;

  function setVisible(vis, { hasSail = false, ovenWarmed = false } = {}) {
    visible = vis;
    for (const h of hinges) {
      if (h === millWishBubble) h.group.visible = vis && !hasSail;
      else if (h === ovenWishBubble) h.group.visible = vis && !ovenWarmed;
      else h.group.visible = vis;
    }
    flapGroup.visible = vis;
    pullSlotGroup.visible = vis;
    pullTabGroup.visible = vis;
  }

  function foldAll(up, { hasSail = false, ovenWarmed = false } = {}) {
    const maxOrder = hinges.length ? Math.max(...hinges.map(h => h.order)) : 0;
    for (const h of hinges) {
      if (up && h === millWishBubble && hasSail) continue;
      if (up && h === ovenWishBubble && ovenWarmed) continue;
      const delay = up ? (0.04 + h.order * 0.05 + h.jit) : ((maxOrder - h.order) * 0.02);
      H.fold(h, up, delay);
    }
  }

  function update(t, dt, { millPowered, ovenWarmed, hasSail }) {
    if (!visible) return;
    const stepDt = Math.min(dt, 0.05);

    // 1) 3D 掀折页 0° -> 142° 平滑翻转
    const targetAng = flapOpen ? -Math.PI * 0.78 : 0;
    flapAngle += (targetAng - flapAngle) * Math.min(1, stepDt * 7.5);
    flapPivot.rotation.x = flapAngle;

    // 2) 3D 嵌页拉纸舌滑动并贴合右页拱弧
    tabPull += (tabTarget - tabPull) * Math.min(1, stepDt * 9.0);
    const curTabX = tabBaseX + tabPull * 3.8;
    pullTabGroup.position.set(curTabX, bookRig.pageHeight(curTabX + 2.5, 'ch2') + 0.08, tabZ);
    pullTabGroup.rotation.z = bookRig.pageSlope(curTabX + 2.5, 'ch2') * 0.85;

    // 3) 风车叶轮旋转与卡顿震动
    const targetSpeed = millPowered ? 2.4 : (flapOpen && tabPull > 0.2 ? 0.55 : 0);
    rotorSpeed += (targetSpeed - rotorSpeed) * Math.min(1, stepDt * 2.5);
    rotorAngle -= rotorSpeed * stepDt;
    if (jamShake > 0) {
      jamShake = Math.max(0, jamShake - stepDt * 3.0);
      rotorPivot.rotation.z = rotorAngle + Math.sin(jamShake * Math.PI * 6) * 0.14 * jamShake;
    } else {
      rotorPivot.rotation.z = rotorAngle;
    }

    // 4) 面包吊篮随风车运转缓缓升起
    const targetBasketY = millPowered ? 3.25 : 0.85;
    basketGroup.position.y += (targetBasketY - basketGroup.position.y) * Math.min(1, stepDt * 2.4);

    // 5) 田鼠面包师动作
    if (mouseBody) {
      if (millPowered && ovenWarmed) {
        mouseBody.position.y = Math.abs(Math.sin(t * 5.8)) * 0.34;
        mouseBody.rotation.z = Math.sin(t * 3.0) * 0.07;
      } else {
        mouseBody.position.y = 0;
        mouseBody.rotation.z = Math.sin(t * 1.8) * 0.03;
      }
    }

    // 6) 气泡显隐与轻微上下浮游
    millWishBubble.group.visible = !hasSail;
    ovenWishBubble.group.visible = !ovenWarmed;
    millWishBubble.group.position.y = bookRig.pageHeight(CH2_SPOTS.mill.x, 'ch2') + 1.9 + Math.sin(t * 2.5) * 0.12;
    ovenWishBubble.group.position.y = bookRig.pageHeight(CH2_SPOTS.oven.x, 'ch2') + 1.75 + Math.sin(t * 2.3 + 1.2) * 0.12;
  }

  return {
    hinges,
    millHandle,
    mouseHandle,
    flapLidMesh,
    pullTabMesh,
    flapPos: [flapX, flapZ],
    setVisible,
    foldAll,
    update,
    isFlapOpen: () => flapOpen,
    openFlap: () => { const first = !flapOpen; flapOpen = true; return first; },
    getTabPull: () => tabPull,
    getTabTarget: () => tabTarget,
    setTabTarget: (v) => { tabTarget = Math.min(1, Math.max(0, v)); },
    triggerJamShake: () => { jamShake = 1.0; },
  };
}
