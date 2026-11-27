'use strict';
/* =====================================================================
   Quiz Bank — app logic
   Question files (data/<SUBJ>/weekNN.js) call QB.add({...}).
   ===================================================================== */

/* ---------- question registry ---------- */
window.QB = {
  packs: {},      // "DPP|3" -> { subject, week, title, questions }
  errors: [],
  ids: new Set(),
  add(pack) {
    const file = (document.currentScript && document.currentScript.getAttribute('src') || '?').split('?')[0];
    try {
      if (!pack || typeof pack !== 'object') throw new Error('QB.add() needs an object');
      const subj = (window.SUBJECTS || []).find(s => s.code === pack.subject);
      if (!subj) throw new Error('unknown subject "' + pack.subject + '"');
      if (!Number.isInteger(pack.week) || pack.week < 1 || pack.week > subj.weeks) throw new Error('bad week ' + pack.week);
      if (!Array.isArray(pack.questions)) throw new Error('"questions" must be an array');
      const m = file.match(/data\/([^/]+)\/week(\d+)\.js$/);
      if (m && (m[1] !== pack.subject || +m[2] !== pack.week))
        throw new Error('file name says ' + m[1] + ' week ' + (+m[2]) + ' but contents say ' + pack.subject + ' week ' + pack.week);
      const good = [];
      pack.questions.forEach((q, i) => {
        const err = QB.check(q);
        if (err) { QB.errors.push(file + ' — question #' + (i + 1) + (q && q.id ? ' (' + q.id + ')' : '') + ': ' + err); return; }
        if (QB.ids.has(q.id)) { QB.errors.push(file + ' — duplicate id ' + q.id + ' (skipped)'); return; }
        QB.ids.add(q.id);
        q.type = q.type || 'mcq';
        q._subject = pack.subject; q._week = pack.week;
        good.push(q);
      });
      QB.packs[pack.subject + '|' + pack.week] = { subject: pack.subject, week: pack.week, title: pack.title || '', questions: good };
    } catch (e) { QB.errors.push(file + ': ' + e.message); }
  },
  check(q) {
    if (!q || typeof q !== 'object') return 'not an object';
    if (typeof q.id !== 'string' || !q.id) return 'missing "id"';
    if (q.source !== 'course' && q.source !== 'agent') return '"source" must be "course" or "agent"';
    if (typeof q.q !== 'string' || !q.q.trim()) return 'missing "q" (question text)';
    if (typeof q.explanation !== 'string' || !q.explanation.trim()) return 'missing "explanation"';
    const type = q.type || 'mcq';
    const nOpt = Array.isArray(q.options) ? q.options.length : 0;
    const okIdx = a => Number.isInteger(a) && a >= 0 && a < nOpt;
    if (type === 'mcq') {
      if (nOpt < 2) return 'mcq needs at least 2 "options"';
      if (!okIdx(q.answer)) return 'mcq "answer" must be a 0-based option index';
    } else if (type === 'msq') {
      if (nOpt < 2) return 'msq needs at least 2 "options"';
      if (!Array.isArray(q.answer) || !q.answer.length || !q.answer.every(okIdx)) return 'msq "answer" must be an array of 0-based option indexes';
    } else if (type === 'nat') {
      if (typeof q.answer !== 'number') return 'nat "answer" must be a number';
      if (q.tolerance !== undefined && typeof q.tolerance !== 'number') return '"tolerance" must be a number';
    } else return 'unknown type "' + type + '" (use mcq, msq or nat)';
    if (q.optionNotes !== undefined && (!Array.isArray(q.optionNotes) || q.optionNotes.length !== nOpt)) return '"optionNotes" must have one entry per option';
    return null;
  }
};

window.renderMath = function (el) {
  if (!el || !window.renderMathInElement) return;
  try {
    renderMathInElement(el, { delimiters: [
      { left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }
    ], throwOnError: false });
  } catch (e) { /* ignore */ }
};

(function () {
  const app = document.getElementById('app');
  const top = document.getElementById('top');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const LETTERS = 'ABCDEFGHIJ';
  const SUBJ = window.SUBJECTS || [];
  const FALLBACK_COLORS = ['#0EA5E9', '#8B5CF6', '#F97316', '#EC4899', '#10B981', '#6366F1'];
  SUBJ.forEach((s, i) => { s.color = s.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length]; });
  const subj = code => SUBJ.find(s => s.code === code);

  /* ---------- icons (Lucide-style, inline SVG) ---------- */
  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    cards: '<rect x="3" y="5" width="14" height="16" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    play: '<path d="m6 3 14 9-14 9z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    sparkles: '<path d="M9.94 14.06 8 20l-1.94-5.94L0 12l6.06-1.94L8 4l1.94 6.06L16 12z" transform="translate(2 -1) scale(.9)"/><path d="M19 3v4"/><path d="M21 5h-4"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
  };
  const icon = (n, cls = '') => '<svg class="i ' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>';

  /* ---------- saved state (this device; Back up / Restore moves it) ---------- */
  function load(key, def) { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; } }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage full/blocked */ } }
  const P = load('qb.progress', {});   // id -> { n, c, last, t, box, due }
  const S = load('qb.stars', {});      // id -> 1
  const N = load('qb.notes', {});      // id -> text
  const A = load('qb.activity', {});   // 'YYYY-MM-DD' -> { n, c }
  const G = Object.assign({ xp: 0, goal: 20, badges: {}, bestStreak: 0, bestCombo: 0 }, load('qb.game', {}));
  let MOCKS = load('qb.mocks', []);   // past mock results, newest first
  const prefs = Object.assign({ source: 'all', show: 'all', order: 'seq', mode: 'list',
    mock: { subject: SUBJ[0] && SUBJ[0].code, weeks: [], n: 20, time: 1.5, source: 'all', pick: 'random' } }, load('qb.prefs', {}));
  delete prefs.shuffle;
  const savePrefs = () => save('qb.prefs', prefs);
  const saveGame = () => save('qb.game', G);

  /* ---------- dates ---------- */
  const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  const dayKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const endOfToday = () => addDays(startOfDay(), 1) - 1;
  function streak() {
    let t = startOfDay(), n = 0;
    if (!A[dayKey(t)]) t = addDays(t, -1);
    while (A[dayKey(t)]) { n++; t = addDays(t, -1); }
    return n;
  }
  const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
  const fmtDate = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  /* ---------- spaced repetition (Leitner boxes) ---------- */
  const INTERVAL = [1, 1, 3, 7, 16, 35];   // days until next review for box 0..5
  const dueAt = r => r.due || addDays(startOfDay(r.t || Date.now()), r.last ? 3 : 1);
  const isDue = q => { const r = P[q.id]; return !!r && dueAt(r) <= endOfToday(); };
  const isWrong = q => !!P[q.id] && !P[q.id].last;

  /* ---------- XP, levels, badges ---------- */
  const RANKS = ['Beginner', 'Learner', 'Explorer', 'Scholar', 'Analyst', 'Expert', 'Master', 'Grandmaster', 'Legend'];
  function level(xp) {
    let lv = 1, need = 100, acc = 0;
    while (xp >= acc + need) { acc += need; lv++; need = Math.round(need * 1.2); }
    return { lv, into: xp - acc, need, rank: RANKS[Math.min(RANKS.length - 1, Math.floor((lv - 1) / 3))] };
  }
  function totals() {
    let n = 0, c = 0, goalDays = 0;
    Object.values(A).forEach(d => { n += d.n; c += d.c; if (d.n >= G.goal) goalDays++; });
    return { n, c, goalDays };
  }
  const BADGES = [
    { id: 'first', name: 'First step', desc: 'Answer your first question', icon: 'play', test: s => s.n >= 1 },
    { id: 'c50', name: 'Half century', desc: '50 correct answers', icon: 'checkCircle', test: s => s.c >= 50 },
    { id: 'c250', name: 'Sharp mind', desc: '250 correct answers', icon: 'zap', test: s => s.c >= 250 },
    { id: 'c1000', name: 'Thousand club', desc: '1000 correct answers', icon: 'trophy', test: s => s.c >= 1000 },
    { id: 's3', name: 'On fire', desc: '3-day streak', icon: 'flame', test: () => G.bestStreak >= 3 },
    { id: 's7', name: 'Week warrior', desc: '7-day streak', icon: 'flame', test: () => G.bestStreak >= 7 },
    { id: 's30', name: 'Unstoppable', desc: '30-day streak', icon: 'flame', test: () => G.bestStreak >= 30 },
    { id: 'goal', name: 'Goal getter', desc: 'Hit your daily goal', icon: 'target', test: s => s.goalDays >= 1 },
    { id: 'combo10', name: 'Combo x10', desc: '10 correct in a row', icon: 'sparkles', test: () => G.bestCombo >= 10 },
    { id: 'mock', name: 'Test taker', desc: 'Finish a mock test', icon: 'clock', test: () => MOCKS.length >= 1 },
    { id: 'mock90', name: 'Topper', desc: '90%+ in a 20+ question mock', icon: 'award', test: () => MOCKS.some(m => m.n >= 20 && m.right / m.n >= .9) },
    { id: 'all', name: 'All-rounder', desc: 'Practise every subject', icon: 'layers', test: () => new Set(Object.keys(P).map(id => qIndex.get(id)).filter(Boolean).map(q => q._subject)).size >= SUBJ.length }
  ];
  function checkBadges() {
    const s = totals();
    BADGES.forEach(b => {
      if (!G.badges[b.id] && b.test(s)) {
        G.badges[b.id] = Date.now(); saveGame();
        setTimeout(() => { toast(icon('award') + 'Badge unlocked: ' + b.name, 'gold'); confetti(90); }, 700);
      }
    });
  }

  let combo = 0;
  // Save one answer: progress, spaced repetition, activity, XP. Returns XP gained.
  function record(q, correct, quiet) {
    const r = P[q.id] || { n: 0, c: 0, box: 0 };
    r.n++; if (correct) r.c++; r.last = correct; r.t = Date.now();
    r.box = correct ? Math.min((r.box || 0) + 1, 5) : 0;
    r.due = addDays(startOfDay(), INTERVAL[r.box]);
    P[q.id] = r; save('qb.progress', P);
    const k = dayKey(); const before = A[k] ? A[k].n : 0;
    A[k] = A[k] || { n: 0, c: 0 }; A[k].n++; if (correct) A[k].c++; save('qb.activity', A);
    const gain = correct ? 10 : 2;
    const lvBefore = level(G.xp).lv;
    G.xp += gain;
    G.bestStreak = Math.max(G.bestStreak, streak());
    if (correct) { combo++; G.bestCombo = Math.max(G.bestCombo, combo); } else combo = 0;
    saveGame();
    if (!quiet) {
      if (correct && (combo === 3 || combo === 5 || combo % 10 === 0)) toast(icon('flame') + combo + ' in a row!', 'fire');
      if (before < G.goal && A[k].n >= G.goal) { setTimeout(() => { toast(icon('target') + 'Daily goal reached!', 'green'); confetti(); }, 300); }
      const lv = level(G.xp);
      if (lv.lv > lvBefore) setTimeout(() => { toast(icon('zap') + 'Level ' + lv.lv + ' · ' + lv.rank, 'gold'); confetti(80); }, 500);
      checkBadges();
    }
    return gain;
  }

  /* ---------- toasts, confetti, rings ---------- */
  function toast(html, kind) {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = html;
    $('#toasts').appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('in')));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 350); }, 2600);
  }
  function confetti(count) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
    const dpr = window.devicePixelRatio || 1, W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr, ctx = c.getContext('2d');
    const cols = ['#4F46E5', '#A855F7', '#F97316', '#16A34A', '#EC4899', '#0EA5E9', '#FACC15'];
    const ps = Array.from({ length: count || 140 }, () => ({
      x: W / 2 + (Math.random() - .5) * W * .25, y: H * .4,
      vx: (Math.random() - .5) * W * .02, vy: -(Math.random() * H * .022 + H * .008),
      s: (Math.random() * 6 + 5) * dpr, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .35
    }));
    let f = 0;
    (function tick() {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.vy += H * .0007; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = Math.max(0, 1 - f / 150);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      });
      if (++f < 150) requestAnimationFrame(tick); else c.remove();
    })();
  }
  function ring(frac, size, stroke, color, label, cls) {
    const r = (size - stroke) / 2, C = 2 * Math.PI * r, h = size / 2;
    return '<svg class="ring ' + (cls || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + h + '" cy="' + h + '" r="' + r + '" stroke="var(--track)" stroke-width="' + stroke + '" fill="none"/>' +
      '<circle cx="' + h + '" cy="' + h + '" r="' + r + '" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" fill="none" ' +
      'stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + (C * (1 - Math.max(0, Math.min(1, frac)))).toFixed(2) + '" transform="rotate(-90 ' + h + ' ' + h + ')"/>' +
      (label != null ? '<text x="50%" y="50%" dominant-baseline="central" text-anchor="middle">' + label + '</text>' : '') + '</svg>';
  }
  const accClass = p => p >= .75 ? 'hi' : p >= .5 ? 'mid' : 'lo';

  /* ---------- load question files ---------- */
  const qIndex = new Map();
  function loadScript(src) {
    return new Promise(res => {
      const s = document.createElement('script');
      s.src = src + (location.protocol.startsWith('http') ? '?v=' + Date.now() : '');
      s.onload = () => res(true);
      s.onerror = () => { s.remove(); res(false); };
      document.body.appendChild(s);
    });
  }
  function loadAll() {
    const jobs = [];
    SUBJ.forEach(s => {
      for (let w = 1; w <= s.weeks; w++) {
        const file = 'data/' + s.code + '/week' + pad(w) + '.js';
        jobs.push(loadScript(file).then(ok => {
          if (ok && !QB.packs[s.code + '|' + w] && !QB.errors.some(e => e.startsWith(file)))
            QB.errors.push(file + ': loaded but QB.add() never ran — probably a syntax error. Run: python validate.py');
        }));
      }
    });
    return Promise.all(jobs).then(() => { allQs().forEach(q => qIndex.set(q.id, q)); });
  }
  const weekQs = (code, w) => { const p = QB.packs[code + '|' + w]; return p ? p.questions : []; };
  function subjectQs(code) { const s = subj(code); let o = []; for (let w = 1; w <= s.weeks; w++) o = o.concat(weekQs(code, w)); return o; }
  const allQs = () => SUBJ.flatMap(s => subjectQs(s.code));
  function stats(qs) {
    let done = 0, right = 0;
    qs.forEach(q => { const r = P[q.id]; if (r) { done++; if (r.last) right++; } });
    return { total: qs.length, done, right };
  }
  const warnings = () => QB.errors.length ? '<div class="warn"><b>Some questions were skipped:</b>\n' + QB.errors.map(esc).join('\n') + '</div>' : '';
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- top bar ---------- */
  function setTop(o) {
    o = o || {};
    const left = o.back
      ? '<a class="nav-btn back" href="' + o.back[0] + '">' + icon('chevL') + '<span>' + esc(o.back[1]) + '</span></a>'
      : '<a class="brand" href="#/"><img src="icon-180.png" alt=""><span>Quiz Bank</span></a>';
    const right = (o.extra || '') +
      (o.noSearch ? '' : '<a class="nav-btn icon-only" href="#/search" aria-label="Search">' + icon('search') + '</a>') +
      (o.back ? '<a class="nav-btn" href="#/" aria-label="Home">' + icon('home') + '<span class="lbl-wide">Home</span></a>'
        : '<a class="nav-btn" href="#/stats">' + icon('chart') + '<span class="lbl-wide">Progress</span></a>');
    top.innerHTML = '<div class="top-in">' + left + (o.title ? '<span class="top-title">' + esc(o.title) + '</span>' : '') + '<div class="top-right">' + right + '</div></div>';
  }
  addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 4), { passive: true });

  /* =====================================================================
     PAGES
     ===================================================================== */
  const cur = { kind: null };   // current page state

  function greeting() { const h = new Date().getHours(); return h < 5 ? 'Burning the midnight oil' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }

  /* ---------- home ---------- */
  function viewHome() {
    setTop();
    const all = allQs(), tot = totals(), st = streak(), today = (A[dayKey()] || { n: 0 }).n, lv = level(G.xp);
    const due = all.filter(isDue).length, wrong = all.filter(isWrong).length, starred = all.filter(q => S[q.id]).length;
    const notes = all.filter(q => N[q.id]).length;
    let h = '<div class="hello"><div class="eyebrow">' + greeting() + '</div><h1>' + (today ? 'Keep the momentum going' : 'Ready to practise?') + '</h1></div>';
    h += '<div class="kpis">' +
      '<div class="card kpi"><div class="kicon k-fire' + (st ? '' : ' cold') + '">' + icon('flame') + '</div><div class="kbody"><b>' + st + ' day' + (st === 1 ? '' : 's') + '</b><span>' + (st && !today ? 'Practise today to keep it' : 'Current streak') + '</span></div></div>' +
      '<div class="card kpi">' + ring(today / G.goal, 48, 6, today >= G.goal ? 'var(--ok)' : 'var(--primary)', Math.min(today, 999)) + '<div class="kbody"><b>' + today + ' / ' + G.goal + '</b><span>Today\'s goal</span></div></div>' +
      '<div class="card kpi"><div class="kicon k-xp">' + icon('zap') + '</div><div class="kbody"><b>Level ' + lv.lv + '</b><span>' + lv.rank + ' · ' + G.xp + ' XP</span><div class="pbar"><i style="width:' + Math.round(100 * lv.into / lv.need) + '%"></i></div></div></div>' +
      '<div class="card kpi"><div class="kicon k-acc">' + icon('target') + '</div><div class="kbody"><b>' + (tot.n ? Math.round(100 * tot.c / tot.n) + '%' : '—') + '</b><span>Accuracy · ' + tot.n + ' answered</span></div></div></div>';
    const firstSubj = SUBJ.find(s => subjectQs(s.code).length);
    h += !tot.n && firstSubj
      ? '<a class="cta" href="#/' + firstSubj.code + '"><div class="cicon">' + icon('play') + '</div><div><b>Start your first quiz</b><span>Answer questions, earn XP and build a daily streak.</span></div><span class="go">Let\'s go' + icon('chevR') + '</span></a>'
      : due
      ?'<a class="cta" href="#/review/due"><div class="cicon">' + icon('repeat') + '</div><div><b>Daily review</b><span>' + due + ' question' + (due === 1 ? '' : 's') + ' due — spaced repetition keeps them fresh</span></div><span class="go">Start' + icon('chevR') + '</span></a>'
      : '<a class="cta done" href="' + (prefs.last || '#/' + (SUBJ[0] && SUBJ[0].code)) + '"><div class="cicon">' + icon('checkCircle') + '</div><div><b>All caught up</b><span>No reviews due. Learn something new today.</span></div><span class="go">Practise' + icon('chevR') + '</span></a>';
    if (prefs.last && prefs.lastLabel) h += '<a class="card resume" href="' + esc(prefs.last) + '"><div class="ricon">' + icon('play') + '</div><div><small>Continue where you left off</small><b>' + esc(prefs.lastLabel) + '</b></div>' + icon('chevR', 'chev') + '</a>';
    h += '<h2>Subjects</h2><div class="sgrid">' + SUBJ.map(s => {
      const qs = subjectQs(s.code), sst = stats(qs), frac = qs.length ? sst.done / qs.length : 0;
      return '<a class="card scard" style="--c:' + s.color + '" href="#/' + s.code + '"><div class="scard-top"><span class="code-badge">' + s.code + '</span>' +
        ring(frac, 46, 5, s.color, Math.round(frac * 100) + '%') + '</div><div class="sname">' + esc(s.name) + '</div>' +
        '<div class="smeta">' + (qs.length ? qs.length + ' questions · ' + sst.done + ' done' + (sst.done ? ' · ' + Math.round(100 * sst.right / sst.done) + '% right' : '') : 'No questions yet') + '</div>' +
        '<div class="pbar" style="--c:' + s.color + '"><i style="width:' + Math.round(frac * 100) + '%"></i></div></a>';
    }).join('') + '</div>';
    const tool = (href, ic, color, title, sub) => '<a class="card tool" href="' + href + '" style="--c:' + color + '"><div class="ticon">' + icon(ic) + '</div><div><b>' + title + '</b><span>' + sub + '</span></div></a>';
    h += '<h2>Practice tools</h2><div class="tools">' +
      tool('#/mock', 'clock', '#4F46E5', 'Mock test', 'Timed, exam-style') +
      tool('#/review/wrong', 'xCircle', '#DC2626', 'Mistakes', wrong ? wrong + ' to fix' : 'None yet') +
      tool('#/review/starred', 'star', '#F59E0B', 'Starred', starred + ' saved') +
      tool('#/review/notes', 'pencil', '#0D9488', 'My notes', notes + ' note' + (notes === 1 ? '' : 's')) +
      tool('#/search', 'search', '#0EA5E9', 'Search', 'Find any question') +
      tool('#/stats', 'trophy', '#A855F7', 'Progress', 'Stats & badges') + '</div>';
    h += '<div class="foot"><span>Progress is saved on this device.</span><span class="spacer"></span>' +
      '<button class="btn sm" data-act="export">' + icon('download') + 'Back up</button><button class="btn sm" data-act="import">' + icon('upload') + 'Restore</button></div>' + warnings();
    app.innerHTML = h;
  }

  /* ---------- subject ---------- */
  function viewSubject(code) {
    const s = subj(code), all = subjectQs(code), st = stats(all);
    setTop({ back: ['#/', 'Home'] });
    let h = '<section class="card hero" style="--c:' + s.color + '"><span class="code-badge">' + s.code + '</span><h1>' + esc(s.name) + '</h1>' +
      '<div class="hero-stats"><div><b>' + all.length + '</b><span>questions</span></div><div><b>' + (all.length ? Math.round(100 * st.done / all.length) : 0) + '%</b><span>attempted</span></div>' +
      '<div><b>' + (st.done ? Math.round(100 * st.right / st.done) + '%' : '—') + '</b><span>accuracy</span></div><div><b>' + all.filter(isDue).length + '</b><span>due for review</span></div></div>' +
      '<div class="hero-actions"><a class="btn primary" href="#/' + code + '/all">' + icon('play') + 'Practise all</a>' +
      '<a class="btn" href="#/mock/' + code + '">' + icon('clock') + 'Mock test</a><a class="btn" href="#/' + code + '/topics">' + icon('book') + 'By topic</a></div></section>';
    h += '<h2>Weeks</h2><div class="weeks">';
    for (let w = 1; w <= s.weeks; w++) {
      const p = QB.packs[code + '|' + w], qs = weekQs(code, w), ws = stats(qs);
      const frac = qs.length ? ws.done / qs.length : 0;
      h += '<a class="card week' + (qs.length ? '' : ' empty') + '" style="--c:' + s.color + '" href="#/' + code + '/' + w + '"><div class="wnum">' + w + '</div>' +
        '<div class="winfo"><b>Week ' + w + '</b><small>' + (p && p.title ? esc(p.title) : qs.length ? '&nbsp;' : 'No questions yet') + '</small>' +
        (qs.length ? '<div class="pbar"><i style="width:' + Math.round(frac * 100) + '%"></i></div>' : '') + '</div>' +
        (qs.length ? '<div class="wstat"><b>' + qs.length + '</b> Qs<br>' + (ws.done ? '<span class="acc ' + accClass(ws.right / ws.done) + '">' + Math.round(100 * ws.right / ws.done) + '% right</span>' : 'Not started') + '</div>' + icon('chevR', 'chev') : '') + '</a>';
    }
    app.innerHTML = h + '</div>' + warnings();
  }

  /* ---------- topics ---------- */
  function viewTopics(code) {
    const s = subj(code), groups = {};
    setTop({ back: ['#/' + code, code] });
    subjectQs(code).forEach(q => { const t = q.topic || 'Untagged'; (groups[t] = groups[t] || []).push(q); });
    const rows = Object.keys(groups).map(t => ({ t, st: stats(groups[t]) }));
    rows.sort((a, b) => (a.st.done ? a.st.right / a.st.done : 2) - (b.st.done ? b.st.right / b.st.done : 2) || a.t.localeCompare(b.t));
    app.innerHTML = '<div class="page-head"><span class="code-badge" style="--c:' + s.color + '">' + code + '</span><h1>Topics</h1><p class="sub">Weakest first — fix these before the exam. Untried topics are at the bottom.</p></div>' +
      (rows.length ? '<div class="card rows">' + rows.map(r => {
        const acc = r.st.done ? r.st.right / r.st.done : null;
        return '<a class="r" href="#/' + code + '/topic/' + encodeURIComponent(r.t) + '"><div class="rmain"><b>' + esc(r.t) + '</b><small>' + r.st.total + ' question' + (r.st.total === 1 ? '' : 's') + ' · ' + r.st.done + ' attempted</small>' +
          '<div class="pbar" style="--c:' + (acc == null ? 'var(--muted)' : acc >= .75 ? 'var(--ok)' : acc >= .5 ? 'var(--warn)' : 'var(--bad)') + '"><i style="width:' + (acc == null ? 0 : Math.round(acc * 100)) + '%"></i></div></div>' +
          '<span class="rval ' + (acc == null ? 'muted' : 'acc ' + accClass(acc)) + '">' + (acc == null ? 'New' : Math.round(acc * 100) + '%') + '</span>' + icon('chevR', 'chev') + '</a>';
      }).join('') + '</div>' : emptyState('book', 'No questions yet', 'Questions for ' + code + ' will appear here once added.', ''));
  }

  function emptyState(ic, title, text, action) {
    return '<div class="card empty-state"><div class="big-icon">' + icon(ic) + '</div><h3>' + title + '</h3><p>' + text + '</p>' + (action || '') + '</div>';
  }

  /* ---------- practice (week / all / topic / review) ---------- */
  function poolFor(parts) {
    const [a, b, c] = parts;
    if (a === 'review') {
      const all = allQs();
      if (b === 'due') return { title: 'Daily review', sub: 'Questions due today. Get them right and they come back later; miss them and they come back tomorrow.', back: ['#/', 'Home'], mixed: 'subject', qs: all.filter(isDue).sort((x, y) => dueAt(P[x.id]) - dueAt(P[y.id])), icon: 'repeat' };
      if (b === 'starred') return { title: 'Starred', sub: 'Questions you saved with the star.', back: ['#/', 'Home'], mixed: 'subject', qs: all.filter(q => S[q.id]), icon: 'star' };
      if (b === 'notes') return { title: 'My notes', sub: 'Questions you wrote notes on.', back: ['#/', 'Home'], mixed: 'subject', qs: all.filter(q => N[q.id]), icon: 'pencil' };
      return { title: 'Mistakes', sub: 'Questions you got wrong last time. Get one right and it leaves this list.', back: ['#/', 'Home'], mixed: 'subject', qs: all.filter(isWrong), icon: 'xCircle' };
    }
    const s = subj(a);
    if (b === 'all') return { title: 'All weeks', subject: s, back: ['#/' + a, a], mixed: 'week', qs: subjectQs(a) };
    if (b === 'topic') {
      const t = decodeURIComponent(c || '');
      return { title: t, subject: s, back: ['#/' + a + '/topics', 'Topics'], mixed: 'week', qs: subjectQs(a).filter(q => (q.topic || 'Untagged') === t) };
    }
    const w = parseInt(b, 10), p = QB.packs[a + '|' + w];
    return { title: 'Week ' + w + (p && p.title ? ' · ' + p.title : ''), subject: s, back: ['#/' + a, a], mixed: '', qs: weekQs(a, w) };
  }

  function chipGroup(key, label, opts, val, attr) {
    return '<div><div class="cg-label">' + label + '</div><div class="chips">' + opts.map(o =>
      '<button class="chip-btn' + (val === o[0] ? ' on' : '') + '" ' + (attr || 'data-pref') + '="' + key + '" data-val="' + o[0] + '"' + (o[2] ? ' disabled' : '') + '>' + o[1] + '</button>').join('') + '</div></div>';
  }

  function viewPractice(pool) {
    setTop({ back: pool.back, title: pool.subject ? pool.subject.code + ' · ' + pool.title : pool.title });
    Object.assign(cur, { kind: 'practice', pool });
    prefs.last = location.hash; prefs.lastLabel = (pool.subject ? pool.subject.code + ' · ' : '') + pool.title; savePrefs();
    app.innerHTML = '<div class="page-head">' + (pool.subject ? '<span class="code-badge" style="--c:' + pool.subject.color + '">' + pool.subject.code + '</span>' : '') +
      '<h1>' + esc(pool.title) + '</h1>' + (pool.sub ? '<p class="sub">' + pool.sub + '</p>' : '') + '</div>' +
      '<div class="toolbar"><div class="seg"><button data-mode="list">' + icon('list') + '<span>List</span></button><button data-mode="focus">' + icon('cards') + '<span>One by one</span></button></div>' +
      '<button class="btn sm" data-act="filters">' + icon('filter') + 'Filters<span class="badge-count" id="fcount" hidden></span></button>' +
      '<span class="spacer"></span><span class="score-pill" id="score"></span></div>' +
      '<div class="card sheet" id="fpanel" hidden>' +
      chipGroup('source', 'Source', [['all', 'All'], ['course', 'Course'], ['agent', 'Agent']], prefs.source) +
      chipGroup('show', 'Show', [['all', 'All'], ['new', 'Not attempted'], ['wrong', 'Mistakes'], ['starred', 'Starred']], prefs.show) +
      chipGroup('order', 'Order', [['seq', 'In order'], ['shuffle', 'Shuffled']], prefs.order) +
      '<div><button class="btn sm danger" data-act="reset">' + icon('trash') + 'Reset progress for these questions</button></div></div>' +
      '<div id="qlist"></div>';
    newRun();
  }

  function newRun() {
    let qs = cur.pool.qs.filter(q =>
      (prefs.source === 'all' || q.source === prefs.source) &&
      (prefs.show === 'all' || (prefs.show === 'new' ? !P[q.id] : prefs.show === 'wrong' ? isWrong(q) : S[q.id])));
    if (prefs.order === 'shuffle') qs = shuffle(qs);
    cur.run = qs; cur.state = {}; cur.idx = 0;
    renderPractice();
  }

  function renderPractice() {
    $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === prefs.mode));
    const nf = (prefs.source !== 'all') + (prefs.show !== 'all') + (prefs.order !== 'seq');
    const fc = $('#fcount'); fc.hidden = !nf; fc.textContent = nf;
    const list = $('#qlist');
    if (!cur.run.length) {
      list.innerHTML = cur.pool.qs.length
        ? emptyState('filter', 'Nothing matches', 'No questions match your filters.', '<button class="btn soft" data-act="clear-filters">Clear filters</button>')
        : cur.pool.icon === 'repeat'
          ? emptyState('checkCircle', 'All caught up!', 'No questions are due for review today.', '<a class="btn primary" href="#/">Back to home</a>')
          : emptyState(cur.pool.icon || 'book', 'Nothing here yet', cur.pool.icon ? 'This list fills up as you practise.' : 'Questions for this week haven\'t been added yet.', '<a class="btn soft" href="' + cur.pool.back[0] + '">Go back</a>');
    } else if (prefs.mode === 'focus') return renderFocus();
    else {
      list.innerHTML = cur.run.map((q, i) => cardHTML(q, i + 1)).join('');
      $$('.q', list).forEach(restore);
      renderMath(list);
    }
    updateScore();
  }

  function renderFocus() {
    const list = $('#qlist'), n = cur.run.length;
    if (cur.idx >= n) return renderSummary();
    const q = cur.run[cur.idx];
    list.innerHTML = '<div class="fnav"><span>' + (cur.idx + 1) + ' / ' + n + '</span><div class="pbar"><i style="width:' + Math.round(100 * (cur.idx + 1) / n) + '%"></i></div></div>' +
      cardHTML(q, cur.idx + 1) +
      '<div class="fbtns"><button class="btn" data-act="prev"' + (cur.idx ? '' : ' disabled') + '>' + icon('chevL') + 'Previous</button>' +
      '<button class="btn primary" data-act="next">' + (cur.idx === n - 1 ? 'Finish' + icon('check') : 'Next' + icon('chevR')) + '</button></div>' +
      '<p class="kbd-hint"><kbd>A</kbd>–<kbd>D</kbd> answer · <kbd>Enter</kbd> check / next · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>S</kbd> star</p>';
    restore($('.q', list));
    renderMath(list);
    updateScore();
  }

  function renderSummary() {
    const st = Object.values(cur.state), answered = st.filter(s => s.correct !== null);
    const right = answered.filter(s => s.correct).length, wrong = answered.length - right;
    const pct = answered.length ? right / answered.length : 0;
    const msg = !answered.length ? 'Session finished' : pct >= .9 ? 'Outstanding!' : pct >= .75 ? 'Great work!' : pct >= .5 ? 'Good effort' : 'Keep going — you\'re learning';
    $('#qlist').innerHTML = '<div class="card summary">' + ring(pct, 130, 12, pct >= .75 ? 'var(--ok)' : pct >= .5 ? 'var(--warn)' : 'var(--bad)', answered.length ? Math.round(pct * 100) + '%' : '—', 'big') +
      '<h3>' + msg + '</h3><p>' + right + ' of ' + answered.length + ' correct' + (cur.run.length - st.length ? ' · ' + (cur.run.length - st.length) + ' skipped' : '') + '</p>' +
      '<div class="actions">' + (wrong ? '<button class="btn primary" data-act="redo-wrong">' + icon('rotate') + 'Retry the ' + wrong + ' I missed</button>' : '') +
      '<button class="btn" data-act="restart">' + icon('repeat') + 'Start over</button><a class="btn" href="' + cur.pool.back[0] + '">' + icon('check') + 'Done</a></div></div>';
    if (answered.length >= 5 && pct >= .8) confetti();
    updateScore();
  }

  function cardHTML(q, n, exam) {
    const r = P[q.id], meta = [];
    if (q.topic) meta.push(esc(q.topic));
    const mixed = cur.pool && cur.pool.mixed;
    if (mixed === 'subject') meta.push(q._subject + ' · Week ' + q._week); else if (mixed === 'week') meta.push('Week ' + q._week);
    let h = '<article class="q" data-id="' + esc(q.id) + '" data-n="' + n + '"><header class="qhead">' +
      '<span class="qnum">' + (!exam && r ? '<span class="dot ' + (r.last ? 'ok' : 'bad') + '" title="Last attempt: ' + (r.last ? 'correct' : 'wrong') + '"></span>' : '') + 'Q' + n + '</span>' +
      '<span class="chip src-' + q.source + '">' + (q.source === 'course' ? icon('book') + 'Course' : icon('sparkles') + 'Agent') + '</span>' +
      (q.type === 'msq' ? '<span class="chip">Multiple answers</span>' : q.type === 'nat' ? '<span class="chip">Numerical</span>' : '') +
      (q.difficulty ? '<span class="chip diff-' + esc(q.difficulty) + '">' + esc(cap(q.difficulty)) + '</span>' : '') +
      '<span class="qmeta">' + meta.join(' · ') + '</span>' +
      (exam ? '' : '<button class="icon-btn star' + (S[q.id] ? ' on' : '') + '" data-act="star" aria-label="Star">' + icon('star', S[q.id] ? 'fill' : '') + '</button>') +
      '</header><div class="qtext">' + q.q + '</div>';
    if (q.type === 'nat') {
      h += '<div class="nat-row"><input class="nat" type="text" inputmode="decimal" placeholder="Type your answer" autocomplete="off">' +
        (exam ? '' : '<button class="btn primary" data-act="check">' + icon('check') + 'Check</button>') + '</div>';
    } else {
      h += '<div class="opts">' + q.options.map((o, i) => '<button class="opt" data-i="' + i + '"><span class="key">' + LETTERS[i] + '</span><span class="otext">' + o + '</span><span class="omark"></span></button>').join('') + '</div>';
      if (q.type === 'msq') h += '<div class="check-row"><span class="hint-text">Select all that apply</span>' + (exam ? '' : '<button class="btn primary" data-act="check">' + icon('check') + 'Check answer</button>') + '</div>';
    }
    if (exam) return h + '</article>';
    const note = N[q.id] || '';
    return h + '<div class="feedback" hidden></div><div class="expl" hidden></div>' +
      '<div class="note"' + (note ? '' : ' hidden') + '><textarea rows="2" placeholder="Write a note for yourself…">' + esc(note) + '</textarea></div>' +
      '<footer class="qfoot"><button class="btn ghost sm" data-act="reveal">' + icon('eye') + 'Show answer</button>' +
      '<button class="btn ghost sm" data-act="note">' + icon('pencil') + (note ? 'Note' : 'Add note') + '</button><span class="spacer"></span>' +
      '<button class="btn ghost sm" data-act="retry" hidden>' + icon('rotate') + 'Try again</button></footer></article>';
  }

  function answerText(q) {
    if (q.type === 'nat') return String(q.answer) + (q.tolerance ? ' (± ' + q.tolerance + ')' : '');
    if (q.type === 'msq') return q.answer.slice().sort().map(i => LETTERS[i]).join(', ');
    return LETTERS[q.answer];
  }
  const PRAISE = ['Correct!', 'Nice one!', 'Spot on!', 'Exactly right!', 'Nailed it!', 'Well done!'];

  function restore(card) { const st = cur.state[card.dataset.id]; if (st) paint(card, qIndex.get(card.dataset.id), st, false); }

  function paint(card, q, st, animate) {
    card.classList.add('locked');
    if (q.type === 'nat') {
      const inp = $('.nat', card); if (st.value !== undefined) inp.value = st.value; inp.disabled = true;
      if (st.correct !== null) inp.classList.add(st.correct ? 'ok' : 'bad');
    } else {
      const right = q.type === 'msq' ? q.answer : [q.answer];
      $$('.opt', card).forEach(b => {
        const i = +b.dataset.i;
        b.classList.remove('sel');
        if (right.includes(i)) { b.classList.add('ok'); $('.omark', b).innerHTML = icon('checkCircle'); if (animate && st.correct && st.chosen && st.chosen.includes(i)) b.classList.add('pop'); }
        else if (st.chosen && st.chosen.includes(i)) { b.classList.add('bad'); $('.omark', b).innerHTML = icon('xCircle'); }
      });
    }
    if (animate && st.correct === false) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
    const fb = $('.feedback', card);
    fb.hidden = false;
    fb.innerHTML = st.correct === true
      ? '<div class="fb ok">' + icon('checkCircle') + '<div><b>' + (st.praise || 'Correct!') + '</b></div>' + (animate && st.xp ? '<span class="xp-pop">+' + st.xp + ' XP</span>' : '') + '</div>'
      : st.correct === false
        ? '<div class="fb bad">' + icon('xCircle') + '<div><b>Not quite</b><span>Correct answer: ' + answerText(q) + '</span></div>' + (animate && st.xp ? '<span class="xp-pop">+' + st.xp + ' XP</span>' : '') + '</div>'
        : '<div class="fb info">' + icon(st.skipped ? 'flag' : 'eye') + '<div><b>' + (st.skipped ? 'Not answered' : 'Answer') + '</b><span>Correct answer: ' + answerText(q) + '</span></div></div>';
    let ex = '<div class="expl-title">' + icon('book') + 'Explanation</div><div>' + q.explanation + '</div>';
    if (q.optionNotes) ex += '<ul>' + q.optionNotes.map((t, i) => t ? '<li><b>' + LETTERS[i] + '.</b> ' + t + '</li>' : '').join('') + '</ul>';
    const exEl = $('.expl', card); exEl.innerHTML = ex; exEl.hidden = false;
    $$('[data-act=check],[data-act=reveal]', card).forEach(b => b.hidden = true);
    $('[data-act=retry]', card).hidden = false;
    renderMath(card);
  }

  function grade(card, q, st) {
    if (st.correct !== null) {
      st.xp = record(q, st.correct);
      if (st.correct) st.praise = PRAISE[Math.random() * PRAISE.length | 0];
    }
    cur.state[q.id] = st;
    paint(card, q, st, true);
    updateScore();
  }

  function updateScore() {
    const el = $('#score'); if (!el) return;
    const st = Object.values(cur.state).filter(s => s.correct !== null), right = st.filter(s => s.correct).length;
    el.innerHTML = st.length ? icon('checkCircle') + right + ' / ' + st.length + (combo >= 3 ? ' <span class="fire">' + icon('flame') + combo + '</span>' : '') : cur.run.length + ' question' + (cur.run.length === 1 ? '' : 's');
  }

  function go(d) {
    if (cur.kind === 'exam') return examGo(cur.exam.idx + d);
    if (cur.kind !== 'practice' || prefs.mode !== 'focus' || !cur.run.length) return;
    const n = Math.max(0, Math.min(cur.run.length, cur.idx + d));
    if (n === cur.idx) return;
    cur.idx = n; renderFocus(); scrollTo({ top: 0 });
  }

  /* ---------- mock test: setup ---------- */
  function mockPool(cfg) {
    let qs = subjectQs(cfg.subject);
    if (cfg.weeks.length) qs = qs.filter(q => cfg.weeks.includes(q._week));
    if (cfg.source !== 'all') qs = qs.filter(q => q.source === cfg.source);
    return qs;
  }
  function viewMockSetup(code) {
    setTop({ back: code ? ['#/' + code, code] : ['#/', 'Home'] });
    const cfg = prefs.mock;
    if (code && subj(code) && cfg.subject !== code) { cfg.subject = code; cfg.weeks = []; savePrefs(); }
    if (!subj(cfg.subject)) cfg.subject = SUBJ[0].code;
    const s = subj(cfg.subject), avail = mockPool(cfg).length, n = Math.min(cfg.n, avail);
    const live = load('qb.exam', null);
    let h = '<div class="page-head"><h1>Mock test</h1><p class="sub">Exam conditions: a timer, a question palette, and no answers until you submit.</p></div>';
    if (live) {
      const answered = live.ids.filter(id => hasAns(live.ans[id])).length;
      h += '<div class="card banner"><div class="bicon">' + icon('clock') + '</div><div><b>Test in progress</b><span>' + esc(live.title) + ' · ' + answered + ' of ' + live.ids.length + ' answered</span></div><span class="spacer"></span>' +
        '<button class="btn sm" data-act="mock-discard">' + icon('trash') + 'Discard</button><a class="btn sm primary" href="#/mock/run">' + icon('play') + 'Resume</a></div>';
    }
    const weekOpts = [['all', 'All weeks']];
    for (let w = 1; w <= s.weeks; w++) weekOpts.push([String(w), 'Week ' + w, !weekQs(s.code, w).length]);
    h += '<div class="card form">' +
      chipGroup('subject', 'Subject', SUBJ.map(x => [x.code, x.code]), cfg.subject, 'data-mock') +
      '<div><div class="cg-label">Weeks</div><div class="chips">' + weekOpts.map(o => '<button class="chip-btn' + ((o[0] === 'all' ? !cfg.weeks.length : cfg.weeks.includes(+o[0])) ? ' on' : '') + '" data-mock="weeks" data-val="' + o[0] + '"' + (o[2] ? ' disabled' : '') + '>' + o[1] + '</button>').join('') + '</div></div>' +
      chipGroup('n', 'Questions', [['10', '10'], ['20', '20'], ['30', '30'], ['50', '50']], String(cfg.n), 'data-mock') +
      chipGroup('time', 'Time limit', [['0', 'No timer'], ['1', '1 min / question'], ['1.5', '1.5 min / question'], ['2', '2 min / question']], String(cfg.time), 'data-mock') +
      chipGroup('source', 'Questions from', [['all', 'All'], ['course', 'Course only'], ['agent', 'Agent only']], cfg.source, 'data-mock') +
      chipGroup('pick', 'Pick', [['random', 'Random'], ['smart', 'Unseen & mistakes first']], cfg.pick, 'data-mock') +
      '<div class="form-foot"><div class="summary-line"><b>' + n + '</b> questions' + (cfg.time > 0 && n ? ' · <b>' + fmtTime(n * cfg.time * 60) + '</b>' : '') + ' · ' + avail + ' available</div>' +
      '<button class="btn primary lg" data-act="mock-start"' + (n ? '' : ' disabled') + '>' + icon('play') + 'Start test</button></div></div>';
    if (MOCKS.length) {
      h += '<h2>Past tests <span class="count">' + MOCKS.length + '</span></h2><div class="card rows">' + MOCKS.slice(0, 15).map(m => {
        const p = m.right / m.n;
        return '<div class="r"><div class="rmain"><b>' + esc(m.title) + '</b><small>' + fmtDate(m.date) + ' · ' + m.n + ' questions · ' + fmtTime(m.secs) + '</small></div><span class="rval acc ' + accClass(p) + '">' + m.right + '/' + m.n + ' · ' + Math.round(p * 100) + '%</span></div>';
      }).join('') + '</div>';
    }
    app.innerHTML = h;
  }
  const hasAns = a => !!a && ((a.chosen && a.chosen.length) || (a.value != null && String(a.value).trim() !== ''));

  function startMock() {
    const cfg = prefs.mock;
    let qs = mockPool(cfg);
    if (cfg.pick === 'smart') {
      const rank = q => !P[q.id] ? 0 : isWrong(q) ? 1 : 2;
      qs = shuffle(qs).sort((a, b) => rank(a) - rank(b));
    } else qs = shuffle(qs);
    qs = qs.slice(0, cfg.n);
    if (!qs.length) return;
    const weeksLabel = cfg.weeks.length ? (cfg.weeks.length === 1 ? ' · Week ' + cfg.weeks[0] : ' · ' + cfg.weeks.length + ' weeks') : '';
    const ex = { title: cfg.subject + weeksLabel + ' mock', subject: cfg.subject, ids: qs.map(q => q.id), ans: {}, flags: {}, idx: 0, start: Date.now(), dur: cfg.time > 0 ? Math.round(qs.length * cfg.time * 60) : 0 };
    save('qb.exam', ex);
    location.hash = '#/mock/run';
  }

  /* ---------- mock test: running ---------- */
  let timerId = null;
  const stopTimer = () => { if (timerId) clearInterval(timerId); timerId = null; };
  function viewExam() {
    const ex = load('qb.exam', null);
    if (!ex) { location.replace('#/mock'); return; }
    ex.ids = ex.ids.filter(id => qIndex.has(id));
    Object.assign(cur, { kind: 'exam', exam: ex, pool: { mixed: 'week' } });
    setTop({ back: ['#/mock', 'Pause'], noSearch: true });
    app.innerHTML = '<div class="card exam-bar"><div><div class="ex-title">' + esc(ex.title) + '</div><div class="ex-sub" id="exProg"></div></div>' +
      '<div class="timer" id="timer">' + icon('clock') + '<span></span></div><button class="btn primary" data-act="submit">Submit</button></div>' +
      '<div id="exq"></div>' +
      '<div class="exam-nav"><button class="btn" data-act="ex-prev">' + icon('chevL') + 'Previous</button>' +
      '<button class="btn ghost" data-act="ex-clear">Clear</button><button class="btn" data-act="ex-flag" id="flagBtn">' + icon('flag') + 'Flag</button>' +
      '<span class="grow"></span><button class="btn primary" data-act="ex-next" id="nextBtn">Next' + icon('chevR') + '</button></div>' +
      '<div class="card palette"><div class="pal-head"><b>Question palette</b><div class="legend"><span><i class="answered"></i>Answered</span><span><i class="flagged"></i>Flagged</span><span><i class="unanswered"></i>Not answered</span></div></div><div class="pal-grid" id="pal"></div></div>';
    renderExamQ();
    stopTimer(); tickTimer(); timerId = setInterval(tickTimer, 1000);
  }
  function tickTimer() {
    const ex = cur.exam, el = $('#timer'); if (!ex || !el) return stopTimer();
    const elapsed = (Date.now() - ex.start) / 1000;
    if (ex.dur) {
      const left = ex.dur - elapsed;
      $('span', el).textContent = fmtTime(left);
      el.classList.toggle('low', left < 60);
      if (left <= 0) { stopTimer(); toast(icon('clock') + 'Time\'s up!'); submitExam(); }
    } else $('span', el).textContent = fmtTime(elapsed);
  }
  function renderExamQ() {
    const ex = cur.exam, q = qIndex.get(ex.ids[ex.idx]), box = $('#exq');
    box.innerHTML = cardHTML(q, ex.idx + 1, true);
    const a = ex.ans[q.id];
    if (a) {
      if (q.type === 'nat') $('.nat', box).value = a.value || '';
      else (a.chosen || []).forEach(i => { const b = $$('.opt', box)[i]; if (b) b.classList.add('sel'); });
    }
    renderMath(box);
    const nat = $('.nat', box);
    if (nat) nat.addEventListener('input', () => { ex.ans[q.id] = { value: nat.value }; saveExam(); renderPalette(); });
    $('#flagBtn').classList.toggle('flagged', !!ex.flags[q.id]);
    $('#flagBtn').innerHTML = icon('flag') + (ex.flags[q.id] ? 'Flagged' : 'Flag');
    $('#nextBtn').innerHTML = ex.idx === ex.ids.length - 1 ? 'Review' + icon('chevR') : 'Next' + icon('chevR');
    $('[data-act=ex-prev]').disabled = ex.idx === 0;
    renderPalette();
  }
  function renderPalette() {
    const ex = cur.exam;
    $('#pal').innerHTML = ex.ids.map((id, i) => '<button class="pal' + (ex.flags[id] ? ' flagged' : hasAns(ex.ans[id]) ? ' answered' : '') + (i === ex.idx ? ' current' : '') + '" data-act="ex-go" data-i="' + i + '">' + (i + 1) + '</button>').join('');
    const answered = ex.ids.filter(id => hasAns(ex.ans[id])).length;
    $('#exProg').textContent = 'Question ' + (ex.idx + 1) + ' of ' + ex.ids.length + ' · ' + answered + ' answered';
  }
  const saveExam = () => save('qb.exam', cur.exam);
  function examGo(i) {
    const ex = cur.exam;
    if (i >= ex.ids.length) { $('.palette').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    i = Math.max(0, i);
    if (i === ex.idx) return;
    ex.idx = i; saveExam(); renderExamQ(); scrollTo({ top: 0 });
  }
  function submitExam(confirmFirst) {
    const ex = cur.exam;
    const unanswered = ex.ids.filter(id => !hasAns(ex.ans[id])).length;
    if (confirmFirst && !confirm('Submit the test?' + (unanswered ? '\n' + unanswered + ' question' + (unanswered === 1 ? ' is' : 's are') + ' not answered.' : ''))) return;
    stopTimer();
    let right = 0, wrong = 0; const topics = {};
    ex.ids.forEach(id => {
      const q = qIndex.get(id), a = ex.ans[id];
      const t = q.topic || 'Untagged'; topics[t] = topics[t] || { n: 0, r: 0 }; topics[t].n++;
      if (!hasAns(a)) return;
      let ok;
      if (q.type === 'nat') { const v = parseFloat(String(a.value).replace(',', '.')); ok = !isNaN(v) && Math.abs(v - q.answer) <= (q.tolerance || 1e-9); }
      else { const ch = a.chosen.slice().sort(), want = (q.type === 'msq' ? q.answer : [q.answer]).slice().sort(); ok = ch.length === want.length && ch.every((v, i) => v === want[i]); }
      a.correct = ok;
      if (ok) { right++; topics[t].r++; } else wrong++;
      record(q, ok, true);
    });
    const secs = Math.min((Date.now() - ex.start) / 1000, ex.dur || Infinity);
    const res = { date: Date.now(), title: ex.title, subject: ex.subject, n: ex.ids.length, right, wrong, skipped: ex.ids.length - right - wrong, secs, topics };
    MOCKS.unshift(res); MOCKS = MOCKS.slice(0, 100); save('qb.mocks', MOCKS);
    save('qb.examLast', { ids: ex.ids, ans: ex.ans, res, celebrated: false });
    localStorage.removeItem('qb.exam');
    checkBadges();
    cur.exam = null;
    location.hash = '#/mock/result';
  }

  /* ---------- mock test: result ---------- */
  function viewResult() {
    const L = load('qb.examLast', null);
    if (!L) { location.replace('#/mock'); return; }
    const r = L.res, pct = r.right / r.n;
    setTop({ back: ['#/mock', 'Mock test'] });
    const msg = pct >= .9 ? 'Outstanding!' : pct >= .75 ? 'Great work!' : pct >= .5 ? 'Good effort' : 'Keep practising';
    const color = pct >= .75 ? 'var(--ok)' : pct >= .5 ? 'var(--warn)' : 'var(--bad)';
    let h = '<section class="card result">' + ring(pct, 150, 14, color, Math.round(pct * 100) + '%', 'big') + '<h1>' + msg + '</h1><p class="sub">' + esc(r.title) + ' · ' + fmtDate(r.date) + '</p>' +
      '<div class="res-stats"><div class="ok"><b>' + r.right + '</b><span>Correct</span></div><div class="bad"><b>' + r.wrong + '</b><span>Wrong</span></div><div><b>' + r.skipped + '</b><span>Skipped</span></div><div><b>' + fmtTime(r.secs) + '</b><span>Time</span></div></div>' +
      '<div class="actions"><a class="btn primary" href="#/mock">' + icon('repeat') + 'New test</a><a class="btn" href="#/">' + icon('home') + 'Home</a></div></section>';
    const tps = Object.entries(r.topics).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n);
    h += '<h2>By topic</h2><div class="card rows">' + tps.map(([t, v]) => {
      const p = v.r / v.n;
      return '<div class="r"><div class="rmain"><b>' + esc(t) + '</b><div class="pbar" style="--c:' + (p >= .75 ? 'var(--ok)' : p >= .5 ? 'var(--warn)' : 'var(--bad)') + '"><i style="width:' + Math.round(p * 100) + '%"></i></div></div><span class="rval acc ' + accClass(p) + '">' + v.r + '/' + v.n + '</span></div>';
    }).join('') + '</div>';
    h += '<h2>Review answers</h2><div class="chips" style="margin-bottom:14px">' +
      [['all', 'All'], ['wrong', 'Wrong'], ['skipped', 'Skipped']].map(o => '<button class="chip-btn' + (o[0] === 'all' ? ' on' : '') + '" data-rev="' + o[0] + '">' + o[1] + '</button>').join('') + '</div><div id="qlist"></div>';
    app.innerHTML = h;
    const ids = L.ids.filter(id => qIndex.has(id));
    const state = {};
    ids.forEach(id => { const a = L.ans[id]; state[id] = hasAns(a) ? { chosen: a.chosen, value: a.value, correct: !!a.correct } : { correct: null, skipped: true }; });
    Object.assign(cur, { kind: 'review', pool: { mixed: 'week', back: ['#/mock'] }, run: ids.map(id => qIndex.get(id)), state, all: ids });
    renderReviewList('all');
    if (!L.celebrated) { L.celebrated = true; save('qb.examLast', L); if (pct >= .8) setTimeout(confetti, 300); }
  }
  function renderReviewList(which) {
    const list = $('#qlist');
    const ids = cur.all.filter(id => which === 'all' || (which === 'wrong' ? cur.state[id].correct === false : cur.state[id].skipped));
    list.innerHTML = ids.length ? ids.map(id => cardHTML(qIndex.get(id), cur.all.indexOf(id) + 1)).join('') : '<p class="muted">None.</p>';
    $$('.q', list).forEach(c => paint(c, qIndex.get(c.dataset.id), cur.state[c.dataset.id], false));
  }

  /* ---------- stats ---------- */
  function viewStats() {
    setTop({ back: ['#/', 'Home'] });
    const lv = level(G.xp), t = totals(), st = streak();
    let h = '<div class="page-head"><h1>Your progress</h1></div>';
    h += '<div class="card level-card"><div class="lv"><div><small>LEVEL</small>' + lv.lv + '</div></div><div class="lbody"><b>' + lv.rank + '</b>' +
      '<div class="pbar"><i style="width:' + Math.round(100 * lv.into / lv.need) + '%"></i></div><span>' + lv.into + ' / ' + lv.need + ' XP to level ' + (lv.lv + 1) + ' · ' + G.xp + ' XP total</span></div></div>';
    h += '<div class="statgrid">' +
      '<div class="card stat"><b>' + t.n + '</b><span>Answers</span></div>' +
      '<div class="card stat"><b>' + (t.n ? Math.round(100 * t.c / t.n) + '%' : '—') + '</b><span>Accuracy</span></div>' +
      '<div class="card stat"><b>' + st + '</b><span>Current streak</span></div>' +
      '<div class="card stat"><b>' + G.bestStreak + '</b><span>Best streak</span></div>' +
      '<div class="card stat"><b>' + G.bestCombo + '</b><span>Best combo</span></div>' +
      '<div class="card stat"><b>' + MOCKS.length + '</b><span>Mock tests</span></div></div>';
    h += '<h2>Daily goal</h2><div class="chips">' + [10, 20, 30, 50, 75].map(g => '<button class="chip-btn' + (G.goal === g ? ' on' : '') + '" data-goal="' + g + '">' + g + ' questions</button>').join('') + '</div>';
    // heatmap: last 18 weeks
    const today = startOfDay(), weeks = 18;
    let startT = addDays(today, -(weeks - 1) * 7 - new Date(today).getDay());
    let cells = '';
    for (let d = startT; d <= addDays(today, 6 - new Date(today).getDay()); d = addDays(d, 1)) {
      const a = A[dayKey(d)], n = a ? a.n : 0;
      const l = d > today ? 'future' : n === 0 ? '' : n < 5 ? 'l1' : n < 15 ? 'l2' : n < 30 ? 'l3' : 'l4';
      cells += '<i class="' + l + '" title="' + fmtDate(d) + ': ' + n + ' answered"></i>';
    }
    h += '<h2>Activity</h2><div class="card heat-wrap"><div class="heat">' + cells + '</div><div class="heat-legend">Less <i style="background:var(--track)"></i><i style="background:#C7D2FE"></i><i style="background:#818CF8"></i><i style="background:#6366F1"></i><i style="background:#4338CA"></i> More</div></div>';
    h += '<h2>Subjects</h2><div class="card rows">' + SUBJ.map(s => {
      const qs = subjectQs(s.code), ss = stats(qs);
      return '<a class="r" href="#/' + s.code + '"><span class="code-badge" style="--c:' + s.color + '">' + s.code + '</span><div class="rmain"><small>' + (qs.length ? ss.done + ' of ' + qs.length + ' attempted' : 'No questions yet') + '</small><div class="pbar" style="--c:' + s.color + '"><i style="width:' + (qs.length ? Math.round(100 * ss.done / qs.length) : 0) + '%"></i></div></div>' +
        '<span class="rval ' + (ss.done ? 'acc ' + accClass(ss.right / ss.done) : 'muted') + '">' + (ss.done ? Math.round(100 * ss.right / ss.done) + '%' : '—') + '</span>' + icon('chevR', 'chev') + '</a>';
    }).join('') + '</div>';
    const earned = BADGES.filter(b => G.badges[b.id]).length;
    h += '<h2>Badges <span class="count">' + earned + ' / ' + BADGES.length + '</span></h2><div class="badges">' + BADGES.map(b =>
      '<div class="card badge' + (G.badges[b.id] ? '' : ' locked') + '"><div class="bmedal">' + icon(b.icon) + '</div><b>' + b.name + '</b><span>' + b.desc + '</span></div>').join('') + '</div>';
    h += '<div class="foot"><span>Move your progress between devices with a backup file.</span><span class="spacer"></span>' +
      '<button class="btn sm" data-act="export">' + icon('download') + 'Back up</button><button class="btn sm" data-act="import">' + icon('upload') + 'Restore</button></div>';
    app.innerHTML = h;
  }

  /* ---------- search ---------- */
  const plain = q => q._text || (q._text = (q.q + ' ' + (q.options || []).join(' ') + ' ' + (q.topic || '') + ' ' + q.explanation).replace(/<[^>]+>/g, ' ').toLowerCase());
  let searchSubj = 'all';
  function viewSearch() {
    setTop({ back: ['#/', 'Home'], noSearch: true });
    Object.assign(cur, { kind: 'search', pool: { mixed: 'subject', back: ['#/'] }, run: [], state: {} });
    app.innerHTML = '<div class="page-head"><h1>Search</h1></div><label class="search-box">' + icon('search') + '<input id="sq" type="search" placeholder="Search questions, options, topics…" autocomplete="off"></label>' +
      '<div class="chips">' + [['all', 'All subjects']].concat(SUBJ.map(s => [s.code, s.code])).map(o => '<button class="chip-btn' + (searchSubj === o[0] ? ' on' : '') + '" data-ssub="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>' +
      '<div class="result-count" id="scount"></div><div id="qlist"></div>';
    const inp = $('#sq');
    inp.value = sessionStorage.getItem('qb.search') || '';
    let t; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(runSearch, 180); });
    runSearch();
    if (!inp.value) setTimeout(() => inp.focus(), 50);
  }
  function runSearch() {
    const inp = $('#sq'); if (!inp) return;
    const terms = inp.value.toLowerCase().split(/\s+/).filter(Boolean);
    try { sessionStorage.setItem('qb.search', inp.value); } catch (e) { /* ignore */ }
    const list = $('#qlist');
    if (!terms.length) { $('#scount').textContent = ''; list.innerHTML = emptyState('search', 'Search the whole bank', 'Type a word like “outlier”, “p-value” or “heatmap”.', ''); return; }
    const res = allQs().filter(q => (searchSubj === 'all' || q._subject === searchSubj) && terms.every(w => plain(q).includes(w)));
    $('#scount').textContent = res.length + ' result' + (res.length === 1 ? '' : 's') + (res.length > 60 ? ' · showing first 60' : '');
    cur.run = res.slice(0, 60); cur.state = {};
    list.innerHTML = cur.run.map((q, i) => cardHTML(q, i + 1)).join('') || emptyState('search', 'No matches', 'Try a different word.', '');
    renderMath(list);
  }

  /* ---------- backup / restore ---------- */
  function doExport() {
    const data = { app: 'quizbank', version: 2, exported: new Date().toISOString(), progress: P, stars: S, notes: N, activity: A, game: G, mocks: MOCKS };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'quizbank-progress-' + dayKey() + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast(icon('download') + 'Backup saved');
  }
  $('#importFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(txt => {
      const d = JSON.parse(txt);
      if (!d || d.app !== 'quizbank') throw new Error('not a Quiz Bank backup');
      let n = 0;
      Object.entries(d.progress || {}).forEach(([id, r]) => { if (!P[id] || (r.t || 0) > (P[id].t || 0)) { P[id] = r; n++; } });
      Object.keys(d.stars || {}).forEach(id => { S[id] = 1; });
      Object.entries(d.notes || {}).forEach(([id, v]) => { if (!N[id]) N[id] = v; });
      Object.entries(d.activity || {}).forEach(([k, v]) => { if (!A[k] || v.n > A[k].n) A[k] = v; });
      if (d.game) {
        G.xp = Math.max(G.xp, d.game.xp || 0); G.bestStreak = Math.max(G.bestStreak, d.game.bestStreak || 0);
        G.bestCombo = Math.max(G.bestCombo, d.game.bestCombo || 0); Object.assign(G.badges, d.game.badges || {}, G.badges);
      }
      const seen = new Set(MOCKS.map(m => m.date));
      (d.mocks || []).forEach(m => { if (!seen.has(m.date)) MOCKS.push(m); });
      MOCKS.sort((a, b) => b.date - a.date);
      save('qb.progress', P); save('qb.stars', S); save('qb.notes', N); save('qb.activity', A); saveGame(); save('qb.mocks', MOCKS);
      toast(icon('checkCircle') + 'Restored ' + n + ' answers', 'green');
      route();
    }).catch(err => alert('Could not restore: ' + err.message)).finally(() => { e.target.value = ''; });
  };

  /* =====================================================================
     INPUT
     ===================================================================== */
  app.addEventListener('click', e => {
    const t = e.target.closest('[data-act],[data-mode],[data-pref],[data-mock],[data-goal],[data-rev],[data-ssub],.opt');
    if (!t) return;
    if (t.dataset.mode) { prefs.mode = t.dataset.mode; savePrefs(); cur.idx = Math.min(cur.idx, Math.max(0, cur.run.length - 1)); renderPractice(); return; }
    if (t.dataset.pref) { prefs[t.dataset.pref] = t.dataset.val; savePrefs(); $$('[data-pref="' + t.dataset.pref + '"]').forEach(b => b.classList.toggle('on', b === t)); newRun(); return; }
    if (t.dataset.goal) { G.goal = +t.dataset.goal; saveGame(); viewStats(); return; }
    if (t.dataset.ssub) { searchSubj = t.dataset.ssub; $$('[data-ssub]').forEach(b => b.classList.toggle('on', b === t)); runSearch(); return; }
    if (t.dataset.rev) { $$('[data-rev]').forEach(b => b.classList.toggle('on', b === t)); renderReviewList(t.dataset.rev); return; }
    if (t.dataset.mock) {
      const cfg = prefs.mock, k = t.dataset.mock, v = t.dataset.val;
      if (k === 'subject') { cfg.subject = v; cfg.weeks = []; }
      else if (k === 'weeks') { if (v === 'all') cfg.weeks = []; else { const w = +v; cfg.weeks = cfg.weeks.includes(w) ? cfg.weeks.filter(x => x !== w) : cfg.weeks.concat(w).sort((a, b) => a - b); } }
      else if (k === 'n' || k === 'time') cfg[k] = +v;
      else cfg[k] = v;
      savePrefs(); const y = scrollY; viewMockSetup(); scrollTo(0, y); return;
    }
    const act = t.dataset.act;
    switch (act) {
      case 'filters': { const p = $('#fpanel'); p.hidden = !p.hidden; return; }
      case 'clear-filters': prefs.source = 'all'; prefs.show = 'all'; prefs.order = 'seq'; savePrefs(); viewPractice(cur.pool); return;
      case 'export': doExport(); return;
      case 'import': $('#importFile').click(); return;
      case 'prev': return go(-1);
      case 'next': return go(1);
      case 'restart': return newRun();
      case 'redo-wrong': cur.run = cur.run.filter(q => cur.state[q.id] && cur.state[q.id].correct === false); cur.state = {}; cur.idx = 0; return renderPractice();
      case 'reset': {
        const ids = cur.run.map(q => q.id);
        if (ids.length && confirm('Clear your right/wrong history for these ' + ids.length + ' questions? (XP and badges stay.)')) { ids.forEach(id => delete P[id]); save('qb.progress', P); newRun(); }
        return;
      }
      case 'mock-start': return startMock();
      case 'mock-discard': if (confirm('Discard the test in progress?')) { localStorage.removeItem('qb.exam'); viewMockSetup(); } return;
      case 'submit': return submitExam(true);
      case 'ex-prev': return examGo(cur.exam.idx - 1);
      case 'ex-next': return examGo(cur.exam.idx + 1);
      case 'ex-go': return examGo(+t.dataset.i);
      case 'ex-flag': { const id = cur.exam.ids[cur.exam.idx]; if (cur.exam.flags[id]) delete cur.exam.flags[id]; else cur.exam.flags[id] = 1; saveExam(); renderExamQ(); return; }
      case 'ex-clear': { const id = cur.exam.ids[cur.exam.idx]; delete cur.exam.ans[id]; saveExam(); renderExamQ(); return; }
    }
    const card = t.closest('.q'); if (!card) return;
    const q = qIndex.get(card.dataset.id); if (!q) return;

    if (cur.kind === 'exam') {
      if (!t.classList.contains('opt')) return;
      const ex = cur.exam, i = +t.dataset.i, a = ex.ans[q.id] || { chosen: [] };
      if (q.type === 'msq') a.chosen = a.chosen.includes(i) ? a.chosen.filter(x => x !== i) : a.chosen.concat(i);
      else a.chosen = a.chosen[0] === i ? [] : [i];
      ex.ans[q.id] = a; saveExam();
      $$('.opt', card).forEach(b => b.classList.toggle('sel', a.chosen.includes(+b.dataset.i)));
      renderPalette();
      return;
    }
    if (act === 'star') {
      if (S[q.id]) delete S[q.id]; else { S[q.id] = 1; toast(icon('star', 'fill') + 'Starred for later', 'gold'); }
      save('qb.stars', S); t.classList.toggle('on', !!S[q.id]); t.innerHTML = icon('star', S[q.id] ? 'fill' : '');
      return;
    }
    if (act === 'note') { const n = $('.note', card); n.hidden = false; $('textarea', n).focus(); return; }
    if (act === 'retry') {
      delete cur.state[q.id];
      const tmp = document.createElement('div'); tmp.innerHTML = cardHTML(q, card.dataset.n);
      const fresh = tmp.firstChild; card.replaceWith(fresh); renderMath(fresh); updateScore();
      return;
    }
    if (card.classList.contains('locked')) return;
    if (act === 'reveal') return grade(card, q, { correct: null });
    if (act === 'check') {
      if (q.type === 'nat') {
        const raw = $('.nat', card).value.trim(), v = parseFloat(raw.replace(',', '.'));
        if (isNaN(v)) { $('.nat', card).focus(); return; }
        return grade(card, q, { value: raw, correct: Math.abs(v - q.answer) <= (q.tolerance || 1e-9) });
      }
      const chosen = $$('.opt.sel', card).map(b => +b.dataset.i).sort();
      if (!chosen.length) { toast('Select at least one option'); return; }
      const want = q.answer.slice().sort();
      return grade(card, q, { chosen, correct: chosen.length === want.length && chosen.every((v, i) => v === want[i]) });
    }
    if (t.classList.contains('opt')) {
      if (q.type === 'msq') { t.classList.toggle('sel'); return; }
      const i = +t.dataset.i;
      grade(card, q, { chosen: [i], correct: i === q.answer });
    }
  });

  // notes autosave
  app.addEventListener('input', e => {
    if (e.target.tagName !== 'TEXTAREA') return;
    const card = e.target.closest('.q'); if (!card) return;
    const v = e.target.value;
    if (v.trim()) N[card.dataset.id] = v; else delete N[card.dataset.id];
    save('qb.notes', N);
  });

  document.addEventListener('keydown', e => {
    const tg = e.target;
    if (e.key === 'Enter' && tg.classList && tg.classList.contains('nat')) { const c = $('[data-act=check]', tg.closest('.q')); if (c) c.click(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || (tg.matches && tg.matches('input, select, textarea'))) return;
    const focusable = cur.kind === 'exam' || (cur.kind === 'practice' && prefs.mode === 'focus');
    if (!focusable) return;
    const card = $('#app .q'), k = e.key.toLowerCase();
    if (k === 'arrowright') go(1);
    else if (k === 'arrowleft') go(-1);
    else if (card && k === 'enter') { const c = $('[data-act=check]:not([hidden])', card); c ? c.click() : go(1); }
    else if (card && k === 's' && cur.kind === 'practice') $('[data-act=star]', card).click();
    else if (card && k === 'f' && cur.kind === 'exam') $('#flagBtn').click();
    else if (card && k.length === 1 && /[a-j1-9]/.test(k)) {
      const i = /[1-9]/.test(k) ? +k - 1 : LETTERS.toLowerCase().indexOf(k);
      const opt = $$('.opt', card)[i]; if (opt) opt.click(); else return;
    } else return;
    e.preventDefault();
  });

  let touch = null;
  app.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !e.target.closest('pre, table, .katex-display, input, textarea, .pal-grid') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  app.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* =====================================================================
     ROUTER
     #/  #/DPP  #/DPP/3  #/DPP/all  #/DPP/topics  #/DPP/topic/<t>
     #/review/due|wrong|starred|notes  #/mock[/DPP]  #/mock/run  #/mock/result  #/stats  #/search
     ===================================================================== */
  function route() {
    stopTimer();
    cur.kind = null;
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const [a, b] = parts;
    if (!a) viewHome();
    else if (a === 'review') viewPractice(poolFor(parts));
    else if (a === 'mock') b === 'run' ? viewExam() : b === 'result' ? viewResult() : viewMockSetup(b);
    else if (a === 'stats') viewStats();
    else if (a === 'search') viewSearch();
    else if (subj(a)) { if (!b) viewSubject(a); else if (b === 'topics') viewTopics(a); else viewPractice(poolFor(parts)); }
    else viewHome();
    scrollTo(0, 0);
    top.classList.remove('scrolled');
  }
  addEventListener('hashchange', route);
  loadAll().then(() => {
    if (prefs.last && !/^#\/(review|[A-Z]+)\//.test(prefs.last)) { prefs.last = null; prefs.lastLabel = null; }
    route();
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
