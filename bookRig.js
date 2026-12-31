// 《纸间微光》真实精装立体书 3D 结构模块（暖棕半皮圆脊 + 森林绿亚麻布面 + 铜质护角 + 双侧层叠页垛 + 柔和书页拱弧 + 柔性曲面翻页）
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const BOOK_DIM = {
  halfW: 27.2,         // 单页纸宽（展开总宽 54.4）
  depth: 37.2,         // 书页纵深
  zMid: -5.0,
  z0: -5.0 - 18.6,     // -23.6
  z1: -5.0 + 18.6,     // +13.6
  overhang: 1.25,      // 精装硬壳飘口（Squares）
  boardThick: 0.54,    // 精装硬壳厚度
  totalThick: 2.35,    // 全书内页总厚度（左右页垛守恒）
  spineGap: 0.38,      // 展开后左右硬壳间的书脊间隙
};

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---- 书页拱弧高度函数（支持 Experiment A：'full' 轻拱弧全曲面 vs 'stage' 外圈拱弧+中心微平舞台，及合书->开书平滑插值 openBlend） ----
export function evalPageProfile(x, { leftRatio = 0.30, archMode = 'full', openBlend = 1 } = {}) {
  const { halfW, boardThick, totalThick } = BOOK_DIM;
  const side = x < 0 ? -1 : 1;
  const u = Math.min(1, Math.abs(x) / halfW);

  const leftThick  = Math.max(0.28, totalThick * leftRatio);
  const rightThick = Math.max(0.28, totalThick * (1 - leftRatio));
  const edgeY = boardThick + (side < 0 ? leftThick : rightThick);
  const spineY = boardThick + Math.min(leftThick, rightThick) * 0.48 + 0.24;

  let openY;
  if (archMode === 'stage') {
    // 外圈拱弧 + 中心微平舞台：中缝柔和落谷，页心略缓，外缘自然下垂贴合页垛
    const baseY = spineY + (edgeY - spineY) * Math.pow(u, 0.52);
    const wave = Math.sin(Math.PI * Math.pow(u, 0.72));
    const plateau = Math.pow(Math.max(0, wave), 0.62);
    openY = baseY + 0.64 * plateau;
  } else {
    // 经典 1:22 精装立体书轻拱弧全曲面
    const baseY = spineY + (edgeY - spineY) * Math.pow(u, 0.58);
    const arch = 1.06 * Math.sin(Math.PI * Math.pow(u, 0.70));
    openY = baseY + arch;
  }
  if (openBlend >= 0.999) return openY;
  // 合书态书页紧贴于封面内衬下方 (y = 2.892 vs 内衬 2.898)，零悬浮缝隙且绝不穿帮！
  const closedY = 0.04 + boardThick + totalThick - 0.038;
  return closedY + (openY - closedY) * openBlend;
}

export function evalPageSlope(x, opts) {
  const eps = 0.35;
  const y0 = evalPageProfile(Math.max(-BOOK_DIM.halfW, x - eps), opts);
  const y1 = evalPageProfile(Math.min(BOOK_DIM.halfW, x + eps), opts);
  return Math.atan2(y1 - y0, eps * 2);
}

// ---- 1. 精装封面贴图 + 凹凸法线贴图（暖棕皮质书脊拼布 + 森林绿亚麻布面 + 凹印烫金） ----
function makeHalfLeatherCoverTextures(THREE, isFront = true) {
  const W = 1024, H = 1360;
  const colC = document.createElement('canvas'); colC.width = W; colC.height = H;
  const g = colC.getContext('2d');

  const hgtC = document.createElement('canvas'); hgtC.width = W; hgtC.height = H;
  const hg = hgtC.getContext('2d');
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, W, H);

  const rnd = P2.rng(isFront ? 901 : 902);
  const leatherW = Math.round(W * 0.24);
  const leatherX0 = isFront ? 0 : W - leatherW;
  const clothX0 = isFront ? leatherW : 0;
  const clothW = W - leatherW;

  // 森林绿亚麻布底色
  g.fillStyle = '#27443b';
  g.fillRect(clothX0, 0, clothW, H);
  // 细微布面色晕与经纬亚麻织纹
  const clothGrad = g.createRadialGradient(clothX0 + clothW * 0.5, H * 0.45, 80, clothX0 + clothW * 0.5, H * 0.5, W * 0.72);
  clothGrad.addColorStop(0, 'rgba(62, 102, 88, 0.24)');
  clothGrad.addColorStop(1, 'rgba(18, 34, 28, 0.34)');
  g.fillStyle = clothGrad;
  g.fillRect(clothX0, 0, clothW, H);

  // 亚麻经纬布纹（颜色 + 高度图同步）
  for (let y = 0; y < H; y += 4) {
    const a = 0.03 + rnd() * 0.025;
    g.fillStyle = y % 8 === 0 ? `rgba(255,248,232,${a})` : `rgba(12,24,20,${a})`;
    g.fillRect(clothX0, y, clothW, 1.6);
    hg.fillStyle = y % 8 === 0 ? '#8c8c8c' : '#747474';
    hg.fillRect(clothX0, y, clothW, 1.6);
  }
  for (let x = clothX0; x < clothX0 + clothW; x += 4) {
    const a = 0.025 + rnd() * 0.02;
    g.fillStyle = x % 8 === 0 ? `rgba(255,248,232,${a})` : `rgba(12,24,20,${a})`;
    g.fillRect(x, 0, 1.5, H);
    hg.fillStyle = x % 8 === 0 ? '#8a8a8a' : '#767676';
    hg.fillRect(x, 0, 1.5, H);
  }

  // 暖棕手工粒面皮质书脊拼布
  const lg = g.createLinearGradient(leatherX0, 0, leatherX0 + leatherW, 0);
  if (isFront) {
    lg.addColorStop(0, '#442718');
    lg.addColorStop(0.22, '#623a25');
    lg.addColorStop(0.84, '#5a3521');
    lg.addColorStop(1, '#3f2315');
  } else {
    lg.addColorStop(0, '#3f2315');
    lg.addColorStop(0.16, '#5a3521');
    lg.addColorStop(0.78, '#623a25');
    lg.addColorStop(1, '#442718');
  }
  g.fillStyle = lg;
  g.fillRect(leatherX0, 0, leatherW, H);
  hg.fillStyle = '#929292'; // 皮质微高于布面，形成真实拼接阶梯
  hg.fillRect(leatherX0, 0, leatherW, H);

  // 皮质细粒面颗粒
  for (let i = 0; i < 4200; i++) {
    const px = leatherX0 + rnd() * leatherW;
    const py = rnd() * H;
    const r = 1.2 + rnd() * 2.2;
    const light = rnd() > 0.5;
    g.fillStyle = light ? 'rgba(176,122,82,0.09)' : 'rgba(26,12,6,0.12)';
    g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
    hg.fillStyle = light ? '#9c9c9c' : '#828282';
    hg.beginPath(); hg.arc(px, py, r, 0, Math.PI * 2); hg.fill();
  }

  // 压槽（French Joint）与皮布拼接处烫金细线
  const seamX = isFront ? leatherW : W - leatherW;
  const jointX = isFront ? 58 : W - 58;
  g.fillStyle = 'rgba(18, 9, 4, 0.42)';
  g.fillRect(jointX - 6, 0, 12, H);
  hg.fillStyle = '#505050';
  hg.fillRect(jointX - 6, 0, 12, H);

  // 皮布接缝阴影 + 精致烫金边饰
  g.fillStyle = 'rgba(16, 10, 6, 0.45)';
  g.fillRect(seamX - 3, 0, 6, H);
  g.strokeStyle = '#d9b15e';
  g.lineWidth = 3;
  const goldLineX = isFront ? seamX - 11 : seamX + 11;
  g.beginPath(); g.moveTo(goldLineX, 42); g.lineTo(goldLineX, H - 42); g.stroke();
  hg.strokeStyle = '#606060';
  hg.lineWidth = 4;
  hg.beginPath(); hg.moveTo(goldLineX, 42); hg.lineTo(goldLineX, H - 42); hg.stroke();
  // 烫金小圆珠点饰
  g.fillStyle = '#e2be71';
  for (let y = 76; y <= H - 76; y += 34) {
    g.beginPath(); g.arc(isFront ? goldLineX - 9 : goldLineX + 9, y, 2.6, 0, Math.PI * 2); g.fill();
  }

  // 封面绿色布面区域：复古烫金框与凹印《纸间微光》
  const fx0 = isFront ? leatherW + 42 : 52;
  const fx1 = isFront ? W - 56 : W - leatherW - 42;
  const fw = fx1 - fx0;
  const fcx = (fx0 + fx1) / 2;

  const drawDebossedStroke = (fn, lineW, color = '#dfb764') => {
    g.strokeStyle = color; g.lineWidth = lineW; fn(g); g.stroke();
    hg.strokeStyle = '#585858'; hg.lineWidth = lineW + 2; fn(hg); hg.stroke();
  };

  drawDebossedStroke((ctx) => { ctx.beginPath(); ctx.rect(fx0, 68, fw, H - 136); }, 4.5);
  drawDebossedStroke((ctx) => { ctx.beginPath(); ctx.rect(fx0 + 18, 86, fw - 36, H - 172); }, 2.0, 'rgba(223,183,100,0.82)');

  // 内框四角复古小花结
  for (const [cx, cy] of [[fx0 + 38, 106], [fx1 - 38, 106], [fx0 + 38, H - 106], [fx1 - 38, H - 106]]) {
    g.fillStyle = '#e2be71';
    g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
    hg.fillStyle = '#555555';
    hg.beginPath(); hg.arc(cx, cy, 6, 0, Math.PI * 2); hg.fill();
  }

  if (isFront) {
    // 烫金书名（凹印）
    const drawTextBoth = (text, x, y, font, col) => {
      g.font = font; g.textAlign = 'center'; g.fillStyle = col; g.fillText(text, x, y);
      hg.font = font; hg.textAlign = 'center'; hg.fillStyle = '#4e4e4e'; hg.fillText(text, x, y);
    };
    drawTextBoth('纸 间 微 光', fcx, 310, 'bold 84px "Songti SC", "Noto Serif SC", Georgia, serif', '#f2d48e');
    drawTextBoth('GLIMMERS BETWEEN THE PAGES', fcx, 372, '22px Georgia, serif', 'rgba(242,212,142,0.84)');

    // 精致分割星线
    drawDebossedStroke((ctx) => {
      ctx.beginPath(); ctx.moveTo(fcx - 160, 418); ctx.lineTo(fcx - 24, 418);
      ctx.moveTo(fcx + 24, 418); ctx.lineTo(fcx + 160, 418);
    }, 1.8, 'rgba(232,198,120,0.75)');
    g.fillStyle = '#f2d48e'; g.font = '24px serif'; g.textAlign = 'center'; g.fillText('✦', fcx, 426);

    // 中央烫金纹章：纸船、星芒与水纹
    g.save(); g.translate(fcx, 680);
    hg.save(); hg.translate(fcx, 680);
    drawDebossedStroke((ctx) => { ctx.beginPath(); ctx.arc(0, 0, 152, 0, Math.PI * 2); }, 3.2, '#e3be6e');
    drawDebossedStroke((ctx) => { ctx.beginPath(); ctx.arc(0, 0, 134, 0, Math.PI * 2); }, 1.4, 'rgba(227,190,110,0.75)');

    const drawBoatEmblem = (ctx, fillCol) => {
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.moveTo(-84, 30); ctx.lineTo(84, 30); ctx.lineTo(52, 70); ctx.lineTo(-52, 70); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-48, 22); ctx.lineTo(0, -76); ctx.lineTo(48, 22); ctx.closePath(); ctx.fill();
      // 星芒微光
      for (const [sx, sy, sr] of [[0, -100, 6.5], [-56, -58, 3.8], [62, -50, 4.2], [-86, -12, 2.8], [88, -18, 2.8]]) {
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
    };
    drawBoatEmblem(g, '#ebd088');
    drawBoatEmblem(hg, '#505050');
    drawDebossedStroke((ctx) => {
      ctx.beginPath();
      ctx.moveTo(-76, 88); ctx.quadraticCurveTo(-38, 78, 0, 88); ctx.quadraticCurveTo(38, 98, 76, 88);
    }, 2.4, 'rgba(235,208,136,0.82)');
    g.restore(); hg.restore();

    drawTextBoth('第一卷 · 林间雨季', fcx, 1020, '30px "Songti SC", "Noto Serif SC", serif', '#ebd088');
    drawTextBoth('— 轻触封面翻开 —', fcx, 1135, '22px "PingFang SC", sans-serif', 'rgba(242,212,142,0.68)');
  } else {
    // 封底极简印记
    g.save(); g.translate(fcx, H * 0.5);
    g.strokeStyle = 'rgba(223,183,100,0.65)'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(223,183,100,0.78)'; g.font = '34px serif'; g.textAlign = 'center'; g.fillText('✦', 0, 12);
    g.restore();
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(P2.normalMap(hgtC, 1.9));
  normalMap.anisotropy = 4;
  return { map, normalMap };
}

// ---- 2. 书内环衬纸（硬壳内侧包边 + 淡雅棉纸贴衬 + 页底压痕柔影） ----
function makeInsideBoardTexture(THREE, isFront = true) {
  const W = 512, H = 680;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // 包边外框（森林绿布 + 暖棕皮质书脊翻边）
  g.fillStyle = '#2b4a40';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#5a3622';
  g.fillRect(0, 0, 96, H);

  // 居中温润棉纸环衬
  const pad = 26;
  g.fillStyle = '#e7ddc8';
  g.fillRect(pad, pad, W - pad * 2, H - pad * 2);
  g.strokeStyle = 'rgba(138, 108, 66, 0.34)';
  g.lineWidth = 1.6;
  g.strokeRect(pad + 10, pad + 10, W - (pad + 10) * 2, H - (pad + 10) * 2);

  // 页垛压在硬壳内衬上的柔和深色折角接触阴影（让页垛真正“压”在硬壳飘口上）
  const aoOuter = g.createLinearGradient(W - 60, 0, W - 4, 0);
  aoOuter.addColorStop(0, 'rgba(22, 14, 8, 0.44)');
  aoOuter.addColorStop(0.55, 'rgba(22, 14, 8, 0.16)');
  aoOuter.addColorStop(1, 'rgba(22, 14, 8, 0)');
  g.fillStyle = aoOuter; g.fillRect(W - 60, 0, 56, H);

  const aoBot = g.createLinearGradient(0, H - 56, 0, H - 4);
  aoBot.addColorStop(0, 'rgba(22, 14, 8, 0.42)');
  aoBot.addColorStop(0.55, 'rgba(22, 14, 8, 0.14)');
  aoBot.addColorStop(1, 'rgba(22, 14, 8, 0)');
  g.fillStyle = aoBot; g.fillRect(0, H - 56, W, 52);

  const aoTop = g.createLinearGradient(0, 4, 0, 56);
  aoTop.addColorStop(0, 'rgba(22, 14, 8, 0)');
  aoTop.addColorStop(0.45, 'rgba(22, 14, 8, 0.14)');
  aoTop.addColorStop(1, 'rgba(22, 14, 8, 0.42)');
  g.fillStyle = aoTop; g.fillRect(0, 4, W, 52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- 2b. 翻开封面时附着于首页正面的素雅棉纸衬页（Flyleaf，自然过渡到左页藏书票） ----
function makeFlyleafTexture(THREE) {
  const W = 512, H = 680;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const rnd = P2.rng(709);
  g.fillStyle = '#efe5d0';
  g.fillRect(0, 0, W, H);
  const bg = g.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.82);
  bg.addColorStop(0, 'rgba(255, 251, 240, 0.35)');
  bg.addColorStop(1, 'rgba(182, 154, 114, 0.22)');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(130,104,74,0.03)' : 'rgba(255,252,244,0.04)';
    g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 4, 1.3);
  }
  g.strokeStyle = 'rgba(150, 118, 72, 0.26)';
  g.lineWidth = 1.6;
  g.strokeRect(32, 36, W - 64, H - 72);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- 3. 暖棕皮质书脊贴图（5 道楞筋 + 烫金脊名） ----
function makeSpineTexture(THREE) {
  const W = 256, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, W, 0);
  lg.addColorStop(0, '#3a2013');
  lg.addColorStop(0.25, '#5f3924');
  lg.addColorStop(0.5, '#6b4129');
  lg.addColorStop(0.75, '#5a3521');
  lg.addColorStop(1, '#3a2013');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);

  // 5 道楞筋压光与烫金双线
  const ribs = [120, 310, 512, 714, 904];
  for (const ry of ribs) {
    const rg = g.createLinearGradient(0, ry - 18, 0, ry + 18);
    rg.addColorStop(0, 'rgba(20,9,4,0.45)');
    rg.addColorStop(0.45, 'rgba(155,105,68,0.38)');
    rg.addColorStop(0.55, 'rgba(120,76,46,0.22)');
    rg.addColorStop(1, 'rgba(20,9,4,0.52)');
    g.fillStyle = rg; g.fillRect(0, ry - 18, W, 36);
    g.strokeStyle = 'rgba(226,188,108,0.72)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(16, ry - 20); g.lineTo(W - 16, ry - 20); g.moveTo(16, ry + 20); g.lineTo(W - 16, ry + 20); g.stroke();
  }

  // 脊背竖排烫金书名
  g.fillStyle = '#efd28b';
  g.textAlign = 'center';
  g.font = 'bold 34px "Songti SC", "Noto Serif SC", serif';
  ['纸', '间', '微', '光'].forEach((ch, idx) => g.fillText(ch, W / 2, 376 + idx * 38));
  g.font = '18px Georgia, serif';
  g.fillStyle = 'rgba(239,210,139,0.78)';
  g.fillText('VOL. I', W / 2, 622);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---- 4. 书口柔滑千层纸纹贴图（带宽受限柔和书帖分层 + 高各向异性过滤，彻底杜绝摩尔纹频闪！） ----
function makePageEdgeTextures(THREE) {
  const W = 512, H = 256;
  const colC = document.createElement('canvas'); colC.width = W; colC.height = H;
  const g = colC.getContext('2d');
  const hgtC = document.createElement('canvas'); hgtC.width = W; hgtC.height = H;
  const hg = hgtC.getContext('2d');

  // 温润象牙棉纸基底
  g.fillStyle = '#ebe1cd'; g.fillRect(0, 0, W, H);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);

  const rnd = P2.rng(412);
  // 柔和低对比纸页层波（频率减半、过渡柔和，低角度微移绝不闪烁）
  for (let y = 0; y < H; y += 6) {
    const sigBand = Math.sin((y / H) * Math.PI * 12) * 5; // 6 组缝线书帖微妙明暗律动
    const jitter = (rnd() - 0.5) * 6;
    const v = 232 + sigBand + jitter;
    g.fillStyle = `rgb(${Math.round(v)}, ${Math.round(v - 9)}, ${Math.round(v - 24)})`;
    g.fillRect(0, y, W, 6);
    g.fillStyle = 'rgba(138, 118, 92, 0.16)';
    g.fillRect(0, y, W, 1.5);

    const hv = Math.round(128 + sigBand * 2.4 + jitter * 1.4);
    hg.fillStyle = `rgb(${hv},${hv},${hv})`;
    hg.fillRect(0, y, W, 6);
  }
  // 顶部与底部柔和接触压暗（让顶页和硬壳之间有真实体块阴影）
  const topGrad = g.createLinearGradient(0, 0, 0, H);
  topGrad.addColorStop(0, 'rgba(72, 54, 34, 0.30)');
  topGrad.addColorStop(0.16, 'rgba(72, 54, 34, 0.04)');
  topGrad.addColorStop(0.80, 'rgba(54, 38, 24, 0.02)');
  topGrad.addColorStop(1, 'rgba(42, 28, 16, 0.42)');
  g.fillStyle = topGrad; g.fillRect(0, 0, W, H);

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(P2.normalMap(hgtC, 0.85));
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---- 5. 织纹堵头布贴图（红金绿条纹棉线） ----
function makeHeadbandTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  const cols = ['#a83e32', '#e4c278', '#2d4e42', '#e4c278'];
  for (let x = 0; x < 128; x += 6) {
    g.fillStyle = cols[(x / 6) % cols.length | 0];
    g.fillRect(x, 0, 6, 32);
  }
  g.fillStyle = 'rgba(20,12,8,0.22)';
  for (let y = 0; y < 32; y += 4) g.fillRect(0, y, 128, 1.2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---- 5b. 做旧拉丝黄铜贴图 + 轻量书房环境反射（仅用于拉丝金属护角，绝不污染纸雕纯哑光材质） ----
function makeBrassTextures(THREE) {
  const S = 256;
  const colC = document.createElement('canvas'); colC.width = colC.height = S;
  const g = colC.getContext('2d');
  const hgtC = document.createElement('canvas'); hgtC.width = hgtC.height = S;
  const hg = hgtC.getContext('2d');

  // 温润古铜底色 + 边缘包浆渐暗
  const bg = g.createRadialGradient(S * 0.72, S * 0.72, 16, S * 0.6, S * 0.6, S * 0.92);
  bg.addColorStop(0, '#e0ba6c');
  bg.addColorStop(0.58, '#c69a4b');
  bg.addColorStop(1, '#8c6629');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);

  // 细腻斜向拉丝金属纹与微小古铜做旧斑
  const rnd = P2.rng(555);
  for (let i = 0; i < 420; i++) {
    const y = rnd() * S;
    const alpha = 0.04 + rnd() * 0.07;
    const light = rnd() > 0.45;
    g.strokeStyle = light ? `rgba(255,240,196,${alpha})` : `rgba(68,46,16,${alpha})`;
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (rnd() - 0.5) * 28); g.stroke();
    hg.strokeStyle = light ? '#949494' : '#6c6c6c';
    hg.lineWidth = 1.0;
    hg.beginPath(); hg.moveTo(0, y); hg.lineTo(S, y + (rnd() - 0.5) * 28); hg.stroke();
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(P2.normalMap(hgtC, 1.1));
  normalMap.anisotropy = 4;
  return { map, normalMap };
}

function makeWarmBrassEnvMap(THREE, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#2a2018');
  const panels = [
    { pos: [-8, 10, 6],   scale: [12, 8, 1], color: '#fff0d4' }, // 暖书房主台灯漫反光面
    { pos: [10, 7, 4],    scale: [10, 6, 1], color: '#d4e2ea' }, // 柔和冷窗补光面
    { pos: [0, 12, -8],   scale: [16, 8, 1], color: '#f3d8a8' }, // 顶柔光
    { pos: [0, -8, 0],    scale: [20, 1, 20], color: '#4c3422' }, // 暖木桌反弹
  ];
  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(...p.scale),
      new THREE.MeshBasicMaterial({ color: p.color })
    );
    m.position.set(...p.pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pmrem.dispose();
  return rt.texture;
}

// ---- 6. 温润棉纸手绘扉页与章节序言页（纯绘本排版，零网页按钮！打开封面与切章时展示序言后自动翻入立体页） ----
function paintPrefaceSpreadCanvas(canvas, chapterNum, side) {
  const W = canvas.width, H = canvas.height;
  const g = canvas.getContext('2d');
  const rnd = P2.rng(chapterNum * 100 + (side === 'left' ? 71 : 72));

  // 温润棉纸底色
  g.fillStyle = '#f3ead6';
  g.fillRect(0, 0, W, H);
  // 边缘微暖泛旧光晕
  const bg = g.createRadialGradient(W * 0.5, H * 0.46, W * 0.15, W * 0.5, H * 0.5, W * 0.86);
  bg.addColorStop(0, 'rgba(255, 251, 242, 0.44)');
  bg.addColorStop(0.72, 'rgba(235, 222, 196, 0.10)');
  bg.addColorStop(1, 'rgba(182, 152, 110, 0.28)');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // 柔和棉纸纤维肌理
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(130,104,74,0.032)' : 'rgba(255,252,244,0.04)';
    g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 5, 1.4);
  }

  // 靠近书脊一侧的暖棕自然沟槽柔影
  const spX0 = side === 'left' ? W - 125 : 0;
  const spX1 = side === 'left' ? W : 125;
  const sp = g.createLinearGradient(spX0, 0, spX1, 0);
  sp.addColorStop(0, side === 'left' ? 'rgba(66,46,28,0)' : 'rgba(54,36,20,0.34)');
  sp.addColorStop(1, side === 'left' ? 'rgba(54,36,20,0.34)' : 'rgba(66,46,28,0)');
  g.fillStyle = sp; g.fillRect(spX0, 0, 125, H);

  // 手绘细雅双框
  g.strokeStyle = 'rgba(150, 118, 72, 0.46)';
  g.lineWidth = 2.6;
  g.strokeRect(56, 62, W - 112, H - 124);
  g.strokeStyle = 'rgba(150, 118, 72, 0.22)';
  g.lineWidth = 1.4;
  g.strokeRect(70, 76, W - 140, H - 152);

  const cx = W * 0.5;
  g.textAlign = 'center';

  if (side === 'left') {
    if (chapterNum === 1) {
      // 第一章左页：典雅藏书票与书名扉页
      g.strokeStyle = 'rgba(176, 132, 62, 0.55)';
      g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(cx - 120, 198); g.lineTo(cx + 120, 198); g.moveTo(cx - 120, 242); g.lineTo(cx + 120, 242); g.stroke();
      g.fillStyle = '#a87d38';
      g.font = '24px Georgia, serif';
      g.fillText('E X   L I B R I S', cx, 228);

      // 手绘折纸星舟徽章
      g.save(); g.translate(cx, 446);
      g.strokeStyle = 'rgba(176, 132, 62, 0.58)'; g.lineWidth = 2.2;
      g.beginPath(); g.arc(0, 0, 108, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(191, 84, 56, 0.14)';
      g.beginPath(); g.arc(0, 0, 96, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#9c4b32'; g.lineWidth = 3.2; g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-62, 22); g.lineTo(62, 22); g.lineTo(38, 52); g.lineTo(-38, 52); g.closePath(); g.stroke();
      g.beginPath();
      g.moveTo(-36, 22); g.lineTo(0, -56); g.lineTo(36, 22); g.stroke();
      g.fillStyle = '#b88a3b'; g.font = '26px serif'; g.fillText('✦', 0, -68);
      g.restore();

      g.fillStyle = '#2f231a';
      g.font = 'bold 76px "Songti SC", "Noto Serif SC", Georgia, serif';
      g.fillText('纸 间 微 光', cx, 676);

      g.fillStyle = '#8b7762';
      g.font = '21px Georgia, serif';
      g.fillText('GLIMMERS BETWEEN THE PAGES', cx, 728);

      g.fillStyle = '#5c4b3d';
      g.font = '32px "Songti SC", "Noto Serif SC", serif';
      g.fillText('折起一页纸，', cx, 884);
      g.fillText('便点亮林间一处微光。', cx, 944);

      g.fillStyle = '#95826d';
      g.font = '24px "Songti SC", serif';
      g.fillText('第一卷 · 林间雨季', cx, 1190);
    } else {
      // 第二章左页：秋日间奏诗笺（蒲公英细线插画）
      g.fillStyle = '#a87d38';
      g.font = '24px Georgia, serif';
      g.fillText('I N T E R L U D E', cx, 232);
      g.strokeStyle = 'rgba(176, 132, 62, 0.45)';
      g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(cx - 110, 260); g.lineTo(cx + 110, 260); g.stroke();

      // 手绘蒲公英絮羽线稿
      g.save(); g.translate(cx, 510);
      g.strokeStyle = 'rgba(164, 122, 58, 0.55)'; g.lineWidth = 2.0;
      g.beginPath(); g.arc(0, 0, 96, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(218, 174, 88, 0.14)';
      g.beginPath(); g.arc(0, 0, 84, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8b6343'; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(0, 74); g.quadraticCurveTo(-8, 22, 0, -14); g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath(); g.moveTo(0, -14); g.lineTo(Math.cos(a) * 44, -14 + Math.sin(a) * 44); g.stroke();
        g.fillStyle = '#b88a3b';
        g.beginPath(); g.arc(Math.cos(a) * 48, -14 + Math.sin(a) * 48, 3.2, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      g.fillStyle = '#5c4b3d';
      g.font = '32px "Songti SC", "Noto Serif SC", serif';
      g.fillText('每一阵拂过纸页的风，', cx, 780);
      g.fillText('都会把微光带往下一片山坡。', cx, 844);

      g.fillStyle = '#95826d';
      g.font = '24px "Songti SC", serif';
      g.fillText('第一卷 · 林间秋日', cx, 1190);
    }
    return;
  }

  // 右页：纯绘本章节序言页（优雅排版 + 手绘小插画 + 静谧落款，无任何突兀按钮！）
  const isCh1 = chapterNum === 1;
  g.fillStyle = '#a94228';
  g.font = 'bold 28px "Songti SC", "Noto Serif SC", serif';
  g.fillText(isCh1 ? '第 一 章' : '第 二 章', cx, 242);

  g.strokeStyle = 'rgba(176, 132, 62, 0.55)';
  g.lineWidth = 1.8;
  g.beginPath(); g.moveTo(cx - 110, 276); g.lineTo(cx - 22, 276); g.moveTo(cx + 22, 276); g.lineTo(cx + 110, 276); g.stroke();
  g.fillStyle = '#b88a3b'; g.font = '20px serif'; g.fillText('✦', cx, 283);

  g.fillStyle = '#2b1f16';
  g.font = 'bold 62px "Songti SC", "Noto Serif SC", serif';
  g.fillText(isCh1 ? '雨声里的断桥' : '停转的蒲公英磨坊', cx, 380);

  // 章节手绘简笔水彩小插画
  g.save(); g.translate(cx, 575);
  if (isCh1) {
    // 柔和青蓝水彩晕底 + 手绘小纸伞与细雨
    const wg = g.createRadialGradient(0, 0, 12, 0, 0, 118);
    wg.addColorStop(0, 'rgba(92, 138, 156, 0.24)');
    wg.addColorStop(1, 'rgba(92, 138, 156, 0)');
    g.fillStyle = wg; g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.fill();

    g.strokeStyle = '#9c432b'; g.lineWidth = 3.2; g.lineJoin = 'round';
    g.fillStyle = 'rgba(205, 96, 62, 0.20)';
    g.beginPath(); g.moveTo(-76, 10); g.quadraticCurveTo(0, -68, 76, 10); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, -32); g.lineTo(0, 62); g.quadraticCurveTo(0, 78, -16, 76); g.stroke();
    g.strokeStyle = 'rgba(75, 126, 145, 0.65)'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (const [rx, ry] of [[-86, -42], [-54, -64], [58, -58], [88, -30], [-68, 42], [72, 36]]) {
      g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 8, ry + 20); g.stroke();
    }
  } else {
    // 暖金麦浪水彩晕底 + 手绘四叶小风车与蒲公英
    const wg = g.createRadialGradient(0, 0, 12, 0, 0, 118);
    wg.addColorStop(0, 'rgba(218, 166, 78, 0.28)');
    wg.addColorStop(1, 'rgba(218, 166, 78, 0)');
    g.fillStyle = wg; g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.fill();

    g.strokeStyle = '#7c5334'; g.lineWidth = 3.0; g.lineJoin = 'round';
    g.fillStyle = 'rgba(212, 164, 82, 0.20)';
    g.beginPath(); g.moveTo(-34, 72); g.lineTo(-22, -8); g.lineTo(22, -8); g.lineTo(34, 72); g.closePath(); g.fill(); g.stroke();
    // 四叶风轮
    g.save(); g.translate(0, -14); g.rotate(0.35);
    for (let k = 0; k < 4; k++) {
      g.rotate(Math.PI / 2);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -68); g.stroke();
      g.fillStyle = 'rgba(191, 84, 56, 0.20)';
      g.fillRect(0, -64, 24, 44);
      g.strokeRect(0, -64, 24, 44);
    }
    g.restore();
  }
  g.restore();

  // 3 行温柔故事序言
  const lines = isCh1
    ? [
        '细雨落进林间溪谷，漫过了旧木桥。',
        '老柳树下，一只系着红围巾的小狐狸，',
        '正抖着湿漉漉的耳朵，望向对岸微光。',
      ]
    : [
        '秋风停在金黄麦坡上，大风车静静垂着翼。',
        '石砌烤炉渐渐凉透，田鼠面包师守着空篮，',
        '等待一阵重新拂过山坡的暖风。',
      ];
  g.fillStyle = '#4a3b2e';
  g.font = '32px "Songti SC", "Noto Serif SC", serif';
  lines.forEach((line, i) => g.fillText(line, cx, 804 + i * 68));

  // 底部极淡的纸页落款
  g.strokeStyle = 'rgba(150, 118, 72, 0.30)';
  g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(cx - 120, 1110); g.lineTo(cx + 120, 1110); g.stroke();
  g.fillStyle = '#9a8670';
  g.font = '24px "Songti SC", "Noto Serif SC", serif';
  g.fillText(isCh1 ? '翻开下一页，为它折起一纸暖意……' : '翻开下一页，替山坡唤起微风……', cx, 1175);
}

// ---- 7. 温润棉纸水彩跨页贴图（第一章：水彩雨溪 + 温润棉纸画框 + 页码） ----
function buildChapter1SpreadTextures(THREE, { C, brookX, pathX, STAGE_AT, paperSheet }) {
  const W = 2048, H = 1400;
  const fullC = document.createElement('canvas'); fullC.width = W; fullC.height = H;
  const g = fullC.getContext('2d');
  const rnd = P2.rng(407);
  const { halfW, z0, depth } = BOOK_DIM;
  const X = (wx) => ((wx + halfW) / (halfW * 2)) * W;
  const Z = (wz) => ((wz - z0) / depth) * H;
  const ppu = W / (halfW * 2);

  // 底层：温润棉纸水彩画纸（米暖边角）
  g.fillStyle = '#eee5d2';
  g.fillRect(0, 0, W, H);

  // 内页柔和手撕水彩画框裁剪（留出 1.25 单位温润棉纸白边！）
  const pad = 1.15 * ppu;
  g.save();
  g.beginPath();
  g.rect(pad, pad, W - pad * 2, H - pad * 2);
  g.clip();

  // 水彩纸底色 + 温和湿边晕染
  g.fillStyle = '#bcc5ba';
  g.fillRect(pad, pad, W - pad * 2, H - pad * 2);
  const washCols = [C.washCool, '#cfd4c8', '#a5b7b0', '#dcd8c8', '#9eb2aa'];
  for (const [n, r0, r1, a] of [[36, 130, 340, 0.28], [95, 42, 125, 0.18], [260, 14, 38, 0.11]]) {
    for (let i = 0; i < n; i++) {
      const wx = rnd() * W, wy = rnd() * H, r = r0 + rnd() * (r1 - r0), col = washCols[Math.floor(rnd() * washCols.length)];
      const gr = g.createRadialGradient(wx, wy, 0, wx, wy, r);
      gr.addColorStop(0, P2.rgba(col, a * 0.6));
      gr.addColorStop(0.8, P2.rgba(col, a));
      gr.addColorStop(1, P2.rgba(col, 0));
      g.fillStyle = gr; g.fillRect(wx - r, wy - r, r * 2, r * 2);
    }
  }

  const torn = (pts, fill, fringe = 'rgba(248,242,228,0.65)') => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0p] = pts[i], [x1, z1p] = pts[(i + 1) % pts.length];
      const L = Math.hypot(x1 - x0, z1p - z0p), steps = Math.max(1, Math.ceil(L / 0.28));
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const j = (rnd() - 0.5) * 0.13 + Math.sin((x0 + z0p + t * L) * 1.6) * 0.05;
        out.push([x0 + (x1 - x0) * t + j, z0p + (z1p - z0p) * t + j]);
      }
    }
    g.beginPath();
    out.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.closePath();
    g.fillStyle = fill; g.fill();
    g.strokeStyle = fringe; g.lineWidth = 0.14 * ppu; g.stroke();
  };
  const band = (fx, halfFn) => {
    const L = [], R = [];
    for (let z = z0 - 1; z <= z0 + depth + 1; z += 0.45) {
      const w = halfFn(z), dx = fx(z + 0.2) - fx(z - 0.2), n = Math.hypot(dx, 0.4);
      L.push([fx(z) - w * 0.4 / n, z + w * dx / n]);
      R.push([fx(z) + w * 0.4 / n, z - w * dx / n]);
    }
    return [...L, ...R.reverse()];
  };
  const ribbon = (fx, w, col, wob = 0) => {
    g.strokeStyle = col; g.lineWidth = w * ppu; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (let z = z0; z <= z0 + depth; z += 0.5) {
      const px = X(fx(z) + wob * (Math.sin(z * 1.1 + w) * 0.6 + Math.sin(z * 2.7) * 0.4));
      (z === z0 ? g.moveTo : g.lineTo).call(g, px, Z(z));
    }
    g.stroke();
  };

  // 雨溪
  torn(band(brookX, (z) => 4.1 + Math.sin(z * 0.35) * 0.26), C.brookRim);
  torn(band(brookX, (z) => 3.45 + Math.sin(z * 0.28 + 1.1) * 0.24), C.brook, 'rgba(225,238,240,0.45)');
  ribbon(brookX, 2.8, P2.rgba(C.brookDeep, 0.56), 0.42);
  for (let k = 0; k < 220; k++) {
    const wz = z0 + rnd() * depth, wx = brookX(wz) + (rnd() - 0.5) * 5.0;
    const len = (0.7 + rnd() * 1.1) * ppu, pale = k % 3 !== 0;
    g.strokeStyle = pale ? P2.rgba(C.ripple, 0.82) : P2.rgba(C.brookDeep, 0.65);
    g.lineWidth = (pale ? 0.11 : 0.08) * ppu;
    g.beginPath();
    g.moveTo(X(wx) - len / 2, Z(wz));
    g.quadraticCurveTo(X(wx), Z(wz) - 0.12 * ppu, X(wx) + len / 2, Z(wz));
    g.stroke();
  }

  // 青石泥径
  torn(band(pathX, (z) => 1.55 + Math.sin(z * 0.45) * 0.15), C.path);
  ribbon(pathX, 0.85, P2.rgba('#eeeae0', 0.5), 0.22);
  for (let k = 0; k < 300; k++) {
    const wz = z0 + rnd() * depth, wx = pathX(wz) + (rnd() - 0.5) * 2.4;
    const r = (0.06 + rnd() * 0.11) * ppu;
    g.fillStyle = rnd() < 0.55 ? P2.rgba('#9aa59d', 0.52) : P2.rgba('#f2efe4', 0.65);
    g.beginPath(); g.ellipse(X(wx), Z(wz), r * 1.4, r * 0.9, rnd() * 3, 0, Math.PI * 2); g.fill();
  }

  // 柳树与折纸空地石坪
  const stagePts = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2, w = 1 + 0.08 * Math.sin(a * 3 + 0.5);
    return [STAGE_AT[0] - 1.8 + Math.cos(a) * 6.8 * w, STAGE_AT[1] + Math.sin(a) * 4.4 * w];
  });
  torn(stagePts, P2.rgba('#dddcd0', 0.72), 'rgba(245,242,232,0.45)');

  // 雨洼
  for (const [px, pz, rx, rz] of [[-12, 2.5, 2.4, 1.3], [2.5, 4.2, 2.1, 1.1], [-14, -14, 2.6, 1.4]]) {
    const pts = Array.from({ length: 24 }, (_, i) => [px + Math.cos(i / 24 * Math.PI * 2) * rx, pz + Math.sin(i / 24 * Math.PI * 2) * rz]);
    torn(pts, P2.rgba(C.brook, 0.55), P2.rgba(C.brookRim, 0.5));
  }

  // 稀疏草叶与绣球小花点缀
  for (let k = 0; k < 1400; k++) {
    const gx = pad + rnd() * (W - pad * 2), gy = pad + rnd() * (H - pad * 2);
    if (rnd() < 0.78) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#5c786a' : '#7a9483', 0.65);
      g.lineWidth = 2.0;
      g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + (rnd() - 0.5) * 4, gy - 7 - rnd() * 7); g.stroke();
    } else {
      g.fillStyle = rnd() < 0.55 ? C.hydrangeaB : C.hydrangeaA;
      for (let q = 0; q < 5; q++) {
        const t = (q / 5) * Math.PI * 2;
        g.beginPath(); g.arc(gx + Math.cos(t) * 3.0, gy + Math.sin(t) * 3.0, 2.1, 0, Math.PI * 2); g.fill();
      }
    }
  }
  g.restore();

  // 温润棉纸边缘柔化水彩过渡 + 细墨画框 + 底部优雅页码
  g.strokeStyle = 'rgba(116, 94, 68, 0.36)';
  g.lineWidth = 2.5;
  g.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

  g.fillStyle = 'rgba(92, 74, 54, 0.72)';
  g.font = 'italic 22px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('1', pad + 44, H - 14);
  g.fillText('2', W - pad - 44, H - 14);

  // 中缝柔和暖棕沟槽阴影（增强立体书谷底景深）
  const sp = g.createLinearGradient(W * 0.5 - 120, 0, W * 0.5 + 120, 0);
  sp.addColorStop(0, 'rgba(66,46,28,0)');
  sp.addColorStop(0.42, 'rgba(58,40,24,0.16)');
  sp.addColorStop(0.5, 'rgba(42,28,16,0.38)');
  sp.addColorStop(0.58, 'rgba(58,40,24,0.16)');
  sp.addColorStop(1, 'rgba(66,46,28,0)');
  g.fillStyle = sp; g.fillRect(W * 0.5 - 120, 0, 240, H);

  // 乘以真实棉纸纤维质感
  if (paperSheet) {
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.72;
    g.fillStyle = g.createPattern(paperSheet, 'repeat');
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  // 拆分为左右两半高清贴图（方便与翻页活页背面无缝衔接！）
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

// ---- 8. 构建弯曲 3D 单页几何体 + 贴合拱弧的书口页垛侧壁 ----
function buildCurvedHalfPageGeo(THREE, side, segX = 36, segZ = 8) {
  const geo = new THREE.BufferGeometry();
  const cols = segX + 1, rows = segZ + 1;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const col = new Float32Array(cols * rows * 3);
  const idx = [];

  for (let iz = 0; iz < rows; iz++) {
    const vz = iz / segZ; // 0 = z0(顶), 1 = z1(底)
    for (let ix = 0; ix < cols; ix++) {
      const ux = ix / segX; // 0 = 左边, 1 = 右边
      const vi = iz * cols + ix;
      uv[vi * 2] = ux;
      uv[vi * 2 + 1] = 1 - vz;
      col[vi * 3] = col[vi * 3 + 1] = col[vi * 3 + 2] = 1;
    }
  }
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.userData = { side, segX, segZ };
  return geo;
}

function updateCurvedHalfPageGeo(geo, { leftRatio, archMode, yOffset = 0, openBlend = 1 }) {
  const { side, segX, segZ } = geo.userData;
  const { halfW, z0, depth } = BOOK_DIM;
  const pos = geo.attributes.position;
  const col = geo.attributes.color;
  const cols = segX + 1, rows = segZ + 1;

  for (let iz = 0; iz < rows; iz++) {
    const z = z0 + (iz / segZ) * depth;
    for (let ix = 0; ix < cols; ix++) {
      const ux = ix / segX;
      // side < 0: ux=0 -> -halfW, ux=1 -> 0; side > 0: ux=0 -> 0, ux=1 -> +halfW
      const x = side < 0 ? (-halfW + ux * halfW) : (ux * halfW);
      const y = evalPageProfile(x, { leftRatio, archMode, openBlend }) + yOffset;
      const vi = iz * cols + ix;
      pos.setXYZ(vi, x, y, z);

      // 书脊中缝柔和暖色 AO（随翻开程度平滑渐深，合书态平直无生硬暗带）
      const uFromSpine = Math.abs(x) / halfW;
      const openAo = 0.80 + 0.20 * sm(0.0, 0.16, uFromSpine);
      const ao = 1.0 + (openAo - 1.0) * openBlend;
      col.setXYZ(vi, ao, ao * 0.985 + (1 - openBlend) * 0.015, ao * 0.96 + (1 - openBlend) * 0.04);
    }
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geo.computeVertexNormals();
}

// 与拱弧顶面严丝合缝的页垛三面侧壁（书顶 -Z、书底 +Z、书口外缘 ±X）
function buildPageStackGeo(THREE, side, segX = 28) {
  const geo = new THREE.BufferGeometry();
  const cols = segX + 1;
  // 3 个带状面：front(+Z) cols*2, back(-Z) cols*2, outer(±X) 4 顶点
  const totalVerts = cols * 4 + 4;
  const pos = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const idx = [];

  // front (+Z)
  for (let i = 0; i < segX; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  // back (-Z)
  const bOff = cols * 2;
  for (let i = 0; i < segX; i++) {
    const a = bOff + i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  // outer fore-edge
  const oOff = cols * 4;
  if (side > 0) idx.push(oOff, oOff + 1, oOff + 2, oOff + 1, oOff + 3, oOff + 2);
  else idx.push(oOff, oOff + 2, oOff + 1, oOff + 1, oOff + 2, oOff + 3);

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.userData = { side, segX };
  return geo;
}

function updatePageStackGeo(geo, { leftRatio, archMode, openBlend = 1, heightScale = 1 }) {
  const { side, segX } = geo.userData;
  const { halfW, z0, z1, boardThick } = BOOK_DIM;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const cols = segX + 1;
  // 严密落在硬壳顶面之上（boardThick + 0.055），不再插进硬壳产生闪烁！
  const yBot = boardThick + 0.055;
  // 合书态垂直平齐、展开态平滑舒展为外斜阶梯书口扇面（彻底告别硬切换！）
  const fanOut = 0.58 * openBlend;
  const zFan   = 0.14 * openBlend;

  const bOff = cols * 2;
  for (let i = 0; i < cols; i++) {
    const t = i / segX;
    const xTop = side < 0 ? (-halfW + t * halfW) : (t * halfW);
    const u = Math.abs(xTop) / halfW;
    const xBot = xTop + side * fanOut * u * u;
    const rawTop = evalPageProfile(xTop, { leftRatio, archMode, openBlend }) - 0.015;
    const yTop = yBot + Math.max(0.01, rawTop - yBot) * heightScale;
    const vScale = Math.max(0.28, (yTop - yBot) / 2.2);

    pos.setXYZ(i * 2,     xTop, yTop, z1);
    pos.setXYZ(i * 2 + 1, xBot, yBot, z1 + zFan * u);
    uv.setXY(i * 2,     t * 2, 0);
    uv.setXY(i * 2 + 1, t * 2, vScale);

    pos.setXYZ(bOff + i * 2,     xTop, yTop, z0);
    pos.setXYZ(bOff + i * 2 + 1, xBot, yBot, z0 - zFan * u);
    uv.setXY(bOff + i * 2,     t * 2, 0);
    uv.setXY(bOff + i * 2 + 1, t * 2, vScale);
  }

  // 外斜书口斜面（从顶页外缘平滑斜向底层外扩边缘）
  const oOff = cols * 4;
  const oxTop = side * (halfW - 0.02);
  const oxBot = side * (halfW + fanOut - 0.02);
  const rawOuter = evalPageProfile(oxTop, { leftRatio, archMode, openBlend }) - 0.015;
  const yOuter = yBot + Math.max(0.01, rawOuter - yBot) * heightScale;
  const vOut = Math.max(0.28, (yOuter - yBot) / 2.2);
  pos.setXYZ(oOff,     oxTop, yOuter, z1);
  pos.setXYZ(oOff + 1, oxBot, yBot,   z1 + zFan);
  pos.setXYZ(oOff + 2, oxTop, yOuter, z0);
  pos.setXYZ(oOff + 3, oxBot, yBot,   z0 - zFan);
  uv.setXY(oOff,     0, 0);
  uv.setXY(oOff + 1, 0, vOut);
  uv.setXY(oOff + 2, 2.6, 0);
  uv.setXY(oOff + 3, 2.6, vOut);

  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
}

// 顶页之下的 3 层轻微错落微翘独立纸边（打破整块纯白砖感，呈现手工画册真实层叠）
function buildLooseSheetRibbonGeo(THREE, side, segX = 36) {
  const geo = new THREE.BufferGeometry();
  const cols = segX + 1;
  // 2 根窄飘边：书底 (+Z) 和书口 (±X) 微露边缘，仅占顶页下方 1.1 单位窄带
  const pos = new Float32Array((cols * 2 + 4) * 3);
  const idx = [];
  for (let i = 0; i < segX; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  const o = cols * 2;
  if (side > 0) idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  else idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.userData = { side, segX };
  return geo;
}

function updateLooseSheetRibbonGeo(geo, { leftRatio, archMode, layerIdx, openBlend = 1, reveal = 1, heightScale = 1 }) {
  const { side, segX } = geo.userData;
  const { halfW, z0, z1, boardThick } = BOOK_DIM;
  const pos = geo.attributes.position;
  const cols = segX + 1;
  const yBot = boardThick + 0.055;
  const edgeY = evalPageProfile(side * halfW, { leftRatio, archMode, openBlend });
  const availH = Math.max(0.08, edgeY - (boardThick + 0.09));
  const frac = [0.22, 0.48, 0.74][layerIdx] ?? 0.5;
  const dropY = availH * frac;
  const outX  = (0.58 * frac + 0.07) * openBlend * reveal;
  const outZ  = (0.14 * frac + 0.05) * openBlend * reveal;

  for (let i = 0; i < cols; i++) {
    const t = i / segX;
    const x0 = side < 0 ? (-halfW + t * halfW) : (t * halfW);
    const u = Math.abs(x0) / halfW;
    const xOut = x0 + side * outX * u;
    const curl = Math.sin(u * Math.PI) * 0.024 * (layerIdx % 2 ? 1 : -0.6) * openBlend * heightScale;
    const rawY = Math.max(boardThick + 0.075, evalPageProfile(x0, { leftRatio, archMode, openBlend }) - dropY * Math.pow(u, 0.45) + curl);
    const y = yBot + Math.max(0.008, rawY - yBot) * heightScale;
    pos.setXYZ(i * 2,     xOut, y, z1 - 0.85);
    pos.setXYZ(i * 2 + 1, xOut, y + 0.018 * u * reveal * heightScale, z1 + outZ * u);
  }
  const o = cols * 2;
  const xEdge = side * (halfW + outX);
  const rawEdge = Math.max(boardThick + 0.075, edgeY - dropY);
  const yEdge = yBot + Math.max(0.008, rawEdge - yBot) * heightScale;
  pos.setXYZ(o,     xEdge - side * 0.75, yEdge, z0 - outZ);
  pos.setXYZ(o + 1, xEdge,               yEdge + 0.018 * reveal * heightScale, z0 - outZ);
  pos.setXYZ(o + 2, xEdge - side * 0.75, yEdge, z1 + outZ);
  pos.setXYZ(o + 3, xEdge,               yEdge + 0.018 * reveal * heightScale, z1 + outZ);

  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

// ---- 9. 柔性曲面翻页网格（250gsm 艺术纸真实弯曲弧度 + 与摊开书页完全一致的中缝顶点色 AO） ----
function buildDeformableLeafGeo(THREE, segX = 36, segZ = 10) {
  const geo = new THREE.BufferGeometry();
  const cols = segX + 1, rows = segZ + 1;
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  const col = new Float32Array(cols * rows * 3);
  const idx = [];
  for (let iz = 0; iz < rows; iz++) {
    const vz = iz / segZ;
    for (let ix = 0; ix < cols; ix++) {
      const ux = ix / segX;
      const vi = iz * cols + ix;
      uv[vi * 2] = ux;
      uv[vi * 2 + 1] = 1 - vz;
      col[vi * 3] = col[vi * 3 + 1] = col[vi * 3 + 2] = 1;
    }
  }
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.userData = { segX, segZ };
  return geo;
}

function updateDeformableLeaf(frontGeo, backGeo, turnT, { leftRatio, archMode }) {
  const { segX, segZ } = frontGeo.userData;
  const { halfW, z0, depth } = BOOK_DIM;
  const fPos = frontGeo.attributes.position;
  const bPos = backGeo.attributes.position;
  const fCol = frontGeo.attributes.color;
  const bCol = backGeo.attributes.color;
  const cols = segX + 1, rows = segZ + 1;

  // 平滑翻页相位：内侧书脊先行，外缘书口拖后形成优雅 C/S 形弯曲纸弧；右下角略微领跑像手指翻页！
  const liftBell = Math.sin(Math.PI * turnT);
  const spineY = evalPageProfile(0, { leftRatio, archMode }) + 0.05;

  for (let iz = 0; iz < rows; iz++) {
    const vz = iz / segZ; // 0 = 顶边, 1 = 底边（右下角先翘起）
    const z = z0 + vz * depth;
    const cornerLead = (vz - 0.35) * 0.14 * liftBell;

    for (let ix = 0; ix < cols; ix++) {
      const u = ix / segX; // 0 = 书脊, 1 = 书口外缘
      const localT = Math.min(1, Math.max(0, turnT * 1.18 - u * 0.18 + cornerLead * u));
      const theta = sm(0, 1, localT) * Math.PI;
      const r = u * halfW;
      const rightH = evalPageProfile(r, { leftRatio, archMode });
      const leftH  = evalPageProfile(-r, { leftRatio, archMode });
      const sideBlend = sm(0.25, 0.75, turnT);
      const baseLift = ((rightH + (leftH - rightH) * sideBlend) - spineY) * (1 - liftBell * 0.85);
      const curlBump = Math.sin(Math.PI * u) * 3.4 * liftBell;

      const x = Math.cos(theta) * r;
      const y = spineY + Math.sin(theta) * r * 0.94 + baseLift + curlBump;
      const vi = iz * cols + ix;

      const thickOff = 0.025 * (0.2 + 0.8 * liftBell);
      const nx = -Math.sin(theta), ny = Math.cos(theta);
      fPos.setXYZ(vi, x + nx * thickOff, y + ny * thickOff, z);
      const bVi = iz * cols + (segX - ix);
      bPos.setXYZ(bVi, x - nx * thickOff, y - ny * thickOff, z);

      // 与摊开静页完全一致的中缝 AO，落平瞬间零明暗跳变！
      const ao = 0.80 + 0.20 * sm(0.0, 0.16, u);
      const aoK = 1 - liftBell * 0.65;
      const cR = 1 + (ao - 1) * aoK;
      const cG = 1 + (ao * 0.985 - 1) * aoK;
      const cB = 1 + (ao * 0.96 - 1) * aoK;
      fCol.setXYZ(vi, cR, cG, cB);
      bCol.setXYZ(bVi, cR, cG, cB);
    }
  }
  fPos.needsUpdate = bPos.needsUpdate = true;
  fCol.needsUpdate = bCol.needsUpdate = true;
  frontGeo.computeVertexNormals();
  backGeo.computeVertexNormals();
}

// 开合封面专用的柔性扉页展开几何（锚点同步封面内侧间隙，绝不穿入封面环衬/硬壳板，落定瞬间像素级交接给 spreadLeftMesh！）
function updateOpeningLeaf(frontGeo, backGeo, openK, { leftRatio, archMode, openBlend }) {
  const { segX, segZ } = frontGeo.userData;
  const { halfW, z0, depth, spineGap } = BOOK_DIM;
  const fPos = frontGeo.attributes.position;
  const bPos = backGeo.attributes.position;
  const fCol = frontGeo.attributes.color;
  const bCol = backGeo.attributes.color;
  const cols = segX + 1, rows = segZ + 1;

  const liftBell = Math.sin(Math.PI * openK);
  const spineY = evalPageProfile(0, { leftRatio, archMode, openBlend }) + 0.004;
  // 扉页书脊锚点在开合中段略偏向封面内侧 (+X)，与 frontCoverPivot 保持净空，落定时精确收敛至 x = 0！
  const leafPivotX = spineGap * 0.5 * (1 - sm(0.08, 0.94, openK)) + 0.22 * liftBell * (1 - sm(0.55, 0.98, openK));

  for (let iz = 0; iz < rows; iz++) {
    const vz = iz / segZ;
    const z = z0 + vz * depth;
    const cornerLead = (vz - 0.5) * 0.04 * liftBell;

    for (let ix = 0; ix < cols; ix++) {
      const u = ix / segX; // 0 = 书脊, 1 = 书口外缘
      const lag = (0.045 + 0.16 * u) * liftBell;
      const localT = Math.min(1, Math.max(0, openK - lag + cornerLead * u));
      const theta = localT * Math.PI;
      const r = u * halfW;

      const rightH = evalPageProfile(r,  { leftRatio, archMode, openBlend });
      const leftH  = evalPageProfile(-r, { leftRatio, archMode, openBlend: 1 });
      const sideBlend = sm(0.35, 0.92, openK);
      const targetFlatY = rightH + (leftH - rightH) * sideBlend;
      const baseLift = (targetFlatY - spineY) * (1 - liftBell * 0.88);
      const curlBump = Math.sin(Math.PI * u) * 1.45 * liftBell;

      const x = leafPivotX * (1 - u * 0.5) + Math.cos(theta) * r;
      const y = spineY + Math.sin(theta) * r * 0.95 + baseLift + curlBump;
      const vi = iz * cols + ix;

      const thickOff = 0.014 * (0.12 + 0.88 * liftBell);
      const nx = -Math.sin(theta), ny = Math.cos(theta);
      fPos.setXYZ(vi, x + nx * thickOff, y + ny * thickOff, z);
      const bVi = iz * cols + (segX - ix);
      bPos.setXYZ(bVi, x - nx * thickOff, y - ny * thickOff, z);

      // 与 spreadLeftMesh 落地时完全一致的中缝暖色 AO
      const ao = 0.80 + 0.20 * sm(0.0, 0.16, u);
      const aoK = sm(0.55, 1.0, openK);
      const cR = 1 + (ao - 1) * aoK;
      const cG = 1 + (ao * 0.985 - 1) * aoK;
      const cB = 1 + (ao * 0.96 - 1) * aoK;
      fCol.setXYZ(vi, cR, cG, cB);
      bCol.setXYZ(bVi, cR, cG, cB);
    }
  }
  fPos.needsUpdate = bPos.needsUpdate = true;
  fCol.needsUpdate = bCol.needsUpdate = true;
  frontGeo.computeVertexNormals();
  backGeo.computeVertexNormals();
}

// ---- 10. 精装硬壳几何体（带真实倒角圆角） + 铜质护角（支持 procedural / blender 双模式） ----
function buildBeveledBoardGeo(THREE, width, depth, thick) {
  const r = 0.55;
  const s = new THREE.Shape();
  const x0 = 0, x1 = width, y0 = -depth / 2, y1 = depth / 2;
  s.moveTo(x0, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0, y1);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thick - 0.12,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // Extrude 沿 +Z，旋转到 XZ 平面且厚度沿 +Y：[0..thick]
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.06, 0);
  return geo;
}

function buildProceduralBrassCorner(THREE, brassMat) {
  const g = new THREE.Group();
  const arm = 3.15;
  const s = new THREE.Shape();
  s.moveTo(0.05, 0.05);
  s.lineTo(-arm, 0.05);
  s.lineTo(-arm, -0.32);
  s.lineTo(-arm * 0.62, -arm * 0.36);
  s.lineTo(-arm * 0.36, -arm * 0.62);
  s.lineTo(-0.32, -arm);
  s.lineTo(0.05, -arm);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: BOOK_DIM.boardThick + 0.04,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.02, 0);
  const plate = new THREE.Mesh(geo, brassMat);
  plate.castShadow = true;
  plate.receiveShadow = true;
  g.add(plate);

  // 3 颗微凸黄铜铆钉
  const rivGeo = new THREE.SphereGeometry(0.13, 10, 6);
  rivGeo.scale(1, 0.45, 1);
  for (const [rx, rz] of [[-0.72, 0.72], [-2.12, 0.38], [-0.38, 2.12]]) {
    const rv = new THREE.Mesh(rivGeo, brassMat);
    rv.position.set(rx, BOOK_DIM.boardThick + 0.06, rz);
    g.add(rv);
  }
  return g;
}

// ---- 11. 书桌底部 Contact AO 接触软阴影 ----
function makeContactShadowMesh(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  const grad = g.createRadialGradient(256, 256, 110, 256, 256, 250);
  grad.addColorStop(0, 'rgba(18, 10, 5, 0.62)');
  grad.addColorStop(0.68, 'rgba(20, 11, 6, 0.38)');
  grad.addColorStop(1, 'rgba(20, 11, 6, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.72 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  return m;
}

// ---- 12. 对外主构造器：createHardcoverBookRig ----
export function createHardcoverBookRig({ H, C, brookX, pathX, STAGE_AT, ch2Tex = null, archMode = 'full', shellMode = 'blender', brassMode = 'brushed' }) {
  const { THREE } = H;
  const { halfW, depth, zMid, z0, z1, overhang, boardThick, totalThick, spineGap } = BOOK_DIM;
  const boardW = halfW + overhang;
  const boardD = depth + overhang * 2;

  const root = new THREE.Group();
  H.scene.add(root);

  let leftRatio = 0.14;
  let curArchMode = archMode;

  // 材质库（全部走 papercraft paperMaterial 保持哑光纸感统一！）
  const frontTex = makeHalfLeatherCoverTextures(THREE, true);
  const backTex  = makeHalfLeatherCoverTextures(THREE, false);
  const frontInTex = makeInsideBoardTexture(THREE, true);
  const backInTex  = makeInsideBoardTexture(THREE, false);
  const flyleafTex = makeFlyleafTexture(THREE);
  const spineTex   = makeSpineTexture(THREE);
  const edgeTex    = makePageEdgeTextures(THREE);
  const headbandTex = makeHeadbandTexture(THREE);

  const leatherEdgeMat = paperMaterial({ color: '#4d2e1d', paper: H.paper });
  const clothEdgeMat   = paperMaterial({ color: '#2b4a40', paper: H.paper });
  const brassTex       = makeBrassTextures(THREE);
  // 支持实验 A/B 对比：'brushed' 低光泽拉丝古铜 PBR（带专属暖书房 PMREM 环境反射） vs 'matte' 纯哑光绘本手绘古铜
  const brassMat       = brassMode === 'matte'
    ? paperMaterial({ map: brassTex.map, normalMap: brassTex.normalMap, normalScale: 0.55 })
    : new THREE.MeshStandardMaterial({
        map: brassTex.map,
        normalMap: brassTex.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        metalness: 0.66,
        roughness: 0.38,
        envMap: makeWarmBrassEnvMap(THREE, H.renderer),
        envMapIntensity: 0.72,
      });
  const frontOuterMat  = paperMaterial({ map: frontTex.map, normalMap: frontTex.normalMap, normalScale: 0.72 });
  const backOuterMat   = paperMaterial({ map: backTex.map,  normalMap: backTex.normalMap,  normalScale: 0.72 });
  const frontInnerMat  = paperMaterial({ map: frontInTex, normalMap: H.paper.normalMap, normalScale: 0.25 });
  const backInnerMat   = paperMaterial({ map: backInTex,  normalMap: H.paper.normalMap, normalScale: 0.25 });
  const spineMat       = paperMaterial({ map: spineTex,   normalMap: frontTex.normalMap, normalScale: 0.55 });
  const stackEdgeMat   = paperMaterial({ map: edgeTex.map, normalMap: edgeTex.normalMap, normalScale: 0.36 });
  const looseSheetMat  = paperMaterial({ color: '#f1e8d5', side: THREE.DoubleSide });
  const ribbonMat      = paperMaterial({ color: '#9c2d25', normalMap: H.paper.normalMap, normalScale: 0.42, side: THREE.DoubleSide });
  const headbandMat    = paperMaterial({ map: headbandTex });

  // A. 桌面接触阴影
  const contactShadow = makeContactShadowMesh(THREE);
  root.add(contactShadow);

  // B. 封底硬壳（稳稳平置在桌面上 y: 0.04 .. 0.58；所有贴面均留出 0.032 明确间距并内缩避开倒角，彻底消灭 Z-fighting！）
  const backBoardGroup = new THREE.Group();
  backBoardGroup.position.set(spineGap / 2, 0.04, zMid);
  root.add(backBoardGroup);

  const boardGeo = buildBeveledBoardGeo(THREE, boardW, boardD, boardThick);
  const backBoardMesh = new THREE.Mesh(boardGeo, clothEdgeMat);
  backBoardMesh.castShadow = true;
  backBoardMesh.receiveShadow = true;
  backBoardGroup.add(backBoardMesh);

  const backInPlane = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.55, boardD - 0.55), backInnerMat);
  backInPlane.rotation.x = -Math.PI / 2;
  backInPlane.position.set(boardW / 2 - 0.12, boardThick + 0.032, 0);
  backInPlane.receiveShadow = true;
  backBoardGroup.add(backInPlane);

  const backOutPlane = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.55, boardD - 0.55), backOuterMat);
  backOutPlane.rotation.x = Math.PI / 2;
  backOutPlane.position.set(boardW / 2 - 0.12, -0.028, 0);
  backBoardGroup.add(backOutPlane);

  // C. 封面硬壳（可绕书脊从页垛顶端 180° 平稳落到左侧桌面 y: 0.04 .. 0.58）
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(spineGap / 2, boardThick + totalThick + 0.04, zMid);
  root.add(frontCoverPivot);

  const frontBoardMesh = new THREE.Mesh(boardGeo, clothEdgeMat);
  frontBoardMesh.castShadow = true;
  frontBoardMesh.receiveShadow = true;
  frontCoverPivot.add(frontBoardMesh);

  const frontOutPlane = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.55, boardD - 0.55), frontOuterMat);
  frontOutPlane.rotation.x = -Math.PI / 2;
  frontOutPlane.position.set(boardW / 2 - 0.12, boardThick + 0.032, 0);
  frontOutPlane.castShadow = true;
  frontOutPlane.receiveShadow = true;
  frontCoverPivot.add(frontOutPlane);

  const frontInPlane = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.55, boardD - 0.55), frontInnerMat);
  frontInPlane.rotation.x = Math.PI / 2;
  frontInPlane.position.set(boardW / 2 - 0.12, -0.032, 0);
  frontInPlane.receiveShadow = true;
  frontCoverPivot.add(frontInPlane);

  // 铜质四角护角挂载（略外扩 +0.06 完整包住硬壳外倒角，绝不出现硬壳侧面穿透黑缝！）
  const cornerSlots = [
    { parent: frontCoverPivot, pos: [boardW + 0.06, -0.01,          -(boardD / 2 + 0.06)], rot: [0, 0, 0] },
    { parent: frontCoverPivot, pos: [boardW + 0.06, -0.01,           (boardD / 2 + 0.06)], rot: [0, -Math.PI / 2, 0] },
    { parent: backBoardGroup,  pos: [boardW + 0.06, boardThick + 0.01, (boardD / 2 + 0.06)], rot: [Math.PI, 0, 0] },
    { parent: backBoardGroup,  pos: [boardW + 0.06, boardThick + 0.01, -(boardD / 2 + 0.06)], rot: [Math.PI, Math.PI / 2, 0] },
  ];
  const mountCorners = (templateMesh) => {
    for (const cs of cornerSlots) {
      const m = templateMesh.clone(true);
      m.position.set(...cs.pos);
      m.rotation.order = 'YXZ';
      m.rotation.set(...cs.rot);
      cs.parent.add(m);
    }
  };
  if (shellMode === 'blender') {
    const loader = new GLTFLoader();
    loader.load('./assets/book_ornaments.glb', (gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          const oldMats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
          for (const om of oldMats) om.dispose();
          obj.material = brassMat;
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      mountCorners(gltf.scene);
    }, undefined, () => {
      mountCorners(buildProceduralBrassCorner(THREE, brassMat));
    });
  } else {
    mountCorners(buildProceduralBrassCorner(THREE, brassMat));
  }

  // D. 圆背空脊（合书时呈弧形竖立在左侧书背；展开时柔和放平为桌面下的托脊） + 5 道立体楞筋 + 堵头布 + 垂落丝带
  const spineStandingGroup = new THREE.Group();
  root.add(spineStandingGroup);
  const spineHeight = totalThick + boardThick * 1.85;
  const spineArcGeo = new THREE.CylinderGeometry(spineHeight / 2, spineHeight / 2, boardD, 14, 1, true, Math.PI, Math.PI);
  spineArcGeo.rotateX(-Math.PI / 2);
  spineArcGeo.scale(0.45, 1.0, 1.0); // 优雅椭圆圆脊（书名正立，顶向 -Z）
  const spineArcMesh = new THREE.Mesh(spineArcGeo, spineMat);
  spineArcMesh.position.set(spineGap / 2 + 0.04, 0.04 + spineHeight / 2, zMid);
  spineArcMesh.castShadow = true;
  spineArcMesh.receiveShadow = true;
  spineStandingGroup.add(spineArcMesh);

  // 5 道立体凸起皮质楞筋环
  for (const frac of [-0.38, -0.19, 0, 0.19, 0.38]) {
    const ribGeo = new THREE.CylinderGeometry(spineHeight / 2 + 0.09, spineHeight / 2 + 0.09, 0.55, 14, 1, false, Math.PI, Math.PI);
    ribGeo.rotateX(-Math.PI / 2);
    ribGeo.scale(0.47, 1.0, 1.0);
    const rib = new THREE.Mesh(ribGeo, leatherEdgeMat);
    rib.position.set(spineGap / 2 + 0.04, 0.04 + spineHeight / 2, zMid + frac * boardD);
    spineStandingGroup.add(rib);
  }

  // 展开后的中央空背托脊槽（沉于硬壳下方不共面穿帮） + 织纹堵头布
  const spineOpenCradle = new THREE.Group();
  root.add(spineOpenCradle);
  const cradleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, boardD - 0.2), leatherEdgeMat);
  cradleMesh.position.set(0, 0.20, zMid);
  cradleMesh.receiveShadow = true;
  spineOpenCradle.add(cradleMesh);

  const hbGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.55, 12, 1, false, 0, Math.PI);
  hbGeo.rotateZ(Math.PI / 2);
  const headBand = new THREE.Mesh(hbGeo, headbandMat);
  headBand.position.set(0, boardThick + 0.06, z0 + 0.14);
  const tailBand = new THREE.Mesh(hbGeo, headbandMat);
  tailBand.position.set(0, boardThick + 0.06, z1 - 0.14);
  spineOpenCradle.add(headBand, tailBand);

  // 自然垂落到木桌上的暗红缎面丝带书签（燕尾剪口）
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.3, boardThick + 0.42, z1 - 0.8),
    new THREE.Vector3(0.55, boardThick + 0.36, z1 + 0.5),
    new THREE.Vector3(0.95, 0.18, z1 + 2.4),
    new THREE.Vector3(1.55, 0.08, z1 + 5.6),
    new THREE.Vector3(1.85, 0.07, z1 + 8.0),
  ]);
  const ribPts = ribbonCurve.getPoints(18);
  const ribPos = [], ribIdx = [];
  for (let i = 0; i < ribPts.length; i++) {
    const p = ribPts[i];
    const hw = 0.56;
    ribPos.push(p.x - hw, p.y, p.z, p.x + hw, p.y, p.z);
    if (i < ribPts.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      ribIdx.push(a, c, b, b, c, d);
    }
  }
  // 燕尾尖角
  const last = ribPts[ribPts.length - 1];
  const baseV = ribPts.length * 2;
  ribPos.push(last.x - 0.56, last.y, last.z + 1.0, last.x, last.y, last.z + 0.35, last.x + 0.56, last.y, last.z + 1.0);
  ribIdx.push(baseV - 2, baseV, baseV + 1, baseV - 2, baseV + 1, baseV - 1, baseV - 1, baseV + 1, baseV + 2);
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPos, 3));
  ribGeo.setIndex(ribIdx);
  ribGeo.computeVertexNormals();
  const ribbonMesh = new THREE.Mesh(ribGeo, ribbonMat);
  ribbonMesh.castShadow = true;
  root.add(ribbonMesh);

  // E. 左右双侧外斜阶梯书口页垛 + 3 层独立微翘上层散页
  const leftStackGeo  = buildPageStackGeo(THREE, -1, 36);
  const rightStackGeo = buildPageStackGeo(THREE,  1, 36);
  const leftStackMesh  = new THREE.Mesh(leftStackGeo, stackEdgeMat);
  const rightStackMesh = new THREE.Mesh(rightStackGeo, stackEdgeMat);
  leftStackMesh.castShadow = rightStackMesh.castShadow = true;
  leftStackMesh.receiveShadow = rightStackMesh.receiveShadow = true;
  root.add(leftStackMesh, rightStackMesh);

  const looseSheets = [];
  for (const side of [-1, 1]) {
    for (let layerIdx = 0; layerIdx < 3; layerIdx++) {
      const lGeo = buildLooseSheetRibbonGeo(THREE, side, 36);
      const lMesh = new THREE.Mesh(lGeo, looseSheetMat);
      lMesh.receiveShadow = true;
      root.add(lMesh);
      looseSheets.push({ geo: lGeo, mesh: lMesh, side, layerIdx });
    }
  }

  // F & G. 多章通用 3D 曲面跨页（第一章序言 / 第一章立体页 / 第二章序言 / 第二章立体页） + 柔性曲面翻页活页
  const ch1Tex = buildChapter1SpreadTextures(THREE, { C, brookX, pathX, STAGE_AT, paperSheet: H.paper.sheet });
  const makePrefaceTex = (chNum, side) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1380;
    paintPrefaceSpreadCanvas(c, chNum, side);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  const pref1LeftTex  = makePrefaceTex(1, 'left');
  const pref1RightTex = makePrefaceTex(1, 'right');
  const pref2LeftTex  = makePrefaceTex(2, 'left');
  const pref2RightTex = makePrefaceTex(2, 'right');

  const SPREAD_TEX = {
    toc:      { left: pref1LeftTex,  right: pref1RightTex, ratio: 0.14 },
    preface1: { left: pref1LeftTex,  right: pref1RightTex, ratio: 0.14 },
    ch1:      { left: ch1Tex.leftTex, right: ch1Tex.rightTex, ratio: 0.28 },
    preface2: { left: pref2LeftTex,  right: pref2RightTex, ratio: 0.38 },
    ch2:      { left: ch2Tex?.leftTex || ch1Tex.leftTex, right: ch2Tex?.rightTex || ch1Tex.rightTex, ratio: 0.48 },
  };

  const pageGrainNormal = H.paper.normalMap.clone();
  pageGrainNormal.repeat.set(5, 7);
  pageGrainNormal.needsUpdate = true;

  const spreadLeftGeo  = buildCurvedHalfPageGeo(THREE, -1, 36, 8);
  const spreadRightGeo = buildCurvedHalfPageGeo(THREE,  1, 36, 8);
  const spreadLeftMat  = paperMaterial({ map: pref1LeftTex,  normalMap: pageGrainNormal, normalScale: 0.24, vertexColors: true });
  const spreadRightMat = paperMaterial({ map: pref1RightTex, normalMap: pageGrainNormal, normalScale: 0.24, vertexColors: true });
  const spreadLeftMesh  = new THREE.Mesh(spreadLeftGeo, spreadLeftMat);
  const spreadRightMesh = new THREE.Mesh(spreadRightGeo, spreadRightMat);
  spreadLeftMesh.receiveShadow = spreadRightMesh.receiveShadow = true;
  root.add(spreadLeftMesh, spreadRightMesh);

  // 柔性曲面翻页活页（同时承担开合封面扉页自然展开与多章翻页，均带 vertexColors 与静页无缝衔接！）
  const turnFrontGeo = buildDeformableLeafGeo(THREE, 36, 10);
  const turnBackGeo  = buildDeformableLeafGeo(THREE, 36, 10);
  const turnFrontMat = paperMaterial({ map: pref1RightTex,  normalMap: pageGrainNormal, normalScale: 0.23, vertexColors: true });
  const turnBackMat  = paperMaterial({ map: ch1Tex.leftTex, normalMap: pageGrainNormal, normalScale: 0.24, vertexColors: true });
  const turnFrontMesh = new THREE.Mesh(turnFrontGeo, turnFrontMat);
  const turnBackMesh  = new THREE.Mesh(turnBackGeo, turnBackMat);
  turnFrontMesh.castShadow = turnBackMesh.castShadow = true;
  turnFrontMesh.receiveShadow = turnBackMesh.receiveShadow = true;
  const turnLeafGroup = new THREE.Group();
  turnLeafGroup.add(turnFrontMesh, turnBackMesh);
  turnLeafGroup.visible = false;
  root.add(turnLeafGroup);

  function setMatMap(mat, tex) {
    if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }
  }

  let lastOpenK = 0;
  let lastOpenBlend = -1;
  let lastLeftReveal = -1;

  function rebuildPageGeometry(openBlend = 1, leftReveal = 1) {
    const opts = { leftRatio, archMode: curArchMode, openBlend };
    updateCurvedHalfPageGeo(spreadLeftGeo,  { ...opts, openBlend: 1, yOffset: 0.0 });
    updateCurvedHalfPageGeo(spreadRightGeo, { ...opts, yOffset: 0.0 });
    updatePageStackGeo(leftStackGeo,  { ...opts, openBlend: 1, heightScale: leftReveal });
    updatePageStackGeo(rightStackGeo, { ...opts, heightScale: 1 });
    for (const ls of looseSheets) {
      const isLeft = ls.side < 0;
      const sideRev = isLeft ? leftReveal : sm(0.18, 0.88, openBlend);
      updateLooseSheetRibbonGeo(ls.geo, {
        ...opts,
        openBlend: isLeft ? 1 : openBlend,
        reveal: sideRev,
        heightScale: isLeft ? leftReveal : 1,
        layerIdx: ls.layerIdx
      });
    }
    lastOpenBlend = openBlend;
    lastLeftReveal = leftReveal;
  }
  rebuildPageGeometry(0, 0);

  // 统一同步开合封面、连续舒展右页与跟随封面展开的左扉页（全程零突变、零“刷一下”闪烁！）
  function sync({
    bookPhase, bookOpenCur, leafTurnCur,
    currentSpread = 'toc', turnLowSpread = 'toc', turnHighSpread = 'ch1',
    turnVisible = false
  }) {
    const openK = sm(0, 1, bookOpenCur);
    lastOpenK = openK;
    const openBlend = sm(0.0, 0.86, openK);
    const leftReveal = sm(0.76, 0.995, openK);

    const pivotX = spineGap / 2 - openK * spineGap;
    const closedTopY = 0.04 + boardThick + totalThick;
    const openBaseY  = 0.04 + boardThick;
    const pivotY = closedTopY + (openBaseY - closedTopY) * sm(0.08, 0.92, openK);
    frontCoverPivot.position.set(pivotX, pivotY, zMid);
    frontCoverPivot.rotation.z = openK * Math.PI;

    // 圆背书脊在封面掀至 80° 前平滑收拢，之后展开托脊才从 0 宽缓展接管，绝不刺穿书脊外侧！
    const spineScaleY = Math.max(0.04, 1 - sm(0.05, 0.45, openK) * 0.96);
    spineStandingGroup.visible = openK < 0.46;
    spineStandingGroup.scale.set(1, spineScaleY, 1);
    const cradleScaleX = sm(0.44, 0.72, openK);
    spineOpenCradle.visible = cradleScaleX > 0.01;
    spineOpenCradle.scale.set(Math.max(0.01, cradleScaleX), 1, 1);

    const shadowW = (boardW + 4.5) + openK * (boardW + 1.5);
    const shadowCx = (boardW / 2) * (1 - openK);
    contactShadow.scale.set(shadowW, boardD + 5.2, 1);
    contactShadow.position.set(shadowCx, 0.025, zMid);

    // 动态计算左右页垛厚度（目录 0.14 -> 第1章 0.30 -> 第2章 0.46，翻页时肉眼可见书本变厚！）
    const lowInfo  = SPREAD_TEX[turnLowSpread]  || SPREAD_TEX.toc;
    const highInfo = SPREAD_TEX[turnHighSpread] || SPREAD_TEX.ch1;
    const curInfo  = SPREAD_TEX[currentSpread]  || SPREAD_TEX.toc;
    const targetRatio = turnVisible
      ? (lowInfo.ratio + (highInfo.ratio - lowInfo.ratio) * sm(0, 1, leafTurnCur))
      : curInfo.ratio;

    const needRebuild = Math.abs(targetRatio - leftRatio) > 0.002
      || Math.abs(openBlend - lastOpenBlend) > 0.0015
      || Math.abs(leftReveal - lastLeftReveal) > 0.0015;
    if (needRebuild) {
      leftRatio = targetRatio;
      rebuildPageGeometry(openBlend, leftReveal);
    }

    // 右页与右页垛全程常驻、随封面掀起自然显露并由平直渐变为拱弧，再无硬切！
    rightStackMesh.visible = true;
    spreadRightMesh.visible = true;
    leftStackMesh.visible = leftReveal > 0.01;
    for (const ls of looseSheets) {
      ls.mesh.visible = ls.side < 0 ? (leftReveal > 0.06) : (openBlend > 0.18);
    }

    const coverInMotion = openK > 0.0005 && openK < 0.9998;
    if (coverInMotion) {
      // 翻开/合上封面：左页由跟随封面展开的柔性扉页连续呈现，落定瞬间像素级交接给静页 spreadLeftMesh！
      spreadLeftMesh.visible = false;
      setMatMap(spreadRightMat, curInfo.right);
      setMatMap(turnFrontMat,   flyleafTex);
      setMatMap(turnBackMat,    curInfo.left);
      turnLeafGroup.visible = true;
      const castSh = Math.sin(Math.PI * openK) > 0.14;
      turnFrontMesh.castShadow = turnBackMesh.castShadow = castSh;
      updateOpeningLeaf(turnFrontGeo, turnBackGeo, openK, { leftRatio, archMode: curArchMode, openBlend });
    } else if (openK >= 0.9998) {
      spreadLeftMesh.visible = true;
      if (turnVisible) {
        setMatMap(spreadLeftMat,  lowInfo.left);
        setMatMap(spreadRightMat, highInfo.right);
        setMatMap(turnFrontMat,   lowInfo.right);
        setMatMap(turnBackMat,    highInfo.left);
        turnLeafGroup.visible = leafTurnCur > 0.005 && leafTurnCur < 0.995;
        if (turnLeafGroup.visible) {
          const castSh = Math.sin(Math.PI * leafTurnCur) > 0.12;
          turnFrontMesh.castShadow = turnBackMesh.castShadow = castSh;
          updateDeformableLeaf(turnFrontGeo, turnBackGeo, leafTurnCur, { leftRatio, archMode: curArchMode });
        }
      } else {
        setMatMap(spreadLeftMat,  curInfo.left);
        setMatMap(spreadRightMat, curInfo.right);
        turnLeafGroup.visible = false;
      }
    } else {
      // 完全合书态：右页静卧封面之下，左页与活页均收拢隐藏
      spreadLeftMesh.visible = false;
      setMatMap(spreadRightMat, curInfo.right);
      turnLeafGroup.visible = false;
    }

    ribbonMesh.visible = true;
    void bookPhase;
  }

  function hitTestRightPage(raycaster) {
    if (lastOpenK < 0.9998 || !spreadRightMesh.visible) return false;
    return raycaster.intersectObject(spreadRightMesh, false).length > 0;
  }

  // 兼容旧调用点（不再需要目录按钮重绘）
  function setTocHoverChapter() {}
  function setChapter2Unlocked() {}
  function hitTestTocChapter(raycaster) { return hitTestRightPage(raycaster) ? 1 : 0; }

  // 查询任意书页位置的高度与切线倾角（支持指定章节页垛比例！）
  function pageHeight(x, spreadKey = 'ch1') {
    const r = SPREAD_TEX[spreadKey]?.ratio ?? 0.30;
    return evalPageProfile(x, { leftRatio: r, archMode: curArchMode });
  }
  function pageSlope(x, spreadKey = 'ch1') {
    const r = SPREAD_TEX[spreadKey]?.ratio ?? 0.30;
    return evalPageSlope(x, { leftRatio: r, archMode: curArchMode });
  }
  function surfaceY(x, z, spreadKey = 'ch1') {
    if (Math.abs(x) <= halfW && z >= z0 && z <= z1) return pageHeight(x, spreadKey);
    return 0;
  }

  function buildConformingRingGeo(spot, spreadKey = 'ch1') {
    const geo = new THREE.PlaneGeometry(spot.r * 2.1, spot.r * 2.1, 8, 8);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = spot.x + pos.getX(i);
      pos.setY(i, pageHeight(wx, spreadKey) + 0.048);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  return {
    root,
    frontCoverMesh: frontOutPlane,
    frontBoardMesh,
    tocRightMesh: spreadRightMesh,
    sync,
    pageHeight,
    pageSlope,
    surfaceY,
    buildConformingRingGeo,
    setTocHoverChapter,
    setChapter2Unlocked,
    hitTestTocChapter,
    hitTestRightPage,
    getArchMode: () => curArchMode,
  };
}
