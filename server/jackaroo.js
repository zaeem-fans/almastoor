// الجاكارو بالقوانين الأساسية: 4 لاعبين فريقين (0 و2 ضد 1 و3). نفس واجهة Table في games.js
import { RK, N, rnd, shuf, pack } from "./engine.js";
import { Table } from "./games.js";
import { tag } from "./more.js";

// مكان كل حجر d من منظور صاحبه: -1 البيت، 1..72 المسار، 73..76 الأمان. 72 مدخل الأمان، و JEXIT نقطة الطلوع بعده
const JEXIT = 3;
export const JTIME = 30;
const jAbs = (o, d) => (o * 18 + d) % 72;
const jOn = d => d >= 0 && d <= 72;
const jSafe = d => d === JEXIT; // على نقطة الطلوع: ما ينتخطى ولا ينأكل ولا يتبدّل
const jAt = (m, a, skip) => { for (let o = 0; o < 4; o++) for (let i = 0; i < 4; i++) { const d = m[o][i]; if (o * 4 + i !== skip && jOn(d) && jAbs(o, d) === a) return { o, i, d }; } return null; };
const jDone = l => l.every(d => d > 72);
const jCtrl = (m, seat) => jDone(m[seat]) ? (seat + 2) % 4 : seat;
const jCopy = m => m.map(l => [...l]);

// يمشي الحجر n خطوة (سالب = ورا). يرجّع اللوحة الجديدة، أو null إذا الحركة ممنوعة
export function jWalk(m, o, i, n) {
  const d = m[o][i], id = o * 4 + i, back = n < 0; if (d < 0 || (back && d > 72) || (!back && d + n > 76)) return null;
  let kill = null, nd = d;
  for (let t = 1; t <= Math.abs(n); t++) {
    nd = back ? (nd - 2 + 72) % 72 + 1 : d + t;
    if (nd > 72) { if (m[o].some((x, k) => k !== i && x === nd)) return null; continue; }
    const hit = jAt(m, jAbs(o, nd), id); if (!hit) continue;
    if (jSafe(hit.d)) return null;
    if (t === Math.abs(n)) kill = hit;
  }
  const out = jCopy(m); out[o][i] = nd; if (kill) out[kill.o][kill.i] = -1; return out;
}
function jRing(m, o, i, n) {
  const d = m[o][i]; let nd = d, kill = null;
  for (let t = 1; t <= n; t++) {
    nd = d + t > 72 ? d + t - 72 : d + t;
    const hit = jAt(m, jAbs(o, nd), o * 4 + i); if (!hit) continue;
    if (jSafe(hit.d)) return null;
    if (t === n) kill = hit;
  }
  const out = jCopy(m); out[o][i] = nd; if (kill) out[kill.o][kill.i] = -1; return out;
}
function jOut(m, o) {
  const i = m[o].indexOf(-1); if (i < 0) return null;
  const hit = jAt(m, jAbs(o, JEXIT)); if (hit && jSafe(hit.d)) return null;
  const out = jCopy(m); out[o][i] = JEXIT; if (hit) out[hit.o][hit.i] = -1; return { out, i };
}
function jSwap(m, a, b) {
  const [ao, ai, bo, bi] = [a >> 2, a & 3, b >> 2, b & 3], x = jAbs(ao, m[ao][ai]), y = jAbs(bo, m[bo][bi]), out = jCopy(m);
  out[ao][ai] = (y - ao * 18 + 71) % 72 + 1; out[bo][bi] = (x - bo * 18 + 71) % 72 + 1; return out;
}
// كل الحركات المسموحة لكرت واحد
export function jMoves(m, seat, card, canBurn) {
  const o = jCtrl(m, seat), r = card.r, list = [], add = (k, a, after, more) => list.push({ c: card.id, k, a, after, ...more });
  if (r === '10' && canBurn) list.push({ c: card.id, k: 'burn', after: m });
  if (r === 'A' || r === 'K') { const x = jOut(m, o); if (x) add('out', o * 4 + x.i, x.out); }
  if (r === 'J') {
    for (let i = 0; i < 4; i++) { const d = m[o][i]; if (!jOn(d) || jSafe(d)) continue;
      for (let p = 0; p < 4; p++) if (p !== o) for (let j = 0; j < 4; j++) { const e = m[p][j]; if (jOn(e) && !jSafe(e)) add('swap', o * 4 + i, jSwap(m, o * 4 + i, p * 4 + j), { b: p * 4 + j }); } }
    return list;
  }
  if (r === '7') {
    for (let i = 0; i < 4; i++) for (let n = 1; n <= 7; n++) {
      const one = jWalk(m, o, i, n); if (!one) continue;
      if (n === 7) { add('go', o * 4 + i, one, { n }); continue; }
      const o2 = jCtrl(one, seat);
      for (let j = 0; j < 4; j++) { if (o2 === o && j === i) continue; const two = jWalk(one, o2, j, 7 - n); if (two) add('split', o * 4 + i, two, { n, b: o2 * 4 + j }); }
    }
    return list;
  }
  if (r === '5') for (let p = 0; p < 4; p++) if (p !== o) for (let j = 0; j < 4; j++) { const d = m[p][j]; if (!jOn(d) || jSafe(d)) continue; const x = jRing(m, p, j, 5); if (x) add('go', p * 4 + j, x, { n: 5 }); }
  const steps = r === 'A' ? [1, 11] : r === '4' ? [-4] : [r === 'K' ? 13 : r === 'Q' ? 12 : +r];
  for (const n of steps) for (let i = 0; i < 4; i++) { const x = jWalk(m, o, i, n); if (x) add('go', o * 4 + i, x, { n }); }
  return list;
}
const jScore = (m, seat) => m.reduce((s, l, o) => s + (o % 2 === seat % 2 ? 1 : -.8) * l.reduce((a, d) => a + (d < 0 ? -25 : d > 72 ? 100 + d - 72 : (d >= JEXIT ? d - JEXIT : d + 72 - JEXIT) + (jSafe(d) ? 8 : 0)), 0), 0);

export class Jackaroo extends Table {
  deal(list, prev) {
    const names = ['سالم', 'حمدان', 'راشد', 'مبارك'].filter(n => !list.some(x => x.n === n));
    list = list.slice(0, 4); while (list.length < 4) list.push({ n: names.shift(), b: true });
    this.start(list, prev, [], { m: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), deck: [], rounds: 0, moved: [], seq: 0 });
    const S = this.S; S.turn = rnd(4); this.hand(); S.ev = `${N(S.turn)} يبدأ|فريقك اللي قبالك`; this.begin(true);
  }
  hand() {
    const S = this.S; const k = (S.rounds || 0) % 3, n = k ? 4 : 5; if (!k) { S.deck = shuf(pack().filter(c => c.r !== 'JK').map(c => ({ ...c, id: ++S.ids }))); S.pile = []; }
    S.p.forEach(x => { x.cards = S.deck.splice(-n, n); }); S.rounds = (S.rounds || 0) + 1;
  }
  moves() {
    const S = this.S, canBurn = S.p[(S.turn + 1) % 4].cards.length > 0, all = this.cur.cards.flatMap(c => jMoves(S.m, S.turn, c, canBurn));
    // ما فيه حركة: يرمي ورقة وحدة يختارها، أو يحرق ورقه كله
    return all.length ? all : [...this.cur.cards.map(c => ({ c: c.id, k: 'drop', after: S.m })), { c: this.cur.cards[0].id, k: 'dropall', after: S.m }];
  }
  begin() {
    const S = this.S; S.auto = this.isBot(S.turn); S.left = JTIME; S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1500 + rnd(900));
  }
  play(x, late) {
    const S = this.S, l = this.cur.cards, c = l.splice(l.findIndex(y => y.id === x.c), 1)[0], before = S.m;
    const v = (S.turn + 1) % 4, burnt = x.k === 'burn' ? S.p[v].cards.splice(rnd(S.p[v].cards.length), 1)[0] : null;
    if (burnt) S.pile.push(burnt);
    if (x.k === 'dropall') S.pile.push(...l.splice(0));
    S.m = x.after; S.pile.push(c); S.src = S.turn; S.seq++;
    S.moved = []; for (let o = 0; o < 4; o++) for (let i = 0; i < 4; i++) if (before[o][i] !== S.m[o][i]) S.moved.push({ id: o * 4 + i, from: before[o][i] });
    const ate = S.moved.filter(q => S.m[q.id >> 2][q.id & 3] < 0).map(q => N(q.id >> 2));
    S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)}${x.k === 'dropall' ? ': ما فيه حركة، حرق كل ورقه' : x.k === 'drop' ? `: ما فيه حركة، رمى ${tag(c)}` : ` لعب ${tag(c)}`}${ate.length ? `|أكل حجر ${ate.join(' و')}!` : x.k === 'out' ? '|طلّع حجر' : x.k === 'swap' ? '|بدّل مكانين' : x.k === 'split' ? `|قسمها ${x.n} و ${7 - x.n}` : ''}`;
    if (burnt) S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} لعب ${tag(c)}|حرق ${tag(burnt)} من ${N(v)}`;
    const team = S.turn % 2; if (jDone(S.m[team]) && jDone(S.m[team + 2])) return this.win(team);
    S.phase = 'pause'; this.later('advance', 1700); this.sync();
  }
  advance() {
    const S = this.S; S.turn = (S.turn + 1) % 4;
    if (S.p.every(x => !x.cards.length)) this.hand();
    while (!this.cur.cards.length) S.turn = (S.turn + 1) % 4;
    this.begin();
  }
  win(team) {
    const S = this.S; S.phase = 'end'; S.next = null; S.p.forEach((x, i) => { x.sum = x.raw = i % 2 === team ? 1 : 0; x.tot += x.sum; });
    S.hist.push({ s: S.p.map(x => x.sum), d: -1 }); S.over = true; S.winner = team; this.sync();
  }
  mine(seat) { const S = this.S; return S?.phase === 'turn' && seat === S.turn && !S.auto; }
  tick() { const S = this.S; if (!S || !['turn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && this.mine(S.turn)) this.choose(true); }
  act(seat, q) {
    if (!q || q.a !== 'jk' || !this.mine(seat)) return;
    const x = this.moves().find(y => y.c === q.c && y.k === q.k && (y.k === 'drop' || y.k === 'dropall' || y.a === q.m && (y.b ?? null) === (q.b ?? null) && (y.n ?? null) === (q.n ?? null)));
    if (x) this.play(x);
  }
  choose(late) {
    const S = this.S, rate = x => jScore(x.after, S.turn) + rnd(18) + (x.k === 'burn' ? 8 : 0) - (x.k === 'dropall' ? 200 : 0) - (x.k === 'drop' && 'AKJ'.includes(this.cur.cards.find(c => c.id === x.c).r) ? 30 : 0);
    this.play(this.moves().map(x => [rate(x), x]).sort((a, b) => b[0] - a[0])[0][1], late);
  }
  bot() { this.choose(false); }
  view(seat) {
    const S = this.S, moves = this.mine(seat) ? this.moves().map(({ after, ...x }) => x) : null;
    return { ...this.common(seat), m: S.m, moved: S.moved, seq: S.seq, ctrl: jCtrl(S.m, seat), winner: S.winner, under: S.pile.slice(-1).map(c => ({ id: c.id, r: c.r, s: c.s })), can: moves ? { moves, ids: [...new Set(moves.map(x => x.c))] } : {} };
  }
}
