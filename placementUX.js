// 《纸间微光》折纸放置交互纯逻辑与状态机（零 DOM / Three.js 依赖，浏览器与 Node 自动化测试同源执行！）

export const PAPERS = [
  { id: 'red',   name: '暖红纸', meta: '暖意', base: '#d95c48', acc: '#f5c78e', cls: 'swatch-red',   speckle: 'warm' },
  { id: 'blue',  name: '晴蓝纸', meta: '轻盈', base: '#5084b5', acc: '#dcebf7', cls: 'swatch-blue',  speckle: 'water' },
  { id: 'kraft', name: '牛皮纸', meta: '厚实', base: '#b58454', acc: '#e3cba7', cls: 'swatch-kraft', speckle: 'kraft' },
  { id: 'seed',  name: '种子纸', meta: '生机', base: '#528c68', acc: '#f0df9e', cls: 'swatch-seed',  speckle: 'seed' },
];

export const FORMS = [
  { key: 'umbrella', label: '纸伞', sub: '遮雨', needPapers: 1 },
  { key: 'boat',     label: '纸船', sub: '渡溪', needPapers: 1 },
  { key: 'lantern',  label: '纸灯', sub: '照明', needPapers: 1 },
  { key: 'crane',    label: '纸鹤', sub: '陪伴', needPapers: 1 },
  { key: 'house',    label: '小屋', sub: '双纸', needPapers: 2 },
];

const SPOT_FORM_HINTS = {
  '1_fox':      { order: ['umbrella', 'lantern', 'crane', 'house', 'boat'], recommended: ['umbrella', 'lantern'], badges: { umbrella: '推荐', lantern: '推荐', house: '双纸' } },
  '1_brook':    { order: ['boat', 'house', 'lantern', 'umbrella', 'crane'], recommended: ['boat'], badges: { boat: '推荐', house: '双纸' } },
  '1_clearing': { order: ['house', 'lantern', 'umbrella', 'crane', 'boat'], recommended: ['house'], badges: { house: '双纸·推荐' } },
  '2_mill':     { order: ['crane', 'umbrella', 'house', 'lantern', 'boat'], recommended: ['crane', 'umbrella'], badges: { crane: '风帆', umbrella: '风帆', house: '双纸' } },
  '2_oven':     { order: ['lantern', 'house', 'umbrella', 'crane', 'boat'], recommended: ['lantern'], badges: { lantern: '暖炉', house: '双纸' } },
  '2_meadow':   { order: ['boat', 'house', 'crane', 'lantern', 'umbrella'], recommended: [], badges: { boat: '彩蛋', house: '双纸' } },
};

const SMART_PAPER_PRIORITY = {
  '1_fox_umbrella':   ['red', 'seed', 'blue', 'kraft'],
  '1_fox_lantern':    ['red', 'kraft', 'seed', 'blue'],
  '1_brook_boat':     ['blue', 'kraft', 'red', 'seed'],
  '1_clearing_house': ['red', 'kraft', 'seed', 'blue'],
  '2_mill_crane':     ['blue', 'seed', 'kraft', 'red'],
  '2_mill_umbrella':  ['red', 'blue', 'seed', 'kraft'],
  '2_oven_lantern':   ['red', 'kraft', 'seed', 'blue'],
  '2_oven_house':     ['red', 'kraft', 'seed', 'blue'],
};

export function formInfo(key) {
  return FORMS.find(f => f.key === key) || null;
}

export function paperInfo(id) {
  return PAPERS.find(p => p.id === id) || PAPERS[0];
}

export function getAvailablePouch(paperPouch, replacingSlot = null) {
  const avail = { ...paperPouch };
  if (replacingSlot && !replacingSlot.removing && Array.isArray(replacingSlot.paperIds)) {
    for (const pid of replacingSlot.paperIds) {
      avail[pid] = (avail[pid] || 0) + 1;
    }
  }
  return avail;
}

/** 根据章节和落点返回排序后的折纸选项及推荐徽标 */
export function getSpotFormOptions(chapter, spotId) {
  const cfg = SPOT_FORM_HINTS[`${chapter}_${spotId}`];
  const order = cfg ? cfg.order : FORMS.map(f => f.key);
  const recSet = new Set(cfg ? cfg.recommended : []);
  const badges = cfg ? cfg.badges : {};
  return order.map(k => {
    const info = formInfo(k);
    return {
      ...info,
      recommended: recSet.has(k),
      badge: badges[k] || (info.needPapers === 2 ? '双纸' : ''),
    };
  });
}

/**
 * 零负担智能配纸：
 * - 若用户显式点选了某张彩纸（preferredColorId）且纸袋充足，优先用它；
 * - 否则按场景最契合主题与剩余量自动挑选（双纸小屋自动补齐第二张最契合彩纸）；
 * - 若纸袋总张数不足，返回 null。
 */
export function pickSmartPapers({
  chapter = 1,
  spotId = 'fox',
  formKey = 'umbrella',
  preferredColorId = null,
  paperPouch,
  replacingSlot = null,
}) {
  const info = formInfo(formKey);
  if (!info) return null;
  const need = info.needPapers;
  const avail = getAvailablePouch(paperPouch, replacingSlot);

  const prefOrder = SMART_PAPER_PRIORITY[`${chapter}_${spotId}_${formKey}`]
    || (formKey === 'house' ? ['red', 'kraft', 'seed', 'blue'] : ['red', 'blue', 'kraft', 'seed']);

  // 按主题优先级 + 余量降序构造候选池
  const orderedIds = [...prefOrder];
  for (const p of PAPERS) {
    if (!orderedIds.includes(p.id)) orderedIds.push(p.id);
  }
  // 把用户主动选的颜色提到最前面
  if (preferredColorId && orderedIds.includes(preferredColorId)) {
    orderedIds.splice(orderedIds.indexOf(preferredColorId), 1);
    orderedIds.unshift(preferredColorId);
  }

  const picked = [];
  const tempAvail = { ...avail };

  // 先尝试优先选不同颜色（双纸折小屋更有撞色层次），若不够再复用同色余量
  for (const pid of orderedIds) {
    if (picked.length >= need) break;
    if ((tempAvail[pid] || 0) > 0) {
      picked.push(pid);
      tempAvail[pid]--;
    }
  }
  if (picked.length < need) {
    for (const pid of orderedIds) {
      while (picked.length < need && (tempAvail[pid] || 0) > 0) {
        picked.push(pid);
        tempAvail[pid]--;
      }
    }
  }
  return picked.length === need ? picked : null;
}

/**
 * 极简交互状态机（支持就地纸盘 radial 与直接拖放 drag 双原型，零死锁、零残留）
 */
export function createPlacementController({
  getChapter,
  getSlot,
  getPouch,
  onPlace,
  onReclaim,
  onChange,
}) {
  const state = {
    mode: 'idle',          // 'idle' | 'spot_menu' | 'dragging'
    openSpotId: null,      // 当前打开就地纸盘的落点
    hoveredSpotId: null,   // 当前悬停的 3D 圆环或落点
    hoveredForm: null,     // 纸盘内悬停准备预览的折纸类型
    preferredColorId: null,// 单纸折纸的用户指定纸色（null = 智能自动配纸）
    pendingHouse: false,   // 点选双纸「小屋」后展开双色纸选择态
    housePaperIds: [],     // 小屋双纸：[屋顶纸, 墙面纸]
    houseEditIdx: 0,       // 当前编辑 0=屋顶 或 1=墙面
    draggingForm: null,    // drag 模式下正在拖动的折纸类型
    dragSnapSpotId: null,  // drag 模式下磁吸到的落点
    hasInteracted: false,  // 首次成功放纸后可淡出底部引导轻语
  };

  const notify = (reason = 'state') => { if (onChange) onChange(state, reason); };

  function resetHouseDraft() {
    state.pendingHouse = false;
    state.housePaperIds = [];
    state.houseEditIdx = 0;
  }

  function openSpot(spotId) {
    if (!spotId) return;
    if (state.mode === 'spot_menu' && state.openSpotId === spotId) {
      return;
    }
    state.mode = 'spot_menu';
    state.openSpotId = spotId;
    state.hoveredForm = null;
    state.preferredColorId = null;
    resetHouseDraft();
    state.draggingForm = null;
    state.dragSnapSpotId = null;
    notify('open');
  }

  function dismiss() {
    if (state.mode === 'idle' && !state.openSpotId && !state.draggingForm && !state.hoveredForm && !state.pendingHouse) return;
    state.mode = 'idle';
    state.openSpotId = null;
    state.hoveredForm = null;
    state.preferredColorId = null;
    resetHouseDraft();
    state.draggingForm = null;
    state.dragSnapSpotId = null;
    notify('dismiss');
  }

  /** 进入/确认双纸小屋：首次点击展开屋顶+墙面双色选择，再次点击或点「折小屋」立即开折 */
  function selectOrConfirmHouse(spotId = state.openSpotId) {
    if (!spotId) return false;
    if (state.pendingHouse && state.openSpotId === spotId && state.housePaperIds.length === 2) {
      return confirmPendingHouse();
    }
    const ch = getChapter();
    const existing = getSlot(spotId);
    const defaults = pickSmartPapers({
      chapter: ch,
      spotId,
      formKey: 'house',
      preferredColorId: state.preferredColorId,
      paperPouch: getPouch(),
      replacingSlot: existing,
    });
    if (!defaults || defaults.length < 2) return false;
    state.mode = 'spot_menu';
    state.openSpotId = spotId;
    state.pendingHouse = true;
    state.housePaperIds = [...defaults];
    state.houseEditIdx = 0;
    notify('house_mode');
    return true;
  }

  function setHouseEditSlot(idx) {
    if (!state.pendingHouse) return;
    const next = idx === 1 ? 1 : 0;
    if (state.houseEditIdx === next) return;
    state.houseEditIdx = next;
    notify('color');
  }

  function confirmPendingHouse() {
    if (!state.pendingHouse || !state.openSpotId || state.housePaperIds.length !== 2) return false;
    const spotId = state.openSpotId;
    const ch = getChapter();
    const avail = getAvailablePouch(getPouch(), getSlot(spotId));
    const need = {};
    for (const pid of state.housePaperIds) need[pid] = (need[pid] || 0) + 1;
    if (!Object.entries(need).every(([pid, cnt]) => (avail[pid] || 0) >= cnt)) return false;

    const papers = [...state.housePaperIds];
    state.hasInteracted = true;
    state.mode = 'idle';
    state.openSpotId = null;
    state.hoveredForm = null;
    state.preferredColorId = null;
    resetHouseDraft();
    state.draggingForm = null;
    state.dragSnapSpotId = null;
    onPlace(ch, spotId, 'house', papers);
    notify('place');
    return true;
  }

  function setPreferredColor(colorId) {
    if (state.mode !== 'spot_menu' && state.mode !== 'dragging') return;
    const spotId = state.openSpotId || state.dragSnapSpotId;
    const avail = getAvailablePouch(getPouch(), spotId ? getSlot(spotId) : null);

    // 双纸小屋选色模式：支持自由挑选 [屋顶, 墙面] 两张彩纸（可撞色，余量 >= 2 也可同色！）
    if (state.pendingHouse && state.housePaperIds.length === 2) {
      if (!colorId || (avail[colorId] || 0) <= 0) return;
      const curIdx = state.houseEditIdx;
      const otherIdx = 1 - curIdx;
      const otherId = state.housePaperIds[otherIdx];
      if (otherId === colorId && (avail[colorId] || 0) < 2) {
        // 仅剩 1 张该色且另一槽已占用时，直接对调屋顶与墙面，顺手又零报错！
        state.housePaperIds = [state.housePaperIds[1], state.housePaperIds[0]];
      } else {
        state.housePaperIds[curIdx] = colorId;
      }
      state.houseEditIdx = otherIdx;
      notify('color');
      return;
    }

    if (colorId !== null && (avail[colorId] || 0) <= 0) return;
    state.preferredColorId = state.preferredColorId === colorId ? null : colorId;
    notify('color');
  }

  function setHoveredForm(formKey) {
    const next = formKey || null;
    if (state.hoveredForm === next) return;
    state.hoveredForm = next;
    notify('hover_form');
  }

  function setHoveredSpot(spotId) {
    const next = spotId || null;
    if (state.hoveredSpotId === next) return;
    state.hoveredSpotId = next;
    notify('hover_spot');
  }

  /** 一键落纸开折（零「确定」按钮！） */
  function placeAtSpot(spotId, formKey) {
    if (!spotId || !formKey) return false;
    const ch = getChapter();
    const existing = getSlot(spotId);
    const papers = pickSmartPapers({
      chapter: ch,
      spotId,
      formKey,
      preferredColorId: state.preferredColorId,
      paperPouch: getPouch(),
      replacingSlot: existing,
    });
    if (!papers) return false;
    state.hasInteracted = true;
    state.mode = 'idle';
    state.openSpotId = null;
    state.hoveredForm = null;
    state.preferredColorId = null;
    resetHouseDraft();
    state.draggingForm = null;
    state.dragSnapSpotId = null;
    onPlace(ch, spotId, formKey, papers);
    notify('place');
    return true;
  }

  function reclaimSpot(spotId = state.openSpotId) {
    if (!spotId) return false;
    const sl = getSlot(spotId);
    if (!sl || sl.removing) return false;
    state.mode = 'idle';
    state.openSpotId = null;
    state.hoveredForm = null;
    state.preferredColorId = null;
    resetHouseDraft();
    onReclaim(getChapter(), spotId);
    notify('reclaim');
    return true;
  }

  // ---- A/B 实验模式（?ux=drag）直接拖放支持 ----
  function beginDrag(formKey) {
    if (!formInfo(formKey)) return false;
    state.mode = 'dragging';
    state.openSpotId = null;
    state.hoveredForm = null;
    state.preferredColorId = null;
    resetHouseDraft();
    state.draggingForm = formKey;
    state.dragSnapSpotId = null;
    notify('drag_start');
    return true;
  }

  function updateDragSnap(spotId) {
    if (state.mode !== 'dragging') return;
    const next = spotId || null;
    if (state.dragSnapSpotId === next) return;
    state.dragSnapSpotId = next;
    notify('drag_snap');
  }

  function endDrag(commit = true) {
    if (state.mode !== 'dragging') return false;
    const formKey = state.draggingForm;
    const spotId = state.dragSnapSpotId;
    if (commit && formKey && spotId) {
      const ok = placeAtSpot(spotId, formKey);
      if (ok) return true;
    }
    // 无论落纸成功与否，松手后必回 idle，绝不死锁 dragging 状态！
    dismiss();
    return false;
  }

  /** 返回当前应渲染在 3D 书页上的平铺彩纸预演描述（null 表示隐藏） */
  function getPreviewSpec() {
    const ch = getChapter();
    if (state.mode === 'spot_menu' && state.openSpotId) {
      const replacing = getSlot(state.openSpotId);
      const pouch = getPouch();
      if (state.hoveredForm && !(state.pendingHouse && state.hoveredForm === 'house')) {
        const papers = pickSmartPapers({
          chapter: ch, spotId: state.openSpotId, formKey: state.hoveredForm,
          preferredColorId: state.preferredColorId, paperPouch: pouch, replacingSlot: replacing,
        });
        return papers ? { spotId: state.openSpotId, formKey: state.hoveredForm, paperIds: papers, isHover: true } : null;
      }
      if (state.pendingHouse && state.housePaperIds.length === 2) {
        return { spotId: state.openSpotId, formKey: 'house', paperIds: [...state.housePaperIds], isHover: true };
      }
      // 未悬停时：若默认首选项（如双纸小屋）纸张不足，自动回退首个可负担折纸作默认预演
      const options = getSpotFormOptions(ch, state.openSpotId);
      for (const opt of options) {
        const papers = pickSmartPapers({
          chapter: ch, spotId: state.openSpotId, formKey: opt.key,
          preferredColorId: state.preferredColorId, paperPouch: pouch, replacingSlot: replacing,
        });
        if (papers) return { spotId: state.openSpotId, formKey: opt.key, paperIds: papers, isHover: false };
      }
      return null;
    }
    if (state.mode === 'dragging' && state.draggingForm && state.dragSnapSpotId) {
      const papers = pickSmartPapers({
        chapter: ch,
        spotId: state.dragSnapSpotId,
        formKey: state.draggingForm,
        preferredColorId: state.preferredColorId,
        paperPouch: getPouch(),
        replacingSlot: getSlot(state.dragSnapSpotId),
      });
      if (!papers) return null;
      return { spotId: state.dragSnapSpotId, formKey: state.draggingForm, paperIds: papers, isHover: true };
    }
    return null;
  }

  return {
    state,
    openSpot,
    dismiss,
    selectOrConfirmHouse,
    setHouseEditSlot,
    confirmPendingHouse,
    setPreferredColor,
    setHoveredForm,
    setHoveredSpot,
    placeAtSpot,
    reclaimSpot,
    beginDrag,
    updateDragSnap,
    endDrag,
    getPreviewSpec,
  };
}
