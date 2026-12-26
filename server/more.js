// الثمانية وواحد وثلاثين. نفس واجهة Table في games.js
import { LIMIT, SLOW, N, rnd, shuf, pack } from "./engine.js";
import { KINDS, Table } from "./games.js";
export const SYM = { h: '♥\uFE0E', d: '♦\uFE0E', s: '♠\uFE0E', c: '♣\uFE0E' }, tag = c => `\u2066${c.r}${SYM[c.s]}\u2069`; // عزل الاتجاه: الرقم ثم الشكل

/* كومة سحب وميدان مكشوف: مشتركة بين اللعبتين */
class Piles extends Table {
  open(list, prev, packs, each, more) {
    const d = shuf(Array.from({ length: packs }, pack).flat()); this.start(list, prev, d.splice(0, list.length * each), { deck: d, ...more });
    d.forEach(c => { c.id = ++this.S.ids; });
  }
  take1() { // إذا خلصت الكومة ينخلط الميدان ويبقى آخر كرت
    const S = this.S; if (!S.deck.length && S.pile.length > 1) { const top = S.pile.pop(); S.pile.forEach(c => { c.id = ++S.ids; }); S.deck = shuf(S.pile); S.pile = [top]; }
    return S.deck.pop();
  }
  get top() { return this.S.pile.at(-1); }
  piles() { const S = this.S; return { top: this.top ? { id: this.top.id, r: this.top.r, s: this.top.s } : null, under: S.pile.slice(-6, -1).map(c => ({ id: c.id, r: c.r, s: c.s })), deckN: S.deck.length }; }
}

/* ---------- الثمانية: ارمِ نفس الرقم أو نفس الشكل. 2 يسحّب، J يخطي، Q يعكس، 8 تغيّر الشكل ---------- */
export class Eight extends Piles {
  get goal() { return KINDS.e.goal; }
  deal(list, prev) {
    const n = list.length; this.open(list, prev, n > 5 ? 2 : 1, n > 6 ? 5 : 7, { dir: 1, drew: false, stuck: 0, to: 0, won: -1, suit: null });
    const S = this.S; S.pile = [S.deck.splice(S.deck.findIndex(c => !['8', '2', 'J', 'Q'].includes(c.r)), 1)[0]]; S.suit = this.top.s; S.ev = `أول كرت ${tag(this.top)}`; this.begin();
  }
  ok(c) { return c.r === '8' || c.r === this.top.r || c.s === this.S.suit; }
  step(i, k = 1) { const n = this.S.p.length; return (i + this.S.dir * k + n * 2) % n; }
  begin() { const S = this.S; S.drew = false; S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1500 + rnd(1000)); }
  go(to, ms) { const S = this.S; S.to = to; S.phase = 'pause'; this.later('advance', ms); this.sync(); }
  advance() { this.S.turn = this.S.to; this.begin(); }
  put(id, suit) {
    const S = this.S, me = S.turn, x = this.cur, i = x.cards.findIndex(c => c.id === id), c = x.cards.splice(i, 1)[0], n = S.p.length;
    S.pile.push(c); S.src = me; S.stuck = 0; S.suit = c.r === '8' ? suit : c.s;
    if (!x.cards.length) { S.won = me; return this.score(y => y.cards.length); }
    const last = x.cards.length === 1 ? `|${N(me)} باقي له كرت واحد!` : ''; let ev = `${N(me)} رمى ${tag(c)}`, to = this.step(me);
    if (c.r === '8') ev += ` وطلب ${SYM[suit]}`;
    if (c.r === 'J') { ev += `، وتخطى ${N(to)}`; to = this.step(me, 2); }
    if (c.r === 'Q') { S.dir *= -1; to = n === 2 ? me : this.step(me); ev += n === 2 ? ' ويلعب مرة ثانية' : ' وانعكس الدور'; }
    if (c.r === '2') { const v = to; let k = 0; for (; k < 2; k++) { const d = this.take1(); if (!d) break; S.p[v].cards.push(d); } ev += `، و${N(v)} يسحب كرتين ويروح دوره`; to = this.step(me, 2); }
    S.ev = ev + last; this.go(to, 'J2Q8'.includes(c.r) || last ? 3000 : 1700);
  }
  draw(late) {
    const S = this.S, c = this.take1(); S.src = null; S.drew = true;
    if (!c) { S.stuck++; if (S.stuck >= S.p.length) { const m = Math.min(...S.p.map(y => y.cards.length)); S.won = S.p.findIndex(y => y.cards.length === m); return this.score(y => y.cards.length); } S.ev = `خلصت الكروت، و${N(S.turn)} باس`; return this.go(this.step(S.turn), 1700); }
    this.cur.cards.push(c); S.stuck = 0;
    if (late || !this.ok(c)) { S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} سحب كرت وباس`; return this.go(this.step(S.turn), 1900); }
    S.ev = `${N(S.turn)} سحب كرت`; if (S.auto) this.later('bot', 1300); this.sync();
  }
  skip() { const S = this.S; S.src = null; S.ev = `${N(S.turn)} سحب كرت وباس`; this.go(this.step(S.turn), 1700); }
  act(seat, m) {
    const S = this.S; if (S?.phase !== 'turn' || seat !== S.turn || S.auto || !m) return;
    if (m.a === 'draw' && !S.drew) return this.draw();
    if (m.a === 'skip' && S.drew) return this.skip();
    if (m.a === 'put') { const c = this.cur.cards.find(x => x.id === m.id); if (c && this.ok(c) && (c.r !== '8' || this.cur.cards.length === 1 || SYM[m.s])) this.put(c.id, SYM[m.s] ? m.s : c.s); }
  }
  tick() { const S = this.S; if (!S || !['turn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (!S.left && S.phase === 'turn' && !S.auto) S.drew ? this.skip() : this.draw(true); }
  bot() {
    const S = this.S, h = this.cur.cards, cnt = s => h.filter(c => c.s === s && c.r !== '8').length, can = h.filter(c => this.ok(c)), near = S.p[this.step(S.turn)].cards.length <= 2;
    if (!can.length) return S.drew ? this.skip() : this.draw();
    const w = c => (c.r === '8' ? -9 : cnt(c.s)) + (near && ['2', 'J', 'Q'].includes(c.r) ? 8 : 0) + Math.random(), c = can.sort((a, b) => w(b) - w(a))[0];
    this.put(c.id, [...'hdsc'].sort((a, b) => cnt(b) - cnt(a))[0]);
  }
  view(seat) {
    const S = this.S, me = S.phase === 'turn' && seat === S.turn && !S.auto;
    return { ...this.common(seat), ...this.piles(), suit: S.suit, dir: S.dir, won: S.won, can: me ? { play: true, draw: !S.drew, skip: S.drew, ids: S.p[seat].cards.filter(c => this.ok(c)).map(c => c.id) } : {} };
  }
}

/* ---------- واحد وثلاثين: 3 كروت، تجمع أعلى مجموع من نفس الشكل ---------- */
export const worth = c => c.r === 'A' ? 11 : 'JQK'.includes(c.r) ? 10 : +c.r;
export const hand31 = l => { // [المجموع، الشكل]. ثلاث متشابهات = 30
  const b = [...'hdsc'].map(s => [l.filter(c => c.s === s).reduce((a, c) => a + worth(c), 0), s]).sort((x, y) => y[0] - x[0])[0];
  return l.length === 3 && l.every(c => c.r === l[0].r) && b[0] < 30 ? [30, ''] : b;
};
export class Thirty extends Piles {
  get goal() { return KINDS.t.goal; }
  deal(list, prev) {
    this.open(list, prev, 1, 3, { caller: -1, count: 0, got: 0, shut: 0, hit: -1 }); const S = this.S; S.pile = [S.deck.pop()]; S.ev = `أول كرت في الميدان ${tag(this.top)}`; this.begin();
  }
  begin() {
    const S = this.S; S.hit = S.p.findIndex(x => hand31(x.cards)[0] === 31); if (S.hit >= 0 || S.caller === S.turn || S.count >= S.p.length * 25) return this.finish();
    S.got = S.shut = 0; S.left = LIMIT; S.auto = this.isBot(S.turn); S.phase = S.auto ? 'bot' : 'turn'; this.sync(); if (S.auto) this.later('bot', 1500 + rnd(900));
  }
  canCall() { const S = this.S; return S.caller < 0 && S.count >= S.p.length; }
  grab(open) {
    const S = this.S, c = open ? S.pile.pop() : this.take1(); this.cur.cards.push(c); S.got = c.id; S.shut = open ? c.id : 0; S.src = null;
    S.ev = open ? `${N(S.turn)} أخذ ${tag(c)} من الميدان` : `${N(S.turn)} سحب من الكومة`; S.phase = S.auto ? 'bot' : 'drawn'; if (S.auto) this.later('bot', 1600); this.sync();
  }
  toss(id, late) { const S = this.S, l = this.cur.cards, c = l.splice(l.findIndex(x => x.id === id), 1)[0]; S.pile.push(c); S.src = S.turn; S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} رمى ${tag(c)}`; this.pass(1700); }
  call() { const S = this.S; S.caller = S.turn; S.src = null; S.ev = `${N(S.turn)} أنهى الجولة!|لكل واحد من الباقين دور أخير`; this.pass(3000); }
  pass(ms) { this.S.phase = 'pause'; this.later('advance', ms); this.sync(); }
  advance() { const S = this.S; S.count++; S.turn = (S.turn + 1) % S.p.length; this.begin(); }
  finish() { // مع أحد 31: الباقين كلهم يخسرون. غير كذا أقل واحد، واللي أنهى وطلع الأقل تنحسب عليه ثنتين
    const S = this.S; S.p.forEach(x => { x.val = hand31(x.cards)[0]; }); const v = S.p.map(x => x.val), lo = Math.min(...v), hi = Math.max(...v);
    this.score((x, i) => hi === 31 ? +(x.val < 31) : x.val > lo || lo === hi ? 0 : i === S.caller ? 2 : 1);
  }
  worst() { const S = this.S, l = this.cur.cards; return l.filter(c => c.id !== S.shut).map(c => [hand31(l.filter(x => x !== c))[0] - worth(c) / 100, c.id]).sort((a, b) => b[0] - a[0])[0]; }
  act(seat, m) {
    const S = this.S; if (seat !== S?.turn || S.auto || !m) return;
    if (S.phase === 'turn') { if (m.a === 'draw') this.grab(false); else if (m.a === 'pickup') this.grab(true); else if (m.a === 'call' && this.canCall()) this.call(); }
    else if (S.phase === 'drawn' && m.a === 'toss' && m.id !== S.shut && this.cur.cards.some(c => c.id === m.id)) this.toss(m.id);
  }
  tick() {
    const S = this.S; if (!S || !['turn', 'drawn', 'bot'].includes(S.phase)) return; S.left = Math.max(0, S.left - 1); if (S.left || S.auto || S.phase === 'bot') return;
    if (S.phase === 'turn') { S.auto = true; this.grab(false); S.auto = false; this.stop(); S.next = null; return this.toss(S.got, true); } this.toss(this.worst()[1], true);
  }
  bot() {
    const S = this.S, l = this.cur.cards; if (l.length === 4) return this.toss(this.worst()[1]);
    const now = hand31(l)[0], wt = Math.max(...l.map(c => hand31([...l.filter(x => x !== c), this.top])[0]));
    if (this.canCall() && now >= 27 - Math.min(5, Math.floor(S.count / S.p.length / 2)) && Math.random() < .8) return this.call();
    this.grab(wt >= now + 4 || wt === 31 || (S.caller >= 0 && wt > now));
  }
  view(seat) {
    const S = this.S, c = this.common(seat), me = seat === S.turn && !S.auto, h = S.p[seat].cards; if (S.phase === 'end') c.p.forEach((x, i) => { x.val = S.p[i].val; });
    return { ...c, ...this.piles(), caller: S.caller, hit: S.hit, sum31: hand31(h), got: me && S.phase === 'drawn' ? S.got : 0, shut: me ? S.shut : 0, can: me ? { turn: S.phase === 'turn', toss: S.phase === 'drawn', call: S.phase === 'turn' && this.canCall() } : {} };
  }
}
