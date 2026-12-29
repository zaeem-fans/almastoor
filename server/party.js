// الحكم والذاكرة. نفس واجهة Table في games.js
import { LIMIT, SLOW, RK, N, rnd, shuf, pack } from "./engine.js";
import { KINDS, Table } from "./games.js";
import { SYM, tag } from "./more.js";
const pub = c => ({ id: c.id, r: c.r, s: c.s }), power = c => c.r === 'A' ? 14 : RK.indexOf(c.r) + 1, nth = c => RK.indexOf(c.r) + 1;

/* دور عادي: 20 ثانية للاعب، والبوت يفكر شوي */
class Turns extends Table {
  begin() { const S = this.S; S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1100 + rnd(800)); }
  mine(seat) { const S = this.S; return S?.phase === 'turn' && seat === S.turn && !S.auto; }
  tick() { const S = this.S; if (!S || !['turn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && this.mine(S.turn)) this.lateMove(); }
  act(seat, m) { if (m && this.mine(seat)) this.move(m); }
}

/* ---------- الحكم: السبيت حكم ثابت في كل الجولات، وكل أكلة بنقطة. القيم 7 جولات ---------- */
export class Hokm extends Turns {
  get high() { return true; }
  done() { return this.S.round >= 7; }
  deal(list, prev) {
    const n = list.length, size = Math.min(10, Math.floor(52 / n)); this.start(list, prev, shuf(pack()).splice(0, n * size), { trick: [], best: -1 });
    this.S.p.forEach(x => { x.won = 0; }); this.S.ev = `مع كل واحد ${size} كروت، والحكم ${SYM.s}`; this.begin();
  }
  ok(c) { const l = this.S.trick[0]?.c.s; return !l || c.s === l || !this.cur.cards.some(x => x.s === l); }
  beats(a, b) { return a.s === b.s ? power(a) > power(b) : a.s === 's'; }
  play(c, late) {
    const S = this.S, l = this.cur.cards; l.splice(l.indexOf(c), 1); S.trick.push({ seat: S.turn, c }); S.src = S.turn;
    if (S.best < 0 || this.beats(c, S.trick.find(t => t.seat === S.best).c)) S.best = S.turn;
    S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} رمى ${tag(c)}`;
    if (S.trick.length < S.p.length) { S.turn = (S.turn + 1) % S.p.length; return this.begin(); }
    S.p[S.best].won++; S.ev = `${N(S.best)} أخذ الأكلة|معه ${S.p[S.best].won}`; S.phase = 'pause'; this.later('collect', 2500); this.sync();
  }
  collect() { const S = this.S; S.src = null; S.turn = S.best; S.best = -1; S.trick = []; if (S.p.some(x => x.cards.length)) return this.begin(); this.score(x => x.won); }
  move(m) { const c = this.cur.cards.find(x => x.id === m.id); if (m.a === 'play' && c && this.ok(c)) this.play(c); }
  sorted() { return this.cur.cards.filter(c => this.ok(c)).sort((a, b) => power(a) + (a.s === 's' ? 20 : 0) - power(b) - (b.s === 's' ? 20 : 0)); }
  lateMove() { this.play(this.sorted()[0], true); }
  bot() {
    const S = this.S, can = this.sorted(), top = S.trick.find(x => x.seat === S.best)?.c, win = can.filter(c => !top || this.beats(c, top)), last = S.trick.length === S.p.length - 1;
    if (Math.random() < .5) return this.play(can[rnd(can.length)]);
    if (!top) return this.play(can.filter(c => c.s !== 's' && power(c) > 12)[0] || can[rnd(Math.ceil(can.length / 2))]);
    this.play(win.length ? (last || win[0].s === 's' && top.s !== 's' ? win[0] : win.filter(c => c.s === top.s).at(-1) || win[0]) : can[0]);
  }
  view(seat) {
    const S = this.S, v = this.common(seat); v.p.forEach((x, i) => { x.won = S.p[i].won; });
    return { ...v, under: S.trick.map(t => ({ ...pub(t.c), seat: t.seat })), best: S.best, can: this.mine(seat) ? { play: true, ids: this.cur.cards.filter(c => this.ok(c)).map(c => c.id) } : {} };
  }
}

/* ---------- الذاكرة: افتح كرتين، وإذا تشابهوا أخذتهم ولعبت مرة ثانية ---------- */
export class Memory extends Turns {
  get high() { return true; }
  done() { return this.S.round >= 7; }
  deal(list, prev) {
    this.start(list, prev, [], {}); const S = this.S, half = shuf(RK.flatMap(r => [['h', 'd'], ['s', 'c']].map(q => q.map(s => ({ r, s }))))).slice(0, list.length > 4 ? 18 : 12).flat();
    S.grid = shuf(half).map(c => ({ ...c, by: -1 })); S.open = []; S.seen = {}; S.p.forEach(x => { x.got = 0; }); S.ev = 'كل كرت له واحد مثله بنفس الرقم واللون'; this.begin();
  }
  same(i, j) { const a = this.S.grid[i], b = this.S.grid[j], r = c => 'hd'.includes(c.s); return i !== j && a.r === b.r && r(a) === r(b); }
  flip(i, late) {
    const S = this.S; S.open.push(i); if (Math.random() < .25) S.seen[i] = 1; const [a, b] = S.open;
    if (S.open.length < 2) { S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} فتح ${tag(S.grid[i])}`; if (S.auto) { this.later('bot', 1500); return this.sync(); } S.left = Math.max(S.left, 8); return this.sync(); }
    const hit = this.same(a, b); if (hit) { S.grid[a].by = S.grid[b].by = S.turn; this.cur.got++; }
    S.ev = hit ? `${N(S.turn)} لقى زوج ${S.grid[a].r}!|يلعب مرة ثانية` : `${N(S.turn)} ما لقى الزوج|احفظوا مكانهم`; S.phase = 'pause'; this.later('shut', hit ? 1700 : 2600); this.sync();
  }
  shut() { const S = this.S, hit = S.grid[S.open[0]].by >= 0; S.open = []; if (S.grid.every(c => c.by >= 0)) return this.score(x => x.got); if (!hit) S.turn = (S.turn + 1) % S.p.length; this.begin(); }
  free(i) { const S = this.S; return Number.isInteger(i) && S.grid[i]?.by === -1 && !S.open.includes(i); }
  move(m) { if (m.a === 'open' && this.free(m.i)) this.flip(m.i); }
  any() { return shuf(this.S.grid.map((_, i) => i).filter(i => this.free(i))); }
  lateMove() { const S = this.S; if (S.open.length) return this.flip(this.any()[0], true); S.open = []; S.ev = `خلص وقت ${N(S.turn)}`; S.turn = (S.turn + 1) % S.p.length; this.begin(); }
  bot() {
    const S = this.S, f = this.any(), k = f.filter(i => S.seen[i]); let i;
    if (S.open.length) i = k.find(j => this.same(j, S.open[0])) ?? f.find(j => !S.seen[j]); else i = k.find(a => k.some(b => this.same(a, b))) ?? f.find(j => !S.seen[j]);
    this.flip(i ?? f[0]);
  }
  view(seat) {
    const S = this.S, v = this.common(seat); v.p.forEach((x, i) => { x.got = S.p[i].got; });
    return { ...v, under: [], top1: S.open.at(-1) ?? -1, grid: S.grid.map((c, i) => c.by >= 0 || S.open.includes(i) || S.phase === 'end' ? { r: c.r, s: c.s, by: c.by, up: S.open.includes(i) } : { by: -1 }), can: this.mine(seat) ? { open: true, two: S.open.length } : {} };
  }
}

