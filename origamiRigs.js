// 多铰链真·折纸过程动画骨架（0% 平纸 -> 分拍沿真实折痕折叠 -> 100% 立体成品）
// 所有面片均使用 paperkit-3d 的 makeCard / boxFold，严格保持真实卡纸厚度、哑光纸纹与细切边。
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold } from 'papercraft/lib/paperkit-3d.js';

const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 带一点轻弹过冲的纸张折痕曲线
const springStep = (a, b, x, over = 0.08) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t) + Math.sin(t * Math.PI) * over * (1 - t);
};

function paintOrigamiPanel(paper, accentCol, extraFn = null) {
  return (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(paper.base, 0.12), P2.shade(paper.base, -0.14), 0.55);
    P.felt(paper.speckle === 'kraft' ? 1.0 : 0.82);
    // 种子花草纸细点装饰
    if (paper.speckle === 'seed') {
      P.layer((g) => {
        for (let i = 0; i < 10; i++) {
          const x = box.x0 + box.w * (0.14 + r() * 0.72);
          const y = box.y0 + box.h * (0.14 + r() * 0.72);
          g.beginPath();
          g.ellipse(x, y, box.w * 0.028, box.w * 0.016, r() * 3, 0, Math.PI * 2);
          g.fill();
        }
      }, '#2f573d', { lip: 0.4 });
    }
    if (accentCol) {
      P.layer((g) => {
        g.fillRect(box.x0 + box.w * 0.06, box.y0 + box.h * 0.06, box.w * 0.88, box.h * 0.1);
      }, accentCol, { lip: 0.65 });
    }
    if (extraFn) extraFn(P);
    P.innerShade('#243038', { alpha: 0.22, blurPx: 7 });
  };
}

/**
 * 构建支持 0..1 连续折痕形变的真·折纸骨架：
 * 返回 { group, setProgress(p), height, chimney?, bob? }
 */
export function buildFoldingOrigami({ formKey, papers, H, C, paintWood, paintStone }) {
  const p1 = papers[0];
  const p2 = papers[1] || p1;
  const root = new THREE.Group();
  const baseOpts = { paper: H.paper, thickness: 0.075, edgeWidth: 0.055, pxPerUnit: 56, back: 'mirror' };

  // =========================================================================
  // 1. ⛵ 纸船（4 拍真折痕：平底方纸 -> 左右船帮折起 -> 船头船尾立合 -> 中央双面三角帆展开！）
  // =========================================================================
  if (formKey === 'boat') {
    const hull = new THREE.Group();
    root.add(hull);

    // 船底菱形纸板（从 0% 开始平躺在地面）
    const floorPts = [[-2.1, -0.95], [2.1, -0.95], [2.1, 0.95], [-2.1, 0.95]];
    const floorCard = makeCard(floorPts, { ...baseOpts, seed: 801, paint: paintOrigamiPanel(p1, null), folds: ['bottom', 'top', 'left', 'right'] });
    floorCard.rotation.x = -Math.PI / 2;
    floorCard.position.set(0, 0.06, 0);
    hull.add(floorCard);

    // 前后两侧折起船帮（沿底边折痕从平铺 0° 折到 68° 围成船舱）
    const sideShape = [[-2.25, 0], [2.25, 0], [1.75, 1.15], [-1.75, 1.15]];
    const frontPiv = new THREE.Group(); frontPiv.position.set(0, 0.08, 0.92);
    const backPiv  = new THREE.Group(); backPiv.position.set(0, 0.08, -0.92); backPiv.rotation.y = Math.PI;
    const frontWall = makeCard(sideShape, { ...baseOpts, seed: 802, paint: paintOrigamiPanel(p1, p1.acc), folds: ['bottom'] });
    const backWall  = makeCard(sideShape, { ...baseOpts, seed: 803, paint: paintOrigamiPanel(p1, p1.acc), folds: ['bottom'] });
    frontPiv.add(frontWall);
    backPiv.add(backWall);
    hull.add(frontPiv, backPiv);

    // 左右尖角船首/船尾折片（沿两端折痕向内立合）
    const prowShape = [[-0.92, 0], [0.92, 0], [0, 1.38]];
    const leftPiv  = new THREE.Group(); leftPiv.position.set(-2.05, 0.08, 0); leftPiv.rotation.y = -Math.PI / 2;
    const rightPiv = new THREE.Group(); rightPiv.position.set(2.05, 0.08, 0);  rightPiv.rotation.y = Math.PI / 2;
    leftPiv.add(makeCard(prowShape, { ...baseOpts, seed: 804, paint: paintOrigamiPanel(p1, null), folds: ['bottom'] }));
    rightPiv.add(makeCard(prowShape, { ...baseOpts, seed: 805, paint: paintOrigamiPanel(p1, null), folds: ['bottom'] }));
    hull.add(leftPiv, rightPiv);

    // 中央双面折纸三角帆（初始折平在船底，第 3 拍从船底沿折痕直立并微张成折纸尖顶！）
    const sailHalf = [[0, 0], [1.45, 0], [0, 2.75]];
    const sailBase = new THREE.Group(); sailBase.position.set(0, 0.14, 0);
    const sailL = new THREE.Group();
    const sailR = new THREE.Group();
    const mSailL = makeCard(sailHalf, { ...baseOpts, seed: 806, paint: paintOrigamiPanel({ ...p1, base: p1.acc, acc: p1.base }, null), folds: ['bottom', 'left'] });
    const mSailR = makeCard(sailHalf, { ...baseOpts, seed: 807, paint: paintOrigamiPanel({ ...p1, base: P2.shade(p1.acc, -0.08), acc: p1.base }, null), folds: ['bottom', 'left'] });
    mSailL.scale.x = -1;
    sailL.add(mSailL);
    sailR.add(mSailR);
    sailBase.add(sailL, sailR);
    hull.add(sailBase);

    const setProgress = (p) => {
      // 第 1 拍 (0.00-0.18)：方纸轻落贴地
      const drop = sm(0, 0.16, p);
      hull.position.y = (1 - drop) * 2.2;
      // 第 2 拍 (0.16-0.54)：前后船帮沿折痕从平贴 (-PI/2) 折立成立体船身
      const kSide = springStep(0.16, 0.54, p, 0.06);
      const sideAng = -Math.PI * 0.49 + kSide * (Math.PI * 0.49 - 0.34);
      frontPiv.rotation.x = sideAng;
      backPiv.rotation.x = sideAng;
      // 第 3 拍 (0.38-0.74)：两端船首尖角向内折拢锁紧
      const kProw = springStep(0.38, 0.74, p, 0.07);
      const prowAng = -Math.PI * 0.49 + kProw * (Math.PI * 0.49 - 0.22);
      leftPiv.rotation.x = prowAng;
      rightPiv.rotation.x = prowAng;
      // 第 4 拍 (0.58-0.98)：中央三角纸帆立起并张开 28° 立体折面
      const kSail = springStep(0.58, 0.98, p, 0.09);
      sailBase.rotation.x = -Math.PI * 0.49 * (1 - kSail);
      const spread = 0.48 * sm(0.72, 1.0, p);
      sailL.rotation.y = -spread;
      sailR.rotation.y = spread;
    };
    setProgress(0);
    return { group: root, setProgress, height: 3.1, bob: true, warmMood: 0.45 };
  }

  // =========================================================================
  // 2. ☂️ 纸伞（3 拍真折痕：平纸伞柄立起 -> 6 片折面伞瓣沿顶心折痕逐拍伞状撑开！）
  // =========================================================================
  if (formKey === 'umbrella') {
    const uRoot = new THREE.Group();
    root.add(uRoot);

    // 粗木伞柄（沿底边折起）
    const polePiv = new THREE.Group();
    const pole = makeCard(P2.shape.rect(0.32, 3.85), { ...baseOpts, seed: 811, paint: paintWood(C.wood, 2, true), folds: ['bottom'] });
    polePiv.add(pole);
    uRoot.add(polePiv);

    // 6 片围绕伞顶的三角折纸伞瓣（初始全部收拢贴在伞柄旁，第 2-3 拍像真伞一样逐片张开成六棱纸伞！）
    const apex = new THREE.Group();
    apex.position.set(0, 3.92, 0);
    polePiv.add(apex);

    const petalPts = [[0, 0], [-1.35, -2.15], [1.35, -2.15]];
    const petals = [];
    for (let i = 0; i < 6; i++) {
      const holder = new THREE.Group();
      holder.rotation.y = (i / 6) * Math.PI * 2 + 0.25;
      const flap = new THREE.Group();
      const altPaper = i % 2 === 0 ? p1 : { ...p1, base: p1.acc, acc: p1.base };
      const mesh = makeCard(petalPts, { ...baseOpts, seed: 812 + i, paint: paintOrigamiPanel(altPaper, null), folds: ['top'] });
      flap.add(mesh);
      holder.add(flap);
      apex.add(holder);
      petals.push({ flap, idx: i });
    }

    const setProgress = (p) => {
      const drop = sm(0, 0.16, p);
      uRoot.position.y = (1 - drop) * 2.0;
      // 第 1 拍 (0.14-0.52)：伞柄连同收拢的伞骨沿底座立起
      const kPole = springStep(0.14, 0.52, p, 0.06);
      polePiv.rotation.x = -Math.PI * 0.49 * (1 - kPole);
      // 第 2-3 拍 (0.42-0.98)：6 片折面伞瓣错拍张开成 54° 立体伞冠！
      for (const { flap, idx } of petals) {
        const delay = (idx % 3) * 0.06;
        const kOpen = springStep(0.42 + delay, 0.88 + delay, p, 0.09);
        flap.rotation.x = 0.08 + kOpen * 0.88; // 从收拢贴柄 -> 舒展成宽檐六角折纸伞
      }
    };
    setProgress(0);
    return { group: root, setProgress, height: 4.3, warmMood: 0.88 };
  }

  // =========================================================================
  // 3. 🏮 纸灯（3 拍真折痕：底托贴地 -> 四面菱形发光灯壁逐面立合 -> 顶盖封顶并点亮暖灯！）
  // =========================================================================
  if (formKey === 'lantern') {
    const lRoot = new THREE.Group();
    root.add(lRoot);

    const baseCard = makeCard(P2.shape.rect(1.9, 1.9), { ...baseOpts, seed: 821, paint: paintWood('#634733', 2, false), folds: ['bottom', 'top', 'left', 'right'] });
    baseCard.rotation.x = -Math.PI / 2;
    baseCard.position.y = 0.06;
    lRoot.add(baseCard);

    const panelPts = [[-0.95, 0], [0.95, 0], [1.22, 1.55], [0.85, 3.1], [-0.85, 3.1], [-1.22, 1.55]];
    const paintPanel = (P) => {
      const { box } = P;
      paintOrigamiPanel(p1, null)(P);
      P.layer((g) => {
        g.beginPath();
        g.moveTo((box.x0 + box.x1) / 2, box.y0 + box.h * 0.14);
        g.lineTo(box.x0 + box.w * 0.78, box.y0 + box.h * 0.50);
        g.lineTo((box.x0 + box.x1) / 2, box.y0 + box.h * 0.86);
        g.lineTo(box.x0 + box.w * 0.22, box.y0 + box.h * 0.50);
        g.closePath(); g.fill();
      }, C.lampGlow, { lip: 0.8 });
      P.glow((g) => {
        g.fillStyle = C.lampGlow;
        g.beginPath();
        g.moveTo((box.x0 + box.x1) / 2, box.y0 + box.h * 0.18);
        g.lineTo(box.x0 + box.w * 0.74, box.y0 + box.h * 0.50);
        g.lineTo((box.x0 + box.x1) / 2, box.y0 + box.h * 0.82);
        g.lineTo(box.x0 + box.w * 0.26, box.y0 + box.h * 0.50);
        g.closePath(); g.fill();
      });
    };

    const walls = [];
    const offsets = [[0, 0.95, 0], [0.95, 0, Math.PI / 2], [0, -0.95, Math.PI], [-0.95, 0, -Math.PI / 2]];
    offsets.forEach(([ox, oz, ry], i) => {
      const holder = new THREE.Group();
      holder.position.set(ox, 0.08, oz);
      holder.rotation.y = ry;
      const piv = new THREE.Group();
      const card = makeCard(panelPts, { ...baseOpts, seed: 822 + i, paint: paintPanel, folds: ['bottom'] });
      H.glowing(card);
      piv.add(card);
      holder.add(piv);
      lRoot.add(holder);
      walls.push({ piv, idx: i });
    });

    // 顶盖折片（连在第一面灯壁顶部，最后合盖）
    const capPiv = new THREE.Group();
    capPiv.position.set(0, 3.1, 0);
    const capCard = makeCard(P2.shape.rect(1.85, 1.85), { ...baseOpts, seed: 828, paint: paintWood('#5d412e', 3, false), folds: ['bottom'] });
    capPiv.add(capCard);
    walls[0].piv.add(capPiv);

    const setProgress = (p) => {
      const drop = sm(0, 0.15, p);
      lRoot.position.y = (1 - drop) * 2.0;
      for (const { piv, idx } of walls) {
        const d = idx * 0.07;
        const kw = springStep(0.16 + d, 0.62 + d, p, 0.07);
        piv.rotation.x = Math.PI * 0.49 * (1 - kw); // 从向外平铺 -> 垂直立起围成四角纸灯
      }
      const kCap = springStep(0.70, 0.98, p, 0.08);
      capPiv.rotation.x = -Math.PI * 0.49 * kCap; // 顶部折盖向内盖合封顶
    };
    setProgress(0);
    return { group: root, setProgress, height: 3.6, warmMood: 1.0 };
  }

  // =========================================================================
  // 4. 🦢 纸鹤（3 拍真折痕：折身立起 -> 左右双翼沿翼根折痕优雅舒展 -> 鹤颈昂起！）
  // =========================================================================
  if (formKey === 'crane') {
    const cRoot = new THREE.Group();
    root.add(cRoot);

    const bodyPiv = new THREE.Group();
    const bodyPts = [[-1.1, 0], [1.1, 0], [1.55, 1.45], [0, 2.2], [-1.55, 1.45]];
    bodyPiv.add(makeCard(bodyPts, { ...baseOpts, seed: 831, paint: paintOrigamiPanel(p1, null), folds: ['bottom'] }));
    cRoot.add(bodyPiv);

    // 鹤颈与鹤首（铰链在身躯左肩）
    const neckPiv = new THREE.Group();
    neckPiv.position.set(-1.05, 1.2, 0.04);
    const neckPts = [[-0.25, 0], [0.25, 0], [0.05, 1.95], [-0.55, 1.65]];
    neckPiv.add(makeCard(neckPts, { ...baseOpts, seed: 832, paint: paintOrigamiPanel(p1, p1.acc), folds: ['bottom'] }));
    bodyPiv.add(neckPiv);

    // 左右展开纸翼（沿身躯前后折痕向外翻开！）
    const wingPts = [[-1.25, 0], [1.25, 0], [0.85, 2.45], [-0.65, 2.55]];
    const wingL = new THREE.Group(); wingL.position.set(0, 1.35, 0.06);
    const wingR = new THREE.Group(); wingR.position.set(0, 1.35, -0.06);
    wingL.add(makeCard(wingPts, { ...baseOpts, seed: 833, paint: paintOrigamiPanel({ ...p1, base: p1.acc, acc: p1.base }, null), folds: ['bottom'] }));
    wingR.add(makeCard(wingPts, { ...baseOpts, seed: 834, paint: paintOrigamiPanel({ ...p1, base: P2.shade(p1.acc, -0.06), acc: p1.base }, null), folds: ['bottom'] }));
    bodyPiv.add(wingL, wingR);

    const setProgress = (p) => {
      const drop = sm(0, 0.15, p);
      cRoot.position.y = (1 - drop) * 2.2;
      const kBody = springStep(0.14, 0.48, p, 0.07);
      bodyPiv.rotation.x = -Math.PI * 0.49 * (1 - kBody);
      const kWing = springStep(0.42, 0.86, p, 0.10);
      wingL.rotation.x = kWing * 1.12;
      wingR.rotation.x = -kWing * 1.12;
      const kNeck = springStep(0.62, 0.98, p, 0.09);
      neckPiv.rotation.z = 1.25 * (1 - kNeck) + 0.18;
    };
    setProgress(0);
    return { group: root, setProgress, height: 3.4, warmMood: 0.58, wings: [wingL, wingR] };
  }

  // =========================================================================
  // 5. 🏠 暖心小屋（双纸大奇观：4 拍真 boxFold 折屋 -> 四墙立起 -> 双坡瓦顶咔哒扣合 -> 烟囱弹出！）
  // =========================================================================
  const wallCol = p2.acc;
  const roofCol = p1.base;
  const paintWall = (windows) => (P) => {
    const { box } = P;
    P.gradient(P2.shade(wallCol, 0.08), P2.shade(wallCol, -0.12), 0.5);
    P.felt(0.9);
    P.layer((g) => {
      g.fillRect(box.x0, box.y0, box.w, box.h * 0.12);
      g.fillRect(box.x0, box.y0, box.w * 0.08, box.h);
      g.fillRect(box.x1 - box.w * 0.08, box.y0, box.w * 0.08, box.h);
    }, C.wood, { lip: 0.65 });
    if (windows === 2) {
      P.layer((g) => {
        const cx = (box.x0 + box.x1) / 2, dw = box.w * 0.24, dh = box.h * 0.62;
        g.beginPath(); g.arc(cx, box.y0 + dh * 0.74, dw / 2, Math.PI, 0);
        g.lineTo(cx + dw / 2, box.y0); g.lineTo(cx - dw / 2, box.y0); g.closePath(); g.fill();
      }, '#704731', { lip: 0.75 });
      P.layer((g) => {
        g.beginPath(); g.arc((box.x0 + box.x1) / 2 + box.w * 0.06, box.y0 + box.h * 0.28, box.w * 0.022, 0, Math.PI * 2); g.fill();
      }, '#f4d078', { lip: 0.5 });
    }
    const xs = windows === 2 ? [0.21, 0.79] : [0.5];
    for (const fx of xs) {
      const wx = box.x0 + box.w * fx, wy = box.y0 + box.h * 0.48, ww = box.w * 0.19, wh = box.h * 0.27;
      P.layer((g) => { g.fillRect(wx - ww / 2 - 0.08, wy - wh / 2 - 0.08, ww + 0.16, wh + 0.16); }, C.ink, { lip: 0.5 });
      P.layer((g) => { g.fillRect(wx - ww / 2, wy - wh / 2, ww, wh); }, C.lampGlow, { lip: 0.5 });
      P.layer((g) => {
        g.fillRect(wx - 0.04, wy - wh / 2, 0.08, wh);
        g.fillRect(wx - ww / 2, wy - 0.04, ww, 0.08);
      }, C.ink, { lip: 0.3 });
      P.glow((g) => { g.fillStyle = C.lampGlow; g.fillRect(wx - ww / 2, wy - wh / 2, ww, wh); });
    }
  };
  const paintRoof = (P) => {
    const { box } = P;
    P.gradient(P2.shade(roofCol, 0.12), P2.shade(roofCol, -0.14), 0.5);
    P.felt(0.9);
    P.layer((g) => {
      for (let row = 0; row < 5; row++) {
        const y = box.y0 + (row / 5) * box.h;
        for (let col = 0; col < 6; col++) {
          const x = box.x0 + ((col + (row % 2) * 0.5) / 6) * box.w;
          g.beginPath(); g.arc(x, y, box.w * 0.095, 0, Math.PI); g.fill();
        }
      }
    }, P2.shade(roofCol, -0.12), { lip: 0.8 });
  };

  const house = boxFold({
    w: 5.2, d: 4.0, wallH: 3.4, roofH: 2.5,
    paper: H.paper, seed: 705,
    paints: { front: paintWall(2), gable: paintWall(1), roof: paintRoof }
  });
  const chPiv = new THREE.Group();
  chPiv.position.set(-1.1, -0.3, 0);
  const ch = makeCard(P2.shape.rect(0.7, 1.55), {
    paper: H.paper, thickness: 0.08, edgeWidth: 0.05, back: 'kraft', seed: 716, folds: ['bottom'],
    paint: paintStone('#8c543e')
  });
  chPiv.add(ch);
  house.userData.ridge.add(chPiv);
  H.glowing(house);
  root.add(house);

  const setProgress = (p) => {
    const drop = sm(0, 0.14, p);
    house.position.y = (1 - drop) * 1.8;
    // boxFold 内置真实折盒进程（先立四面墙与山墙，再由屋顶双坡扣合！）
    const kBox = springStep(0.12, 0.88, p, 0.04);
    if (house.userData.follow) house.userData.follow(Math.min(1, Math.max(0, kBox)));
    // 最后一拍：屋脊烟囱咔哒弹出
    const kCh = springStep(0.76, 1.0, p, 0.1);
    chPiv.rotation.x = -Math.PI * 0.49 * (1 - kCh);
  };
  setProgress(0);

  return {
    group: root,
    setProgress,
    height: 5.9,
    warmMood: 1.0,
    chimney: { object: ch, offset: [0, 1.6, 0] }
  };
}
