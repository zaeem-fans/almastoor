// الخاين: غرف وممرات، تمشي وتسوي مهامك، والخاين يطلّع اللي حواليه. نفس الكود في المتصفح (ضد البوتات) وعلى الخادم
import { N, rnd, shuf } from "./engine.js";
import { Table } from "./games.js";
export const KROLE = { x: 'الخاين', d: 'المحقق', g: 'الحارس', w: 'الوفي' };
export const KSEC = { intro: 5, meet: 60, result: 7 };
/* الخريطة */
export const KW = 390, KH = 500, KTOP = 80, KSPEED = 56, KREACH = 30, KNEAR = 34;
export const KROOMS = [['غرفة التحكم', 14, 96, 128, 128], ['الكهرباء', 248, 96, 128, 128], ['الكافتيريا', 120, 262, 150, 130], ['المخزن', 14, 430, 128, 128], ['المختبر', 248, 430, 128, 128]];
export const KHALLS = [[56, 138, 44, 378], [290, 138, 44, 378], [56, 138, 278, 44], [56, 472, 278, 44], [173, 138, 44, 378]];
export const KSPOTS = [[36, 140], [118, 202], [354, 142], [272, 202], [142, 366], [248, 292], [36, 520], [118, 452], [354, 520], [272, 452]];
export const KELEC = 2, KBELL = [195, 327];
const AREAS = [...KROOMS.map(r => [r[1] + 6, r[2] + 6, r[3] - 12, r[4] - 12]), ...KHALLS];
export const kWalk = (x, y) => AREAS.some(a => x >= a[0] && x <= a[0] + a[2] && y >= a[1] && y <= a[1] + a[3]);
export const kDist = (a, b, c, d) => Math.hypot(a - c, b - d);
const NODES = [[78, 160], [195, 160], [312, 160], [195, 327], [78, 494], [195, 494], [312, 494]];
const EDGES = [[0, 1], [1, 2], [0, 4], [2, 6], [1, 3], [3, 5], [4, 5], [5, 6]];
const clear = (a, b) => { const n = Math.ceil(kDist(a[0], a[1], b[0], b[1]) / 5) || 1; for (let i = 0; i <= n; i++) if (!kWalk(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
// طريق البوت: خط مستقيم إذا يقدر، وإلا عن طريق الممرات
export function kPath(from, to) {
  if (clear(from, to)) return [to];
  const near = p => NODES.map((q, i) => i).filter(i => clear(p, NODES[i])), start = near(from), goal = new Set(near(to)), q = start.map(i => [i]), seen = new Set(start);
  while (q.length) {
    const p = q.shift(), e = p.at(-1); if (goal.has(e)) return [...p.map(i => NODES[i]), to];
    for (const [a, b] of EDGES) { const n = a === e ? b : b === e ? a : -1; if (n >= 0 && !seen.has(n)) { seen.add(n); q.push([...p, n]); } }
  }
  const s = start[0] ?? NODES.map((n, i) => i).sort((a, b) => kDist(...from, ...NODES[a]) - kDist(...from, ...NODES[b]))[0];
  return [NODES[s]];
}

export class Khayen extends Table {
  deal(list, prev) {
    this.start(list, prev, [], { bodies: [], votes: null, picks: {}, out: -1, dark: false, darkAt: 0, seq: 0, fx: null, t: Date.now() });
    const S = this.S, n = S.p.length, roles = shuf([...'x'.repeat(n >= 8 ? 2 : 1), 'd', ...(n >= 6 ? ['g'] : [])].concat(Array(n).fill('w')).slice(0, n));
    S.p.forEach((x, i) => {
      Object.assign(x, { role: roles[i], dead: false, seen: {}, shield: false, used: false, rang: false, sum: 0, raw: 0, fx: null, saw: -1, path: [], wait: 0 });
      // ست مهام لكل واحد، في أماكن مختلفة. مهام الخاين وهمية
      x.tasks = shuf(KSPOTS.map((_, s) => s)).slice(0, 6).map(s => ({ s, k: rnd(8), ok: false }));
    });
    this.home(); S.phase = 'intro'; S.left = KSEC.intro; S.ev = 'جهّز حالك'; this.fx('start'); this.later('roam', KSEC.intro * 1000); this.sync();
  }
  home() { const S = this.S; S.p.forEach((x, i) => { const a = i / S.p.length * 6.283; x.x = Math.round(KBELL[0] + Math.cos(a) * 34); x.y = Math.round(KBELL[1] + Math.sin(a) * 34); x.path = []; x.wait = 0; x.at = Date.now(); }); }
  fx(name, seat, msg) { const e = { n: ++this.S.seq, k: name, msg: msg || '' }; if (seat === undefined) this.S.fx = e; else this.S.p[seat].fx = e; }
  // في القيمات الصغيرة (وفيها خاينين) الخاين ينتظر أكثر
  get wait() { const n = this.S.p.length; return n <= 4 || n >= 8 ? 40000 : 28000; }
  get alive() { return this.S.p.map((x, i) => i).filter(i => !this.S.p[i].dead); }
  get goal() { return this.S.p.filter(x => x.role !== 'x').length * 6; }
  get done() { return undefined; }
  get progress() { return this.S.p.filter(x => x.role !== 'x').reduce((a, x) => a + x.tasks.filter(t => t.ok).length, 0); }
  roam() {
    const S = this.S; S.phase = 'roam'; S.left = 0; S.votes = null; S.out = -1; S.ev = ''; const now = Date.now(); S.t = now;
    S.p.forEach(x => { x.cool = now + (x.role === 'x' ? this.wait - 6000 : 0); x.used = false; x.saw = -1; x.think = now + 1500 + rnd(1500); }); S.sab = now + 25000; this.sync();
  }
  near(i, j, r = KNEAR) { const a = this.S.p[i], b = this.S.p[j]; return kDist(a.x, a.y, b.x, b.y) <= r; }
  body(i) { const x = this.S.p[i]; return this.S.bodies.find(b => kDist(x.x, x.y, b.x, b.y) <= KNEAR + 8); }
  targets(i) { return this.alive.filter(j => j !== i && this.near(i, j) && !(this.S.p[i].role === 'x' && this.S.p[j].role === 'x')); }
  kill(i, j) {
    const S = this.S, me = S.p[i], v = S.p[j], now = Date.now(); me.cool = now + this.wait;
    if (v.shield) { v.shield = false; this.fx('block', i, 'الحارس حماه!'); return this.sync(); }
    v.dead = true; v.path = []; S.bodies.push({ x: Math.round(v.x), y: Math.round(v.y), i: j });
    // اللي شافه: البوتات تتذكر
    for (const k of this.alive) if (k !== i && this.near(k, i, 90)) S.p[k].saw = i;
    me.x = v.x; me.y = v.y; this.fx('kill', i); this.fx('die', j, 'طلّعك الخاين!'); if (!this.check()) this.sync();
  }
  meet(by, body) {
    const S = this.S; S.phase = 'meet'; S.left = KSEC.meet; S.picks = {}; S.next = null; this.stop(); S.dark = false;
    S.ev = body ? `${N(by)} بلّغ!|لقى ${N(body.i)} طالع من اللعبة` : `${N(by)} طلب اجتماع`;
    S.p.forEach(x => { x.shield = false; }); S.bodies = []; this.home(); this.fx(body ? 'report' : 'meet'); this.later('close', KSEC.meet * 1000); this.sync();
  }
  waiting() { return this.alive.filter(i => !this.isBot(i) && !(i in this.S.picks)); }
  botVote(i) {
    const S = this.S, x = S.p[i], others = this.alive.filter(j => j !== i), any = l => l[rnd(l.length)], mates = j => x.role === 'x' && S.p[j].role === 'x';
    if (x.role !== 'x') {
      const known = others.find(j => x.seen[j] === true); if (known !== undefined) return known;
      if (x.saw >= 0 && others.includes(x.saw) && Math.random() < .85) return x.saw;
    }
    const human = Object.entries(S.picks).filter(([k, v]) => !this.isBot(+k) && v >= 0 && v !== i && !mates(v) && x.seen[v] !== false).map(([, v]) => v);
    if (human.length && Math.random() < .55) return any(human);
    const l = others.filter(j => !mates(j) && x.seen[j] !== false); return Math.random() < .55 || !l.length ? -1 : any(l);
  }
  close() {
    const S = this.S; if (S.phase !== 'meet') return; this.stop(); S.next = null;
    for (const i of this.alive) if (!(i in S.picks)) S.picks[i] = this.isBot(i) ? this.botVote(i) : -1;
    const c = {}; let skip = 0; for (const v of Object.values(S.picks)) if (v < 0) skip++; else c[v] = (c[v] || 0) + 1;
    const top = Math.max(0, ...Object.values(c)), w = Object.keys(c).filter(k => c[k] === top).map(Number); S.votes = { ...S.picks }; S.out = -1;
    let ev = 'تعادلت الأصوات، وما حد طلع';
    if (w.length === 1 && top > skip) { const j = w[0]; S.p[j].dead = true; S.out = j; ev = `التصويت طلّع ${N(j)}|طلع ${KROLE[S.p[j].role]}`; } else if (skip >= top) ev = 'أغلبكم تخطّى، وما حد طلع';
    S.phase = 'result'; S.left = KSEC.result; S.ev = ev; this.fx('eject'); this.later('after', KSEC.result * 1000); this.sync();
  }
  after() { if (!this.check()) this.roam(); }
  check() {
    const S = this.S, x = this.alive.filter(i => S.p[i].role === 'x').length, full = this.progress >= this.goal;
    const loyal = !x || full, bad = !loyal && x >= this.alive.length - x; if (!loyal && !bad) return false;
    S.phase = 'end'; S.next = null; this.stop(); S.over = true; S.winner = bad ? 1 : 0;
    S.why = !x ? 'انكشف الخاين وطلع' : full ? 'خلصت كل المهام' : 'ما بقى أوفياء كفاية';
    S.p.forEach(p => { p.sum = p.raw = (p.role === 'x') === bad ? 1 : 0; p.tot += p.sum; }); S.hist.push({ s: S.p.map(p => p.sum), d: -1 }); this.fx('end'); this.sync(); return true;
  }
  finish(i, k) { const t = this.S.p[i].tasks[k]; t.ok = true; if (this.S.p[i].role !== 'x' && this.check()) return; this.sync(); }
  act(seat, m) {
    const S = this.S, x = S?.p[seat]; if (!x || !m || this.isBot(seat)) return; const now = Date.now();
    if (m.a === 'mv') { // الحركة: الخادم يتأكد إنها معقولة
      if (S.phase !== 'roam' || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      const dt = Math.min(1.5, (now - x.at) / 1000), d = kDist(x.x, x.y, m.x, m.y);
      if (d <= KSPEED * dt * 1.5 + 9 && (x.dead ? m.x >= 0 && m.x <= KW && m.y >= KTOP && m.y <= KTOP + KH : kWalk(m.x, m.y))) { x.x = m.x; x.y = m.y; x.at = now; this.moved = true; }
      else this.snap = seat;
      return;
    }
    if (m.a === 'kv') { if (S.phase === 'meet' && !x.dead && !(seat in S.picks) && (m.v === -1 || (S.p[m.v] && !S.p[m.v].dead && m.v !== seat && Number.isInteger(m.v)))) { S.picks[seat] = m.v; if (!this.waiting().length) this.close(); else this.sync(); } return; }
    if (S.phase !== 'roam') return;
    if (m.a === 'done') { const t = x.tasks[m.k]; if (t && !t.ok && kDist(x.x, x.y, ...KSPOTS[t.s]) <= KREACH + 14) this.finish(seat, m.k); return; }
    if (x.dead) return;
    if (m.a === 'kill') { if (x.role === 'x' && now >= x.cool - 500 && this.targets(seat).includes(m.j)) this.kill(seat, m.j); return; }
    if (m.a === 'report') { const b = this.body(seat); if (b) this.meet(seat, b); return; }
    if (m.a === 'bell') { if (!x.rang && kDist(x.x, x.y, ...KBELL) <= 44) { x.rang = true; this.meet(seat); } return; }
    if (m.a === 'check') { if (x.role === 'd' && !x.used && this.targets(seat).includes(m.j)) { x.used = true; x.seen[m.j] = S.p[m.j].role === 'x'; this.fx('task', seat, x.seen[m.j] ? 'هذا هو الخاين!' : 'بريء'); this.sync(); } return; }
    if (m.a === 'guard') { if (x.role === 'g' && !x.used && this.targets(seat).includes(m.j)) { x.used = true; S.p[m.j].shield = true; this.fx('task', seat, 'صار محمي لين الاجتماع الجاي'); this.sync(); } return; }
    if (m.a === 'sab') { if (x.role === 'x' && !S.dark && now >= S.sab - 500) { S.dark = true; this.fx('dark'); this.sync(); } return; }
    if (m.a === 'fix') { if (S.dark && kDist(x.x, x.y, ...KSPOTS[KELEC]) <= KREACH + 14) this.fix(); }
  }
  fix() { const S = this.S; S.dark = false; S.sab = Date.now() + 40000; this.fx('fix'); this.sync(); }
  setAway(i, away) { const x = this.S.p[i]; x.away = away; x.path = []; x.wait = 0; x.at = Date.now(); if (away && this.S.phase === 'meet' && !this.waiting().length) this.later('close', 2000); this.sync(); }
  /* حركة البوتات: تنادى كل شوي، وترجع true إذا حد تحرك */
  step() {
    const S = this.S; if (!S || S.phase !== 'roam') { if (S) S.t = Date.now(); return false; }
    const now = Date.now(), dt = Math.min(.3, (now - S.t) / 1000); S.t = now; let moved = !!this.moved; this.moved = false;
    for (let i = 0; i < S.p.length && S.phase === 'roam'; i++) {
      if (!this.isBot(i)) continue; const x = S.p[i];
      if (!x.dead && x.role !== 'x') { const b = S.bodies.find(b => kDist(x.x, x.y, b.x, b.y) <= 45); if (b && now > x.think) { this.meet(i, b); break; } }
      if (x.role === 'x' && !x.dead) {
        if (now >= x.cool && now >= x.think) { const v = this.targets(i).find(j => !this.alive.some(k => k !== i && k !== j && S.p[k].role !== 'x' && this.near(k, i, 75))); if (v !== undefined) { this.kill(i, v); x.path = kPath([x.x, x.y], KSPOTS[rnd(10)]); x.wait = 0; continue; } }
        if (!S.dark && now >= S.sab && Math.random() < .004) { S.dark = true; this.fx('dark'); this.sync(); }
      }
      if (x.wait > 0) {
        x.wait -= dt; if (x.wait <= 0 && x.job >= 0) { if (x.job === 99) { if (S.dark) this.fix(); } else if (x.tasks[x.job] && !x.tasks[x.job].ok) this.finish(i, x.job); x.job = -1; }
        continue;
      }
      if (!x.path.length) {
        const todo = x.tasks.map((t, k) => k).filter(k => !x.tasks[k].ok);
        if (S.dark && !x.dead && x.role !== 'x' && Math.random() < .35) { x.job = 99; x.path = kPath([x.x, x.y], KSPOTS[KELEC]); }
        else if (x.role !== 'x' && todo.length) { x.job = todo[rnd(todo.length)]; x.path = x.dead ? [KSPOTS[x.tasks[x.job].s]] : kPath([x.x, x.y], KSPOTS[x.tasks[x.job].s]); }
        else { x.job = -1; x.path = x.dead ? [KSPOTS[rnd(10)]] : kPath([x.x, x.y], KSPOTS[rnd(10)]); }
      }
      let go = KSPEED * .8 * dt;
      while (go > 0 && x.path.length) {
        const [tx, ty] = x.path[0], d = kDist(x.x, x.y, tx, ty);
        if (d <= go) { x.x = tx; x.y = ty; go -= d; x.path.shift(); if (!x.path.length) x.wait = x.role === 'x' ? 1 + rnd(3) : 7 + rnd(5); }
        else { x.x += (tx - x.x) / d * go; x.y += (ty - x.y) / d * go; go = 0; }
        moved = true;
      }
    }
    return moved;
  }
  tick() { const S = this.S; if (!S || !['intro', 'meet', 'result'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && S.phase === 'meet') this.close(); }
  // الأحياء ما يشوفون أرواح اللي طلعوا
  positions(seat) { const S = this.S, ghost = S.p[seat]?.dead; return S.p.map((x, i) => [i, Math.round(x.x), Math.round(x.y), x.dead ? 1 : 0]).filter(a => !a[3] || ghost || a[0] === seat); }
  view(seat) {
    const S = this.S, v = this.common(seat), me = S.p[seat], end = S.phase === 'end', spy = me.role === 'x', now = Date.now();
    v.p.forEach((x, i) => { const p = S.p[i]; x.dead = p.dead; x.role = end || (p.dead && S.phase !== 'roam') || i === seat || (spy && p.role === 'x') ? p.role : ''; x.done = S.phase === 'meet' && i in S.picks; x.gone = p.dead && (S.phase !== 'roam' || me.dead); });
    // اللي طلع من غير ما ينكشف: الباقين ما يدرون لين الاجتماع
    if (S.phase === 'roam' && !me.dead) v.p.forEach((x, i) => { if (i !== seat && S.bodies.some(b => b.i === i)) x.dead = false; });
    return { ...v, turn: -1, lim: KSEC[S.phase] || 60, prog: this.progress, goal: this.goal, dark: S.dark, bodies: S.phase === 'roam' ? S.bodies : [], pos: this.positions(seat), out: S.out, why: S.why,
      votes: S.phase === 'result' ? S.votes : null, mine: seat in S.picks ? S.picks[seat] : null, seen: me.role === 'd' ? me.seen : {}, tasks: me.tasks, used: me.used, rang: me.rang,
      cool: Math.max(0, Math.ceil((me.cool - now) / 1000)) || 0, sab: Math.max(0, Math.ceil((S.sab - now) / 1000)) || 0, fxAll: S.fx, fxMe: me.fx };
  }
}
