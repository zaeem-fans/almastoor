// واحد وثلاثين. نفس واجهة Table في games.js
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

/* ---------- واحد وثلاثين: 3 كروت، تجمع أعلى مجموع من نفس الشكل ---------- */
export const worth = c => c.r === 'A' ? 11 : 'JQK'.includes(c.r) ? 10 : +c.r;
export const hand31 = l => { // [المجموع، الشكل]. ثلاث متشابهات = 30
  const b = [...'hdsc'].map(s => [l.filter(c => c.s === s).reduce((a, c) => a + worth(c), 0), s]).sort((x, y) => y[0] - x[0])[0];
  return l.length === 3 && l.every(c => c.r === l[0].r) && b[0] < 30 ? [30, ''] : b;
};
export class Thirty extends Piles {
  get goal() { return KINDS.t.goal; }
  get losers() { return true; }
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
    const S = this.S, l = this.cur.cards; if (l.length === 4) { const any = l.filter(c => c.id !== S.shut); return this.toss(Math.random() < .35 ? any[rnd(any.length)].id : this.worst()[1]); }
    const now = hand31(l)[0], wt = Math.max(...l.map(c => hand31([...l.filter(x => x !== c), this.top])[0]));
    if (this.canCall() && now >= 21 && Math.random() < .5) return this.call(); // يستعجل وينهي ومجموعه قليل
    this.grab(Math.random() < .5 && (wt >= now + 4 || wt === 31));
  }
  view(seat) {
    const S = this.S, c = this.common(seat), me = seat === S.turn && !S.auto, h = S.p[seat].cards; if (S.phase === 'end') c.p.forEach((x, i) => { x.val = S.p[i].val; });
    return { ...c, ...this.piles(), caller: S.caller, hit: S.hit, sum31: hand31(h), got: me && S.phase === 'drawn' ? S.got : 0, shut: me ? S.shut : 0, can: me ? { turn: S.phase === 'turn', toss: S.phase === 'drawn', call: S.phase === 'turn' && this.canCall() } : {} };
  }
}
