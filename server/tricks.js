// توقّع والباصرة. نفس واجهة Table في games.js
import { LIMIT, SLOW, RK, N, rnd, shuf, pack } from "./engine.js";
import { KINDS, Table } from "./games.js";
import { SYM, tag } from "./more.js";
const pub = c => ({ id: c.id, r: c.r, s: c.s }), power = c => c.r === 'A' ? 14 : RK.indexOf(c.r) + 1;
const eats = n => n === 1 ? 'أكلة' : n === 2 ? 'أكلتين' : n > 2 && n < 11 ? `${n} أكلات` : 'ولا أكلة';

/* ---------- توقّع: كل واحد يقول كم أكلة بياخذ، واللي يصيبها بالضبط ياخذ 10 + توقعه. القيم 5 جولات ---------- */
export const ROUNDS = 5;
export class Guess extends Table {
  get goal() { return KINDS.h.goal; }
  done() { return this.S.round >= ROUNDS; }
  deal(list, prev) {
    const n = list.length, big = Math.min(7, Math.floor(51 / n)), size = big - ROUNDS + (prev ? prev.round + 1 : 1), d = shuf(pack());
    this.start(list, prev, d.splice(0, n * size), { size, trump: d[0], trick: [], bidding: true, best: -1 });
    const S = this.S; S.trump.id = ++S.ids; S.first = S.turn; S.p.forEach(x => { x.bid = -1; x.won = 0; }); S.ev = `الحكم ${SYM[S.trump.s]}، ومع كل واحد ${size} كروت`; this.begin();
  }
  begin() { const S = this.S; S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1100 + rnd(900)); }
  ok(c) { const S = this.S, l = S.trick[0]?.c.s; return !l || c.s === l || !this.cur.cards.some(x => x.s === l); }
  beats(a, b) { const t = this.S.trump.s; return a.s === b.s ? power(a) > power(b) : a.s === t; } // a يغلب b
  bid(n, late) {
    const S = this.S; this.cur.bid = n; S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} توقّع ${eats(n)}`; S.turn = (S.turn + 1) % S.p.length;
    if (S.p.every(x => x.bid >= 0)) { S.bidding = false; S.turn = S.first; S.ev = `الكل توقّع، و${N(S.turn)} يبدأ`; } this.begin();
  }
  play(id, late) {
    const S = this.S, l = this.cur.cards, c = l.splice(l.findIndex(x => x.id === id), 1)[0]; S.trick.push({ seat: S.turn, c }); S.src = S.turn;
    if (S.best < 0 || this.beats(c, S.trick.find(t => t.seat === S.best).c)) S.best = S.turn;
    S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} رمى ${tag(c)}`;
    if (S.trick.length < S.p.length) { S.turn = (S.turn + 1) % S.p.length; return this.begin(); }
    const w = S.p[S.best]; w.won++; S.ev = `${N(S.best)} أخذ الأكلة|توقّع ${w.bid} ومعه ${w.won}`; S.phase = 'pause'; this.later('collect', 2900); this.sync();
  }
  collect() { const S = this.S; S.src = null; S.turn = S.best; S.best = -1; S.trick = []; if (S.p.some(x => x.cards.length)) return this.begin(); this.score(x => x.bid === x.won ? 10 + x.bid : 0); }
  act(seat, m) {
    const S = this.S; if (S?.phase !== 'turn' || seat !== S.turn || S.auto || !m) return;
    if (S.bidding) { if (m.a === 'bid' && Number.isInteger(m.n) && m.n >= 0 && m.n <= S.size) this.bid(m.n); return; }
    if (m.a === 'play') { const c = this.cur.cards.find(x => x.id === m.id); if (c && this.ok(c)) this.play(c.id); }
  }
  tick() { const S = this.S; if (!S || !['turn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && S.phase === 'turn' && !S.auto) S.bidding ? this.bid(Math.min(1, S.size), true) : this.play(this.cur.cards.filter(c => this.ok(c)).sort((a, b) => power(a) - power(b))[0].id, true); }
  bot() {
    const S = this.S, me = this.cur, n = S.p.length, t = S.trump.s;
    if (S.bidding) { const e = me.cards.reduce((a, c) => a + (c.s === t ? Math.min(1, .3 + power(c) / 16) : power(c) === 14 ? .75 : power(c) === 13 ? .5 : power(c) === 12 && n < 5 ? .25 : 0), 0) * (n > 5 ? .8 : 1); return this.bid(Math.max(0, Math.min(S.size, Math.round(e + Math.random() * .5 - .25)))); }
    const can = me.cards.filter(c => this.ok(c)).sort((a, b) => power(a) + (a.s === t ? 20 : 0) - power(b) - (b.s === t ? 20 : 0)), top = S.trick.find(x => x.seat === S.best)?.c;
    const win = can.filter(c => !top || this.beats(c, top)), lose = can.filter(c => !win.includes(c)), last = S.trick.length === n - 1;
    const c = me.won < me.bid ? (win.length ? (last ? win[0] : win.at(-1)) : can[0]) : lose.length ? lose.at(-1) : top ? (last ? can.at(-1) : can[0]) : can[0]; this.play(c.id);
  }
  view(seat) {
    const S = this.S, v = this.common(seat), me = S.phase === 'turn' && seat === S.turn && !S.auto; v.p.forEach((x, i) => { x.bid = S.p[i].bid; x.won = S.p[i].won; });
    return { ...v, size: S.size, trump: pub(S.trump), under: S.trick.map(t => ({ ...pub(t.c), seat: t.seat })), best: S.best, bidding: S.bidding, can: me ? S.bidding ? { bid: true } : { play: true, ids: this.cur.cards.filter(c => this.ok(c)).map(c => c.id) } : {} };
  }
}

/* ---------- الباصرة: خذ من الأرض نفس الرقم أو اللي مجموعهم يساوي كرتك ---------- */
const num = c => c.r === 'A' ? 1 : +c.r || 0, all7 = c => c.r === 'J' || (c.r === '7' && c.s === 'd');
export function catches(c, table) { // أكبر عدد كروت تنأخذ بهالكرت
  if (all7(c)) return [...table]; const v = num(c); if (!v) return table.filter(x => x.r === c.r);
  const same = table.filter(x => num(x) === v), rest = table.filter(x => num(x) && num(x) < v).slice(0, 14); let best = [], steps = 0;
  const go = (left, got) => {
    if (got.length > best.length) best = got; if (steps++ > 4000 || got.length + left.length <= best.length) return; const [a, ...r] = left; if (!a) return;
    const pick = (i, sum, set) => { if (sum === v) return go(r.filter(x => !set.includes(x)), [...got, ...set]); for (let j = i; j < r.length; j++) if (sum + num(r[j]) <= v) pick(j + 1, sum + num(r[j]), [...set, r[j]]); };
    pick(0, num(a), [a]); go(r, got);
  };
  go(rest, []); return [...same, ...best];
}
const extra = c => c.r === 'A' || c.r === 'J' ? 1 : c.r === '2' && c.s === 'c' ? 2 : c.r === '10' && c.s === 'd' ? 3 : 0;
export class Basra extends Table {
  get goal() { return KINDS.b.goal; }
  deal(list, prev) {
    const n = list.length, d = shuf(Array.from({ length: n > 4 ? 2 : 1 }, pack).flat()), floor = []; while (floor.length < 4) floor.push(d.splice(d.findIndex(c => !all7(c)), 1)[0]);
    d.length = Math.floor(d.length / (4 * n)) * 4 * n; this.start(list, prev, d.splice(0, 4 * n), { deck: d, take: [], lastCap: -1 });
    const S = this.S; [...d, ...floor].forEach(c => { c.id = ++S.ids; }); S.pile = floor; S.p.forEach(x => { x.got = x.pts = x.bas = 0; }); S.ev = '4 كروت على الأرض'; this.begin();
  }
  begin() { const S = this.S; S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1500 + rnd(900)); }
  play(id, late) {
    const S = this.S, x = this.cur, c = x.cards.splice(x.cards.findIndex(y => y.id === id), 1)[0], t = catches(c, S.pile), bas = t.length > 0 && t.length === S.pile.length && !all7(c);
    S.pile.push(c); S.src = S.turn; S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} رمى ${tag(c)}`;
    if (t.length) { S.take = [...t, c].map(y => y.id); S.lastCap = S.turn; x.got += t.length + 1; x.pts += [...t, c].reduce((a, y) => a + extra(y), 0); if (bas) x.bas++; S.ev = bas ? `باصرة!|${N(S.turn)} كسب 10 نقاط` : `${S.ev} وأخذ ${t.length === 1 ? 'كرت' : t.length === 2 ? 'كرتين' : `${t.length} كروت`}`; }
    S.phase = 'pause'; this.later('collect', bas ? 3200 : t.length ? 2400 : 1500); this.sync();
  }
  collect() {
    const S = this.S; S.src = null; S.pile = S.pile.filter(c => !S.take.includes(c.id)); S.take = []; S.turn = (S.turn + 1) % S.p.length;
    if (S.p.some(x => x.cards.length)) return this.begin();
    if (S.deck.length) { S.p.forEach(x => { x.cards = S.deck.splice(0, 4); }); S.ev = S.deck.length ? 'توزّعت 4 كروت جديدة' : 'هذي آخر توزيعة'; return this.begin(); }
    if (S.lastCap >= 0) { const x = S.p[S.lastCap]; x.got += S.pile.length; x.pts += S.pile.reduce((a, c) => a + extra(c), 0); } // الباقي على الأرض لآخر واحد أخذ
    const m = Math.max(...S.p.map(x => x.got)), one = S.p.filter(x => x.got === m).length === 1; S.p.forEach(x => { x.most = one && x.got === m; });
    this.score(x => x.pts + x.bas * 10 + (x.most ? 30 : 0));
  }
  act(seat, m) { const S = this.S; if (S?.phase === 'turn' && seat === S.turn && !S.auto && m?.a === 'play' && this.cur.cards.some(c => c.id === m.id)) this.play(m.id); }
  tick() { const S = this.S; if (!S || !['turn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && S.phase === 'turn' && !S.auto) this.play(this.pick(), true); }
  pick() {
    const S = this.S, sum = S.pile.reduce((a, c) => a + (num(c) || 20), 0);
    return this.cur.cards.map(c => {
      const t = catches(c, S.pile), k = t.length;
      const w = k ? k * 2 + [...t, c].reduce((a, y) => a + extra(y) * 3, 0) + (k === S.pile.length && !all7(c) ? 25 : 0) - (all7(c) && k < 3 ? 12 : 0) : -extra(c) * 4 - (all7(c) ? 30 : 0) - (sum + (num(c) || 20) <= 10 ? 6 : 0) - num(c) / 10;
      return [w + Math.random(), c.id];
    }).sort((a, b) => b[0] - a[0])[0][1];
  }
  bot() { this.play(this.pick()); }
  view(seat) {
    const S = this.S, v = this.common(seat), me = S.phase === 'turn' && seat === S.turn && !S.auto; v.p.forEach((x, i) => { const y = S.p[i]; Object.assign(x, { got: y.got, bas: y.bas, pts: y.pts, most: !!y.most }); });
    return { ...v, under: S.pile.map(pub), take: S.take, deckN: S.deck.length, can: me ? { play: true, hit: this.cur.cards.filter(c => catches(c, S.pile).length).map(c => c.id) } : {} };
  }
}
