// ألعاب الورق الثانية: الشايب والكذاب. نفس واجهة Game في engine.js، فتشتغل في المتصفح وعلى الخادم
import { LIMIT, SLOW, RK, N, rnd, shuf, pack, label, decide } from "./engine.js";
export const KINDS = {
  m: { name: 'المستور', goal: 70, min: 2 },
  s: { name: 'الشايب', goal: 3, min: 2 },
  k: { name: 'الكذاب', goal: 70, min: 3 },
  h: { name: 'أعلى ولا أقل', goal: 12, min: 2 },
  t: { name: 'واحد وثلاثين', goal: 3, min: 2 },
  c: { name: 'الحكم', goal: 999, min: 2 },
  n: { name: 'السبعات', goal: 15, min: 3 },
  d: { name: 'الذاكرة', goal: 999, min: 2 },
  q: { name: 'طق', goal: 999, min: 2 },
  j: { name: 'جاكارو', goal: 1, min: 2, max: 4 }
};
const order = c => RK.indexOf(c.r) * 4 + 'shcd'.indexOf(c.s);

export class Table {
  constructor({ sync, online }) { this.sync = sync; this.online = online; this.S = null; this.T = 0; }
  get cur() { return this.S.p[this.S.turn]; }
  stop() { clearTimeout(this.T); }
  resume() { const n = this.S?.next; if (n) this.later(n.f, n.ms); }
  later(f, ms) { this.stop(); this.S.next = { f, ms }; this.T = setTimeout(() => { this.S.next = null; this[f](); }, ms); }
  isBot(i) { const x = this.S.p[i]; return x.b || x.away; }
  setAway(i, away) { this.S.p[i].away = away; this.sync(); }
  next() { const S = this.S; if (S?.phase === 'end') S.over ? this.deal(S.p.map(x => ({ ...x, tot: 0 }))) : this.deal(S.p, S); }
  start(list, prev, deck, more) {
    this.stop();
    const p = list.map(x => ({ n: x.n, b: !!x.b, away: !!x.away, tot: x.tot || 0, cards: [] })), round = prev ? prev.round + 1 : 1;
    shuf(deck).forEach((c, i) => { c.id = i + 1; p[i % p.length].cards.push(c); });
    this.S = { ids: deck.length, p, round, hist: prev ? prev.hist : [], turn: (round - 1) % p.length, tie: prev?.tie || null, winner: null, phase: 'pause', left: LIMIT, auto: false, ev: '', pile: [], src: null, next: null, ...more };
  }
  score(sum) {
    const S = this.S; S.phase = 'end'; S.next = null; S.p.forEach((x, i) => { x.sum = x.raw = sum(x, i); x.tot += x.sum; });
    S.hist.push({ s: S.p.map(x => x.sum), d: -1 });
    const done = this.done ? this.done() : S.p.some(x => x.tot >= this.goal), all = S.p.map((_, i) => i);
    // الشايب و31 فيها خاسر: إذا وصل أكثر من واحد، الجولة الحاسمة تحدد الخاسر
    if (this.losers) decide(S, done && all.filter(i => S.p[i].tot >= this.goal), false, x => x.val ?? -x.sum);
    else decide(S, done && all, this.high, x => x.sum);
    this.sync();
  }
  common(seat) {
    const S = this.S, end = S.phase === 'end';
    return {
      me: seat, phase: S.phase, round: S.round, hist: S.hist, turn: S.turn, caller: -1, left: S.left, auto: S.auto, ev: S.ev, over: !!S.over, tie: S.tie, winner: S.winner, dbl: false, src: S.src, top: null, drawn: null, show: 0, peek: [], can: {},
      p: S.p.map((x, i) => ({ n: x.n, b: x.b, away: x.away, tot: x.tot, cnt: x.cards.length, cards: i === seat || end ? [...x.cards].sort((a, b) => order(a) - order(b)).map(c => ({ id: c.id, r: c.r, s: c.s })) : [], ...(end ? { sum: x.sum, raw: x.raw } : {}) }))
    };
  }
}

/* ---------- الشايب: تسحب من اللي قبلك وترمي الأزواج، واللي يبقى عنده الشايب يخسر ---------- */
export class Shayeb extends Table {
  get goal() { return KINDS.s.goal; }
  get losers() { return true; }
  deal(list, prev) {
    this.start(list, prev, pack().filter(c => c.r !== 'K' || c.s === 's'), { from: 0, got: null });
    const S = this.S; S.p.forEach((_, i) => this.pairs(i)); S.ev = 'انرمت الأزواج من كل لاعب|وفي شايب واحد بينكم!'; S.turn = this.live(S.turn, 0);
    this.later('begin', SLOW.act); this.sync();
  }
  pairs(i) {
    const x = this.S.p[i], out = [];
    for (const r of RK) { const l = x.cards.filter(c => c.r === r), k = l.length - l.length % 2; if (k) { const g = l.slice(0, k); x.cards = x.cards.filter(c => !g.includes(c)); this.S.pile.push(...g); out.push(r); } }
    return out;
  }
  live(i, d) { const p = this.S.p, n = p.length; if (d === 0) { while (!p[i].cards.length) i = (i + 1) % n; return i; } do i = (i + d + n) % n; while (!p[i].cards.length); return i; }
  begin() {
    const S = this.S; S.got = null;
    if (S.p.filter(x => x.cards.length).length < 2) { const l = S.p.findIndex(x => x.cards.length); return this.score((x, i) => i === l ? 1 : 0); }
    S.from = this.live(S.turn, -1); S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1500 + rnd(900));
  }
  bot() { this.pull(rnd(this.S.p[this.S.from].cards.length)); }
  pull(k, late) {
    const S = this.S, f = S.p[S.from], me = this.cur, c = f.cards.splice(k, 1)[0]; me.cards.push(c); S.src = S.from; S.got = { to: S.turn, r: c.r, s: c.s };
    const pr = this.pairs(S.turn), safe = [S.from, S.turn].filter(i => !S.p[i].cards.length); shuf(me.cards); shuf(f.cards);
    S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} سحب من ${N(S.from)}|${safe.length ? safe.map(N).join(' و') + ' تخلّص من كروته!' : pr.length ? `وطلع له زوج ${pr[0]}` : 'وما طلع له زوج'}`;
    S.phase = 'pause'; this.later('advance', 3300); this.sync();
  }
  advance() { const S = this.S; if (S.p.filter(x => x.cards.length).length > 1) S.turn = this.live(S.turn, 1); this.begin(); }
  act(seat, m) { const S = this.S; if (S?.phase === 'turn' && seat === S.turn && !S.auto && m?.a === 'pull' && Number.isInteger(m.i) && S.p[S.from].cards[m.i]) this.pull(m.i); }
  tick() { const S = this.S; if (!S || !['turn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && S.phase === 'turn' && !S.auto) this.pull(rnd(S.p[S.from].cards.length), true); }
  view(seat) {
    const S = this.S, g = S.got, up = g && (seat === g.to || seat === S.src);
    return { ...this.common(seat), from: S.from, under: S.pile.slice(-6).map(c => ({ id: c.id, r: c.r, s: c.s })), got: up ? { r: g.r, s: g.s, mine: seat === g.to } : null };
  }
}

/* ---------- الكذاب: ترمي مقلوب وتقول الرقم، واللي يشك يكشفك ---------- */
export class Kathab extends Table {
  get goal() { return KINDS.k.goal; }
  deal(list, prev) {
    const packs = list.length > 6 ? 2 : 1; this.start(list, prev, Array.from({ length: packs }, pack).flat(), { packs, rank: null, last: null, said: 0, passes: 0, trust: [], who: -1, lie: false });
    this.begin();
  }
  begin() { const S = this.S; S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1600 + rnd(1000)); }
  throwIn(ids, rank, late) {
    const S = this.S, me = this.cur, g = me.cards.filter(c => ids.includes(c.id)); me.cards = me.cards.filter(c => !g.includes(c)); S.pile.push(...shuf(g));
    if (!S.rank) { S.rank = rank; S.said = 0; } S.said += g.length; S.passes = 0; S.last = { seat: S.turn, cards: g }; S.src = S.turn; S.trust = []; S.phase = 'claim'; S.left = 5;
    S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} رمى ${g.length === 1 ? 'كرت' : g.length === 2 ? 'كرتين' : g.length + ' كروت'}|ويقول إنها ${S.rank}`;
    // البوت يشك إذا عنده كروت تثبت الكذبة، أو يحس فيها
    const max = 4 * S.packs, d = shuf(S.p.map((_, i) => i).filter(i => i !== S.turn && this.isBot(i))).find(i => { const h = S.p[i].cards.filter(c => c.r === S.rank).length; return (h + S.said > max && Math.random() < .5) || Math.random() < .02 + .02 * (g.length - 1) + (me.cards.length ? 0 : .2); });
    S.who = d ?? -1; this.later(d != null ? 'botDoubt' : 'settle', d != null ? 1500 + rnd(2600) : 5000); this.sync();
  }
  botDoubt() { this.doubt(this.S.who); }
  doubt(i) {
    const S = this.S, l = S.last; S.who = i; S.lie = l.cards.some(c => c.r !== S.rank); S.phase = 'show'; S.src = null;
    S.ev = `${N(i)} قال: كذاب!|${S.lie ? `${N(l.seat)} كان يكذب وياخذ الكروت` : `${N(l.seat)} صادق، و${N(i)} ياخذ الكروت`}`; this.later('take', SLOW.show); this.sync();
  }
  take() {
    const S = this.S, l = S.last, loser = S.lie ? l.seat : S.who; if (!S.lie && !S.p[l.seat].cards.length) return this.win(l.seat);
    S.pile.forEach(c => { c.id = ++S.ids; }); S.p[loser].cards.push(...S.pile); S.src = null; S.turn = S.lie ? S.who : l.seat; this.fresh(); S.ev = `${N(loser)} أخذ الكروت، و${N(S.turn)} يبدأ`; this.begin();
  }
  fresh() { Object.assign(this.S, { pile: [], rank: null, last: null, said: 0, passes: 0 }); }
  settle() { const S = this.S; if (!S.p[S.last.seat].cards.length) return this.win(S.last.seat); S.turn = (S.turn + 1) % S.p.length; this.begin(); }
  pass(late) {
    const S = this.S; S.src = null; S.passes++; S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} قال باس`; S.phase = 'pause';
    if (S.passes >= S.p.length - 1) { S.turn = S.last.seat; this.fresh(); S.ev = `الكل باس وانشالت الكروت|${N(S.turn)} يبدأ برقم جديد`; this.later('begin', SLOW.draw); }
    else this.later('advance', 1700);
    this.sync();
  }
  advance() { this.S.turn = (this.S.turn + 1) % this.S.p.length; this.begin(); }
  win(i) { this.S.won = i; this.score(x => x.cards.length); }
  act(seat, m) {
    const S = this.S, me = S?.p[seat]; if (!me || !m) return;
    if (S.phase === 'claim' && seat !== S.last.seat) {
      if (m.a === 'doubt') return this.doubt(seat);
      if (m.a === 'trust' && !S.trust.includes(seat)) { S.trust.push(seat); if (S.next?.f === 'settle' && S.p.every((x, i) => i === S.last.seat || this.isBot(i) || S.trust.includes(i))) this.later('settle', 1500); this.sync(); }
      return;
    }
    if (S.phase !== 'turn' || seat !== S.turn || S.auto) return;
    if (m.a === 'pass' && S.rank) return this.pass();
    if (m.a === 'throw' && Array.isArray(m.ids) && m.ids.length > 0 && m.ids.length <= 4 && new Set(m.ids).size === m.ids.length && m.ids.every(id => me.cards.some(c => c.id === id)) && (S.rank || RK.includes(m.r))) this.throwIn(m.ids, m.r);
  }
  tick() {
    const S = this.S; if (!S || !['turn', 'bot', 'claim'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1);
    if (!S.left && S.phase === 'turn' && !S.auto) { if (S.rank) this.pass(true); else { const c = this.cur.cards[0]; this.throwIn([c.id], c.r, true); } }
  }
  bot() {
    const S = this.S, h = this.cur.cards, by = r => h.filter(c => c.r === r), pick = l => l.slice(0, 4).map(c => c.id);
    if (!S.rank) {
      const best = RK.map(by).sort((a, b) => b.length - a.length)[0], l = [...best]; if (l.length < 3 && h.length > l.length + 2 && Math.random() < .25) l.push(shuf(h.filter(c => !l.includes(c)))[0]);
      return this.throwIn(pick(l), best[0].r);
    }
    const mine = by(S.rank); if (mine.length && Math.random() < .85) return this.throwIn(pick(mine));
    if (Math.random() < (S.said >= 4 * S.packs ? .1 : .42)) return this.throwIn(pick(shuf([...h]).slice(0, 1 + (Math.random() < .3 && h.length > 2 ? 1 : 0)))); this.pass();
  }
  view(seat) {
    const S = this.S, l = S.last, me = S.turn === seat && !S.auto && S.phase === 'turn';
    return {
      ...this.common(seat), rank: S.rank, pileN: S.pile.length, under: S.pile.slice(-6).map(c => ({ id: c.id })), last: l && { seat: l.seat, n: l.cards.length }, open: S.phase === 'show' ? l.cards.map(c => ({ id: 0, r: c.r, s: c.s })) : null, lie: S.phase === 'show' && S.lie, won: S.won,
      can: { play: me, lead: me && !S.rank, doubt: S.phase === 'claim' && seat !== l.seat, trusted: S.trust.includes(seat) }
    };
  }
}
