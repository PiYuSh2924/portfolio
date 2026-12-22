import { person, disciplines, projects, skills } from './data.js';
import { esc, plural, discName, projectById, skillsFor, evLabel, treeHTML, chipsHTML, discFiltersHTML } from './render.js';

const $ = (sel, root = document) => root.querySelector(sel);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const phoneQuery = window.matchMedia('(max-width: 640px)');

/* ---------- Graph model ----------
   me -> projects -> skills -> disciplines.
   Drawn as a tree: a trunk of projects down the middle, skills branching out to
   both sides, grouped under their discipline. */

const nodes = [];
const byId = new Map();
const edges = [];

function addNode(n) {
  n.adj = [];
  n.x = 0; n.y = 0;
  nodes.push(n);
  byId.set(n.key, n);
  return n;
}
function link(a, b, kind) {
  edges.push({ a, b, kind });
  a.adj.push(b);
  b.adj.push(a);
}


const me = addNode({ key: 'me', type: 'me', label: person.name });
for (const d of disciplines) addNode({ key: 'disc:' + d.id, type: 'disc', id: d.id, label: d.name });
for (const p of projects) {
  link(me, addNode({ key: 'project:' + p.id, type: 'project', id: p.id, label: p.label || p.name, data: p }), 'trunk');
}
for (const s of skills) {
  const n = addNode({
    key: 'skill:' + s.id, type: 'skill', id: s.id, label: s.short || s.name, data: s,
    disc: s.disc, ev: s.everywhere ? 4 : s.projects.length,
  });
  link(byId.get('disc:' + s.disc), n, 'group');
  for (const pid of s.projects) link(byId.get('project:' + pid), n, 'used');
}

// Which side of the trunk each discipline grows on.
const LEFT = ['lang', 'web', 'delivery'];

/* ---------- State ---------- */

const state = {
  view: 'graph',
  discs: new Set(disciplines.map((d) => d.id)),
  showProjects: true,
  showCoursework: true,
  selected: null,
  dist: new Map(),
  wave: Infinity,
  waveMax: 0,
  intro: false,
};

function isVisible(n) {
  if (n.type === 'me') return true;
  if (n.type === 'disc') return state.discs.has(n.id);
  if (n.type === 'skill') return state.discs.has(n.disc) && (state.showCoursework || !n.data.coursework);
  if (n.type === 'project') return state.showProjects && n.adj.some((s) => s.type === 'skill' && isVisible(s));
  return false;
}

// Breadth-first search over visible nodes. The hubs (me and the disciplines) are
// only expanded when the search starts there, so picking a skill lights up the
// work behind it rather than every sibling in its group.
function bfs(from) {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const n = queue.shift();
    if (n !== from && (n.type === 'me' || n.type === 'disc')) continue;
    for (const m of n.adj) {
      if (!dist.has(m) && isVisible(m)) { dist.set(m, dist.get(n) + 1); queue.push(m); }
    }
  }
  return dist;
}

/* ---------- Canvas ---------- */

const canvas = $('#graph');
const stage = $('.map-stage');
const ctx = canvas.getContext('2d');
const cam = { x: 0, y: 0, k: 1 };
let W = 0, H = 0, dpr = 1;
let compact = false;
let colors = {};
let hover = null;
let hitBoxes = [];

const FONT = 'Archivo, "Segoe UI", system-ui, sans-serif';
function fontFor(n) {
  if (n.type === 'me') return [`800 15px ${FONT}`, 15];
  if (n.type === 'disc') return [`700 13.5px ${FONT}`, 13.5];
  if (n.type === 'project') return [`${n === state.selected ? 700 : 600} 12.5px ${FONT}`, 12.5];
  return [`${n === state.selected ? 700 : 500} 12.5px ${FONT}`, 12.5];
}

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(name).trim();
  colors = {
    ink: v('--ink'), muted: v('--muted'), line: v('--line'), surface: v('--surface'),
    frontier: v('--frontier'), visited: v('--visited'), paper: v('--paper'),
  };
}

function measureLabels() {
  for (const n of nodes) {
    ctx.font = fontFor(n)[0];
    n.lw = ctx.measureText(n.label).width;
  }
}

function radius(n) {
  if (n.type === 'me') return 10;
  if (n.type === 'disc') return 7;
  if (n.type === 'project') return n.data.featured ? 8 : 6.5;
  return 3 + 2 * Math.sqrt(n.ev);
}

/* Layout, in screen pixels at zoom 1. Recomputed whenever the size or the
   filters change, which is cheap at this scale. */
let content = { w: 0, h: 0 };

function layout() {
  const visDiscs = disciplines.filter((d) => state.discs.has(d.id));
  const visSkills = (did) => nodes.filter((n) => n.type === 'skill' && n.disc === did && isVisible(n));
  const visProjects = nodes.filter((n) => n.type === 'project' && isVisible(n));
  const sides = compact ? [visDiscs.map((d) => d.id)] : [
    visDiscs.filter((d) => LEFT.includes(d.id)).map((d) => d.id),
    visDiscs.filter((d) => !LEFT.includes(d.id)).map((d) => d.id),
  ];

  // Order skills inside a group and projects along the trunk by the average
  // position of what they connect to, a few rounds, to cut down on crossings.
  const order = new Map();
  visProjects.forEach((p, i) => order.set(p, i));
  const groups = new Map(visDiscs.map((d) => [d.id, visSkills(d.id)]));
  for (let round = 0; round < 4; round++) {
    for (const [, list] of groups) {
      list.sort((a, b) => bary(a) - bary(b));
      list.forEach((s, i) => order.set(s, i));
    }
    let rank = 0;
    for (const side of sides) for (const did of side) for (const s of groups.get(did)) order.set(s, rank++);
    visProjects.sort((a, b) => bary(a) - bary(b));
    visProjects.forEach((p, i) => order.set(p, i));
  }
  function bary(n) {
    const ns = n.adj.filter((m) => (m.type === 'skill' || m.type === 'project') && order.has(m));
    if (!ns.length) return order.get(n) ?? 0;
    return ns.reduce((s, m) => s + order.get(m), 0) / ns.length;
  }

  const sideRows = sides.map((side) => side.reduce((s, did) => s + groups.get(did).length + 1, 0) + Math.max(0, side.length - 1) * 0.6);
  const rows = Math.max(1, ...sideRows);
  const maxLabel = (side) => Math.max(0, ...side.flatMap((did) => [byId.get('disc:' + did), ...groups.get(did)].map((n) => n.lw + radius(n) + 8)));
  const projLabel = Math.max(60, ...visProjects.map((p) => p.lw)) / 2 + 6;

  let rowH, L;
  if (compact) {
    rowH = 22;
    L = Math.max(90, Math.min(170, W - projLabel - maxLabel(sides[0]) - 24));
  } else {
    rowH = Math.max(15, Math.min(25, (H - 70) / (rows + 1.5)));
    const room = (W - maxLabel(sides[0]) - maxLabel(sides[1] || []) - 40) / 2;
    L = Math.max(150, Math.min(360, room));
  }

  const top = rowH * 1.8;
  sides.forEach((side, si) => {
    const x = compact ? L : si === 0 ? -L : L;
    let y = top + (compact ? 0 : (rows - sideRows[si]) * rowH / 2);
    side.forEach((did, gi) => {
      if (gi) y += rowH * 0.6;
      const d = byId.get('disc:' + did);
      d.x = x; d.y = y; d.side = compact || si === 1 ? 1 : -1;
      y += rowH;
      for (const s of groups.get(did)) { s.x = x; s.y = y; s.side = d.side; y += rowH; }
    });
  });

  const span = rows * rowH;
  const gap = visProjects.length > 1 ? Math.min(span / (visProjects.length - 1 || 1), 78) : 0;
  const pTop = top + rowH * 0.6 + (span - gap * (visProjects.length - 1)) / 2;
  visProjects.forEach((p, i) => { p.x = 0; p.y = pTop + i * gap; });
  me.x = 0; me.y = top - rowH * 0.8;

  if (compact) {
    content = { w: W, h: top + rows * rowH + 24 };
  } else {
    content = { w: W, h: H };
  }
  // The camera looks at the middle of the drawing.
  const shown = nodes.filter(isVisible);
  const minY = Math.min(...shown.map((n) => n.y)) - 14;
  const maxY = Math.max(...shown.map((n) => n.y + (n.type === 'project' ? 26 : 10)));
  cam.k = 1;
  cam.y = (minY + maxY) / 2;
  cam.x = compact ? (L + maxLabel(sides[0]) - projLabel) / 2 : (maxLabel(sides[1] || []) - maxLabel(sides[0])) / 2;
  if (compact) content.h = maxY - minY + 16;
  layoutCam = { ...cam };
}
let layoutCam = { x: 0, y: 0, k: 1 };

const toScreen = (n) => [(n.x - cam.x) * cam.k + W / 2, (n.y - cam.y) * cam.k + H / 2];

function setCompact() {
  compact = phoneQuery.matches;
  canvas.style.touchAction = compact ? 'pan-y' : 'none';
}

function resize() {
  setCompact();
  const r = stage.getBoundingClientRect();
  if (!r.width) return;
  W = r.width;
  if (compact) {
    layout();
    H = content.h;
    canvas.style.height = H + 'px';
  } else {
    canvas.style.height = '';
    H = r.height;
    if (!H) return;
    layout();
  }
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  draw();
}

function resetView() {
  Object.assign(cam, layoutCam);
  draw();
}

/* ---------- Drawing ---------- */

function alphaFor(n) {
  if (!state.selected || state.intro) return 1;
  const d = state.dist.get(n);
  if (d === undefined || d > state.wave) return 0.13;
  if (d <= 1) return 1;
  if (d === 2) return 0.55;
  return 0.18;
}

function edgePath(e) {
  const [ax, ay] = toScreen(e.a), [bx, by] = toScreen(e.b);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  if (e.kind === 'used') {
    const mx = (ax + bx) / 2;
    ctx.bezierCurveTo(mx, ay, mx, by, bx, by);
  } else ctx.lineTo(bx, by);
}

let peekSet = null;
let keyboardFocus = false;

function draw() {
  if (!W || !H) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const { wave, selected: sel, intro } = state;
  const reached = (n) => !intro || (state.dist.get(n) ?? 99) <= wave;

  // Hovering previews a node's direct neighbours before anything is clicked.
  const peek = hover && hover !== sel && !intro ? new Set([hover, ...hover.adj.filter(isVisible)]) : null;
  peekSet = peek;

  // Edges
  ctx.lineCap = 'round';
  const strong = [];
  const peeked = [];
  for (const e of edges) {
    if (!isVisible(e.a) || !isVisible(e.b) || !reached(e.a) || !reached(e.b)) continue;
    if (peek && (e.a === hover || e.b === hover) && e.kind !== 'trunk') { peeked.push(e); continue; }
    const da = state.dist.get(e.a), db = state.dist.get(e.b);
    let color = colors.line, width = e.kind === 'group' ? 1.5 : 1, alpha = 1;
    if (e.kind === 'trunk') { color = colors.muted; width = 2.5; alpha = 0.35; }
    else if (e.kind === 'used') alpha = peek && !sel ? 0.35 : 0.8;
    if (sel && !intro) {
      const lit = da !== undefined && db !== undefined && Math.max(da, db) <= wave && Math.abs(da - db) === 1;
      if (lit && Math.min(da, db) === 0) { strong.push(e); continue; }
      if (lit && Math.max(da, db) <= 2 && e.kind !== 'group') { color = colors.visited; alpha = 0.45; }
      else alpha = Math.min(alpha, 0.45);
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    edgePath(e);
    ctx.stroke();
  }
  for (const e of strong) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colors.visited;
    ctx.lineWidth = 2.25;
    edgePath(e);
    ctx.stroke();
  }
  for (const e of peeked) {
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = colors.frontier;
    ctx.lineWidth = 1.75;
    edgePath(e);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Nodes
  const labels = [];
  for (const n of nodes) {
    if (!isVisible(n) || !reached(n)) continue;
    const [x, y] = toScreen(n);
    if (x < -200 || y < -40 || x > W + 200 || y > H + 40) continue;
    const r = radius(n);
    let a = alphaFor(n);
    if (peek) a = peek.has(n) ? Math.max(a, 0.9) : sel ? a : 0.4;
    ctx.globalAlpha = a;
    drawNode(n, x, y, r);

    const d = state.dist.get(n);
    if (d !== undefined && wave !== Infinity && d <= wave && d > wave - 1) {
      const p = wave - d;
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = colors.frontier;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, r + 3 + p * 12, 0, Math.PI * 2); ctx.stroke();
    }
    if (n === sel) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.frontier; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2); ctx.stroke();
      if (keyboardFocus && document.activeElement === canvas) {
        // The keyboard focus ring: a second, dashed ring outside the selection.
        ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
    } else if (n === hover) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke();
    }
    labels.push({ n, x, y, r, a });
  }
  ctx.globalAlpha = 1;
  drawLabels(labels);
}

function drawNode(n, x, y, r) {
  if (n.type === 'me') {
    ctx.fillStyle = colors.frontier;
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (n.type === 'disc') {
    ctx.fillStyle = colors.surface;
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (n.type === 'project') {
    ctx.fillStyle = colors.visited;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    ctx.fill();
    if (n.data.contributed) {
      ctx.fillStyle = colors.surface;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (n.data.coursework && !n.ev) {
    ctx.fillStyle = colors.surface;
    ctx.strokeStyle = colors.muted; ctx.lineWidth = 1.5;
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = colors.ink;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (n.data.coursework) {
      ctx.strokeStyle = colors.muted; ctx.lineWidth = 1.5; ctx.setLineDash([2.5, 2.5]);
      ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
  }
}

function labelPriority(n) {
  if (n === state.selected || n === hover) return 0;
  const d = state.dist.get(n);
  if (state.selected && !state.intro && d === 1) return 1;
  if (peekSet && peekSet.has(n)) return 1;
  if (n.type === 'me' || n.type === 'disc') return 2;
  if (n.type === 'project') return n.data.featured ? 3 : 4;
  return 5 + (5 - Math.min(n.ev, 5)) * 0.1;
}

function drawLabels(list) {
  list.sort((a, b) => labelPriority(a.n) - labelPriority(b.n));
  const placed = [];
  hitBoxes = [];
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const l of list) {
    const n = l.n;
    const [font, size] = fontFor(n);
    ctx.font = font;
    const w = ctx.measureText(n.label).width;
    let tx, ty = l.y;
    if (n.type === 'project') { tx = l.x - w / 2; ty = l.y + l.r + 9; }
    else if (n.type === 'me') { tx = l.x + l.r + 8; }
    else if (n.side === -1) { tx = l.x - l.r - 7 - w; }
    else { tx = l.x + l.r + 7; }
    const box = { x0: tx - 2, y0: ty - size / 2 - 1, x1: tx + w + 2, y1: ty + size / 2 + 1, n };
    if (labelPriority(n) > 0 && placed.some((p) => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0)) continue;
    placed.push(box);
    hitBoxes.push(box);
    if (l.a < 0.2) continue;
    ctx.globalAlpha = Math.max(l.a, 0.35);
    if (n.type === 'project') {
      // Project names sit on the trunk where the curves cross, so they get a solid backing.
      ctx.fillStyle = colors.surface;
      ctx.beginPath();
      ctx.roundRect(tx - 5, ty - size / 2 - 3, w + 10, size + 6, 4);
      ctx.fill();
    } else {
      ctx.lineWidth = 4;
      ctx.strokeStyle = colors.surface;
      ctx.strokeText(n.label, tx, ty);
    }
    ctx.fillStyle = n.type === 'skill' && n.data.coursework && !n.ev ? colors.muted : colors.ink;
    ctx.fillText(n.label, tx, ty);
  }
  ctx.globalAlpha = 1;
}

/* ---------- The search wave ---------- */

let raf = 0;
function runWave(from, intro) {
  state.dist = bfs(from);
  state.intro = intro;
  state.waveMax = Math.max(...state.dist.values()) + 1;
  cancelAnimationFrame(raf);
  if (reduceMotion.matches) { state.wave = Infinity; state.intro = false; draw(); return; }
  const speed = intro ? 2.2 : 4;
  const start = performance.now();
  state.wave = 0;
  const tick = (now) => {
    state.wave = ((now - start) / 1000) * speed;
    if (state.wave >= state.waveMax) {
      state.wave = Infinity;
      state.intro = false;
      draw();
      return;
    }
    draw();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

/* ---------- Pointer and keyboard ---------- */

function pick(px, py) {
  const slop = matchMedia('(pointer: coarse)').matches ? 12 : 6;
  let best = null, bestD = Infinity;
  for (const n of nodes) {
    if (!isVisible(n)) continue;
    const [x, y] = toScreen(n);
    const d = Math.hypot(px - x, py - y);
    if (d < radius(n) + slop && d < bestD) { best = n; bestD = d; }
  }
  if (best) return best;
  const box = hitBoxes.find((b) => px >= b.x0 - 3 && px <= b.x1 + 3 && py >= b.y0 - 3 && py <= b.y1 + 3);
  return box ? box.n : null;
}

const pointers = new Map();
let drag = null;
let pinch = null;

canvas.addEventListener('pointerdown', (e) => {
  keyboardFocus = false;
  pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (compact) { drag = { x: e.offsetX, y: e.offsetY, moved: false }; return; }
  canvas.setPointerCapture(e.pointerId);
  if (pointers.size === 1) drag = { x: e.offsetX, y: e.offsetY, cx: cam.x, cy: cam.y, moved: false };
  if (pointers.size === 2) {
    const [p, q] = [...pointers.values()];
    pinch = { d: Math.hypot(p.x - q.x, p.y - q.y), k: cam.k };
    drag = null;
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (pinch && pointers.size === 2) {
    const [p, q] = [...pointers.values()];
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    zoomAt((p.x + q.x) / 2, (p.y + q.y) / 2, (pinch.k * d) / pinch.d / cam.k);
    return;
  }
  if (drag) {
    const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; if (!compact) canvas.classList.add('dragging'); }
    if (drag.moved && !compact) {
      cam.x = drag.cx - dx / cam.k;
      cam.y = drag.cy - dy / cam.k;
      draw();
    }
    return;
  }
  const h = pick(e.offsetX, e.offsetY);
  if (h !== hover) {
    hover = h;
    canvas.classList.toggle('over-node', !!h);
    draw();
  }
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (drag && !drag.moved && e.type === 'pointerup') {
    const n = pick(e.offsetX, e.offsetY);
    if (n) select(n, { push: true });
    else if (state.selected) select(null, { push: true });
  }
  if (pointers.size === 0) drag = null;
  canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', () => { if (hover) { hover = null; canvas.classList.remove('over-node'); draw(); } });

function zoomAt(px, py, factor) {
  const k = Math.min(3, Math.max(0.4, cam.k * factor));
  const wx = (px - W / 2) / cam.k + cam.x;
  const wy = (py - H / 2) / cam.k + cam.y;
  cam.k = k;
  cam.x = wx - (px - W / 2) / k;
  cam.y = wy - (py - H / 2) / k;
  draw();
}

canvas.addEventListener('wheel', (e) => {
  if (compact) return;
  e.preventDefault();
  zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0015));
}, { passive: false });

// Keyboard: arrows pan, + and - zoom, 0 resets, Escape clears. N and P step
// through the nodes so the graph can be explored without a pointer.
const order = () => nodes.filter(isVisible).sort((a, b) => a.y - b.y || a.x - b.x);
canvas.addEventListener('keydown', (e) => {
  const step = 60 / cam.k;
  const pan = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (pan && !compact) { e.preventDefault(); cam.x += pan[0]; cam.y += pan[1]; draw(); return; }
  if ((e.key === '+' || e.key === '=') && !compact) { e.preventDefault(); zoomAt(W / 2, H / 2, 1.25); return; }
  if (e.key === '-' && !compact) { e.preventDefault(); zoomAt(W / 2, H / 2, 0.8); return; }
  if (e.key === '0') { e.preventDefault(); resetView(); return; }
  if (e.key === 'Escape') { select(null, { push: true }); return; }
  if (e.key === 'n' || e.key === 'p' || e.key === 'Enter') {
    e.preventDefault();
    keyboardFocus = true;
    const list = order();
    const i = list.indexOf(state.selected);
    const next = e.key === 'p' ? list[(i - 1 + list.length) % list.length] : list[(i + 1) % list.length];
    select(next, { push: true, center: true });
  }
});

canvas.addEventListener('focus', () => { if (state.selected) draw(); });
canvas.addEventListener('blur', () => { if (state.selected) draw(); });

document.querySelectorAll('.graph-tools button').forEach((b) => {
  b.addEventListener('click', () => {
    const z = b.dataset.zoom;
    if (z === 'in') zoomAt(W / 2, H / 2, 1.3);
    else if (z === 'out') zoomAt(W / 2, H / 2, 1 / 1.3);
    else resetView();
  });
});

/* ---------- Selection, hash links and the inspector ---------- */

const inspector = $('#inspector');
const emptyInspector = inspector.innerHTML;
const statusEl = $('#graph-status');

// The empty details panel explains whichever view is showing.
function emptyFor(view) {
  if (view === 'tree') return `<div class="inspector-empty"><h3>How to read it</h3>
    <p>Each discipline lists its skills. Under every skill are the projects that used it, so you can check the work behind each one.</p>
    <p>Select a skill to see where it connects, or a project name to read about it.</p></div>`;
  if (view === 'evidence') return `<div class="inspector-empty"><h3>How to read it</h3>
    <p>Skills are sorted by how much work is behind them. Each square is one project that used the skill.</p>
    <p>Select a skill to see where I used it, or a square to jump to that project on the map.</p></div>`;
  return emptyInspector;
}

function announce(n) {
  if (!n) { statusEl.textContent = 'Selection cleared.'; return; }
  let text = n.label;
  if (n.type === 'skill') text = `${n.data.name}, skill in ${discName[n.disc]}. ${evidenceText(n.data)}`;
  else if (n.type === 'project') text = `${n.data.name}, project. Uses ${plural(skillsFor(n.id).length, 'skill')}.`;
  else if (n.type === 'disc') text = `${n.label}, discipline.`;
  else text = `${person.name}. Every project starts here.`;
  statusEl.textContent = text;
}

// On a phone the map scrolls with the page, so bring the picked dot into view
// above the details sheet.
function revealOnPhone(n) {
  if (!compact || state.view !== 'graph' || !n) return;
  const rect = canvas.getBoundingClientRect();
  const [, y] = toScreen(n);
  const top = window.scrollY + rect.top + y - window.innerHeight * 0.28;
  window.scrollTo({ top, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
}
const mapEl = $('#map');

function hashFor(n) {
  if (!n) return '';
  if (n.type === 'skill') return '#skill=' + n.id;
  if (n.type === 'project') return '#project=' + n.id;
  if (n.type === 'disc') return '#discipline=' + n.id;
  return '#me';
}

function nodeFromHash(hash) {
  const m = /^#(skill|project|discipline)=([\w-]+)$/.exec(hash);
  if (m) return byId.get((m[1] === 'discipline' ? 'disc' : m[1]) + ':' + m[2]) || null;
  if (hash === '#me') return me;
  return null;
}

function select(n, { push = false, center = false } = {}) {
  if (n && !isVisible(n)) {
    if (n.type === 'skill') { state.discs.add(n.disc); if (n.data.coursework) state.showCoursework = true; }
    if (n.type === 'disc') state.discs.add(n.id);
    if (n.type === 'project') { state.showProjects = true; }
    filtersChanged(true);
  }
  state.selected = n;
  if (push) history.replaceState(null, '', hashFor(n) || location.pathname + location.search);
  mapEl.classList.toggle('has-selection', !!n);
  if (n) {
    runWave(n, false);
    if (center && W && !compact) {
      const [x, y] = toScreen(n);
      if (x < 60 || y < 30 || x > W - 60 || y > H - 30) { cam.x = n.x; cam.y = n.y; draw(); }
    }
    if (center) revealOnPhone(n);
  } else {
    cancelAnimationFrame(raf);
    state.dist = new Map();
    state.wave = Infinity;
    state.intro = false;
    draw();
  }
  renderInspector();
  markSelectedRows();
  if (push || center) announce(n);
}


function evidenceText(s) {
  if (s.everywhere) return 'Used in every repository.';
  if (s.coursework && s.projects.length) return `Learned in coursework, and used in ${plural(s.projects.length, 'project')} here.`;
  if (s.coursework) return 'Learned in coursework. No project here uses it yet.';
  return `Used in ${plural(s.projects.length, 'project')}.`;
}

function renderInspector() {
  const n = state.selected;
  if (!n) { inspector.innerHTML = emptyFor(state.view); return; }
  let html = '';
  if (n.type === 'skill') {
    const s = n.data;
    const related = new Map();
    for (const pid of s.projects) for (const o of skillsFor(pid)) if (o.id !== s.id) related.set(o.id, (related.get(o.id) || 0) + 1);
    const top = [...related.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    html = `<p class="kind">Skill in <a href="#discipline=${s.disc}">${esc(discName[s.disc])}</a></p>
      <h3>${esc(s.name)}</h3>
      <p class="evidence">${evidenceText(s)}</p>
      ${s.projects.length ? `<h4>Where I used it</h4><ul class="links">${s.projects.map((id) => {
        const p = projectById[id];
        return `<li><a href="#project=${id}">${esc(p.name)}<small>${p.live ? 'live' : 'code'}</small></a></li>`;
      }).join('')}</ul>` : ''}
      ${top.length ? `<h4>Used alongside</h4><ul class="links">${top.map(([id]) => {
        const o = skills.find((x) => x.id === id);
        return `<li><a href="#skill=${id}">${esc(o.name)}<small>${esc(discName[o.disc])}</small></a></li>`;
      }).join('')}</ul>` : ''}`;
  } else if (n.type === 'project') {
    const p = n.data;
    const used = skillsFor(p.id);
    html = `<p class="kind">${p.contributed ? 'Project I contributed to' : p.featured ? 'Featured project' : 'Project'}</p>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.short)}</p>
      <p class="hero-links">
        <a class="btn btn-solid" href="#project-${p.id}">Read more</a>
        ${p.live ? `<a class="btn" href="${p.live}">Open live</a>` : ''}
        <a class="btn" href="${p.code}">Code</a>
      </p>
      <h4>${plural(used.length, 'skill')} used</h4>
      <ul class="links">${used.map((s) => `<li><a href="#skill=${s.id}">${esc(s.name)}<small>${esc(discName[s.disc])}</small></a></li>`).join('')}</ul>`;
  } else if (n.type === 'disc') {
    const list = skills.filter((s) => s.disc === n.id).sort((a, b) => b.projects.length - a.projects.length);
    html = `<p class="kind">Discipline</p>
      <h3>${esc(n.label)}</h3>
      <p class="evidence">${plural(list.length, 'skill')}, most used first.</p>
      <ul class="links">${list.map((s) => `<li><a href="#skill=${s.id}">${esc(s.name)}<small>${s.everywhere ? 'everywhere' : s.coursework && !s.projects.length ? 'coursework' : plural(s.projects.length, 'project')}</small></a></li>`).join('')}</ul>`;
  } else {
    html = `<p class="kind">Where every search starts</p>
      <h3>${esc(person.name)}</h3>
      <p>${plural(skills.length, 'skill')} in ${disciplines.length} disciplines, linked to ${plural(projects.length, 'project')}.</p>
      <ul class="links">${projects.map((p) => `<li><a href="#project=${p.id}">${esc(p.name)}<small>${p.live ? 'live' : 'code'}</small></a></li>`).join('')}</ul>`;
  }
  inspector.innerHTML = `<button type="button" class="inspector-close" id="clear-sel" aria-label="Clear selection">&times;</button>` + html;
  $('#clear-sel').addEventListener('click', () => select(null, { push: true }));
}

function applyHash(scroll) {
  const n = nodeFromHash(location.hash);
  if (!n) return false;
  select(n, { center: true });
  if (scroll && (!compact || state.view !== 'graph')) {
    const r = mapEl.getBoundingClientRect();
    if (r.bottom < 80 || r.top > window.innerHeight * 0.6) mapEl.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }
  return true;
}

function showProjectTarget() {
  const m = /^#project-([\w-]+)$/.exec(location.hash);
  document.querySelectorAll('.is-target').forEach((el) => el.classList.remove('is-target'));
  if (!m) return;
  const el = document.getElementById('project-' + m[1]);
  if (!el) return;
  el.classList.add('is-target');
  const det = el.querySelector('details');
  if (det) det.open = true;
}

window.addEventListener('hashchange', () => {
  if (!applyHash(true)) showProjectTarget();
});

/* ---------- Filters ---------- */

const discWrap = $('#disc-filters');
if (!discWrap.children.length) discWrap.innerHTML = discFiltersHTML();

function syncFilters() {
  discWrap.querySelectorAll('[data-disc]').forEach((b) => b.setAttribute('aria-pressed', String(state.discs.has(b.dataset.disc))));
  $('#toggle-projects').setAttribute('aria-pressed', String(state.showProjects));
  $('#toggle-coursework').setAttribute('aria-pressed', String(state.showCoursework));
}

function filtersChanged(quiet) {
  syncFilters();
  resize();
  renderTree();
  renderEvidence();
  if (quiet) return;
  if (state.selected && !isVisible(state.selected)) select(null, { push: true });
  else if (state.selected) { state.dist = bfs(state.selected); draw(); }
}

discWrap.addEventListener('click', (e) => {
  const b = e.target.closest('[data-disc]');
  if (!b) return;
  const id = b.dataset.disc;
  if (state.discs.has(id)) state.discs.delete(id); else state.discs.add(id);
  filtersChanged();
});
$('#toggle-projects').addEventListener('click', () => { state.showProjects = !state.showProjects; filtersChanged(); });
$('#toggle-coursework').addEventListener('click', () => { state.showCoursework = !state.showCoursework; filtersChanged(); });

const findInput = $('#find');
$('#find-list').innerHTML = [...skills.map((s) => s.name), ...projects.map((p) => p.name), ...disciplines.map((d) => d.name)]
  .map((t) => `<option value="${esc(t)}">`).join('');

function findNode(q) {
  q = q.trim().toLowerCase();
  if (!q) return null;
  const all = nodes.filter((n) => n.type !== 'me');
  const names = (n) => [n.label, n.data?.name || n.label].map((s) => s.toLowerCase());
  return all.find((n) => names(n).includes(q))
    || all.find((n) => names(n).some((s) => s.startsWith(q)))
    || all.find((n) => names(n).some((s) => s.includes(q)))
    || null;
}
function runFind() {
  const n = findNode(findInput.value);
  if (n) { findInput.setCustomValidity(''); select(n, { push: true, center: true }); }
  return n;
}
findInput.addEventListener('change', runFind);
findInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (!runFind()) {
    findInput.setCustomValidity('Nothing matches that. Try a language, a library or a project name.');
    findInput.reportValidity();
  }
});
findInput.addEventListener('input', () => findInput.setCustomValidity(''));

/* ---------- Tree and evidence views ---------- */

const treeView = $('#view-tree');
const evView = $('#view-evidence');

function renderTree() {
  treeView.innerHTML = treeHTML(state);
  markSelectedRows();
}

function renderEvidence() {
  const score = (s) => (s.everywhere ? 99 : s.projects.length);
  const list = skills.filter((s) => isVisible(byId.get('skill:' + s.id)))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  evView.innerHTML = `<p class="ev-note">No self-ratings. Each square is a project on this page that used the skill, so a longer row means more shipped work behind it. Dashed squares are coursework.</p>
    <ul class="ev-list">${list.map((s) => `
      <li class="ev-row" data-key="skill:${s.id}">
        <a class="ev-name" href="#skill=${s.id}">${esc(s.name)}</a>
        <span class="ev-cells">${s.projects.map((id) => `<a href="#project=${id}" title="${esc(projectById[id].name)}" aria-label="${esc(projectById[id].name)}"></a>`).join('')}${s.coursework ? '<span class="ev-course" aria-hidden="true"></span>' : ''}<span class="ev-text">${evLabel(s)}</span></span>
      </li>`).join('')}</ul>`;
  markSelectedRows();
}

function markSelectedRows() {
  const key = state.selected?.key;
  document.querySelectorAll('[data-key]').forEach((el) => el.classList.toggle('is-selected', el.dataset.key === key));
}


/* ---------- View tabs ---------- */

const tabs = [...document.querySelectorAll('.views [role="tab"]')];
function setView(view, focus) {
  state.view = view;
  mapEl.dataset.view = view;
  for (const t of tabs) {
    const on = t.dataset.view === view;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    if (on && focus) t.focus();
  }
  if (!state.selected) renderInspector();
  if (view === 'graph') resize();
  else {
    const row = (view === 'tree' ? treeView : evView).querySelector('.is-selected');
    if (row) row.scrollIntoView({ block: 'nearest' });
  }
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => setView(t.dataset.view));
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); setView(tabs[(i + d + tabs.length) % tabs.length].dataset.view, true); }
  });
});

/* ---------- Skill chips on the project write-ups ---------- */

document.querySelectorAll('[data-skills-for]').forEach((ul) => {
  ul.innerHTML = chipsHTML(ul.dataset.skillsFor);
});

$('#map-count').textContent = `${skills.length} skills, ${projects.length} projects`;

/* ---------- Theme ---------- */

const themeBtn = $('.theme-toggle');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light');
function themeChanged() {
  readColors();
  themeBtn.setAttribute('aria-label', `Switch to ${currentTheme() === 'dark' ? 'light' : 'dark'} theme`);
  draw();
}
themeBtn.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
  themeChanged();
});
systemDark.addEventListener('change', themeChanged);

/* ---------- Start ---------- */

readColors();
themeChanged();
measureLabels();
renderTree();
renderEvidence();
new ResizeObserver(() => resize()).observe(stage);
phoneQuery.addEventListener('change', resize);
resize();

if (!applyHash(true)) {
  showProjectTarget();
  runWave(me, true);
}

if (document.fonts) document.fonts.ready.then(() => { measureLabels(); resize(); });
