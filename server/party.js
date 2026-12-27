// الحكم والسبعات والذاكرة وطق. نفس واجهة Table في games.js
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

/* ---------- الحكم: السبيت حكم ثابت في كل الجولات، وكل أكلة بنقطة. القيم 5 جولات ---------- */
export class Hokm extends Turns {
  done() { return this.S.round >= 5; }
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
    if (!top) return this.play(can.filter(c => c.s !== 's' && power(c) > 12)[0] || can[rnd(Math.ceil(can.length / 2))]);
    this.play(win.length ? (last || win[0].s === 's' && top.s !== 's' ? win[0] : win.filter(c => c.s === top.s).at(-1) || win[0]) : can[0]);
  }
  view(seat) {
    const S = this.S, v = this.common(seat); v.p.forEach((x, i) => { x.won = S.p[i].won; });
    return { ...v, under: S.trick.map(t => ({ ...pub(t.c), seat: t.seat })), best: S.best, can: this.mine(seat) ? { play: true, ids: this.cur.cards.filter(c => this.ok(c)).map(c => c.id) } : {} };
  }
}

/* ---------- السبعات: ابنِ كل شكل من السبعة طالع ونازل، وأول واحد يخلص يفوز ---------- */
export class Sevens extends Turns {
  get goal() { return KINDS.n.goal; }
  deal(list, prev) {
    this.start(list, prev, pack(), { run: { h: null, d: null, s: null, c: null }, last: 0, won: -1 }); const S = this.S;
    S.turn = S.p.findIndex(x => x.cards.some(c => c.r === '7' && c.s === 'h')); S.ev = `${N(S.turn)} معه ${tag({ r: '7', s: 'h' })} ويبدأ`; this.begin();
  }
  ok(c) { const r = this.S.run[c.s], v = nth(c); return r ? v === r[0] - 1 || v === r[1] + 1 : v === 7; }
  begin() {
    const S = this.S; if (this.cur.cards.some(c => this.ok(c))) return super.begin();
    S.src = null; S.ev = `${N(S.turn)} ما عنده شي، باس`; S.phase = 'pause'; this.later('advance', 1500); this.sync();
  }
  advance() { const S = this.S; S.turn = (S.turn + 1) % S.p.length; this.begin(); }
  play(c, late) {
    const S = this.S, l = this.cur.cards, v = nth(c), r = S.run[c.s]; l.splice(l.indexOf(c), 1); S.run[c.s] = r ? [Math.min(r[0], v), Math.max(r[1], v)] : [7, 7]; S.pile.push(c); S.src = S.turn; S.last = c.id;
    if (!l.length) { S.won = S.turn; return this.score(x => x.cards.length); }
    S.ev = `${late ? 'خلص الوقت! ' : ''}${N(S.turn)} حط ${tag(c)}${l.length === 1 ? `|${N(S.turn)} باقي له كرت واحد!` : ''}`; S.phase = 'pause'; this.later('advance', l.length === 1 ? 2400 : 1200); this.sync();
  }
  move(m) { const c = this.cur.cards.find(x => x.id === m.id); if (m.a === 'play' && c && this.ok(c)) this.play(c); }
  lateMove() { this.play(this.cur.cards.find(c => this.ok(c)), true); }
  bot() { // يفتح الطريق لكروته، ويأخر الكرت اللي ينفع غيره بس
    const l = this.cur.cards, w = c => { const v = nth(c); return l.filter(x => x.s === c.s && x !== c && (v === 7 || (v > 7 ? nth(x) > v : nth(x) < v))).length * 3 + (v === 1 || v === 13 ? 2 : 0) + Math.random(); };
    this.play(l.filter(c => this.ok(c)).sort((a, b) => w(b) - w(a))[0]);
  }
  view(seat) {
    const S = this.S, id = (s, v) => S.pile.find(c => c.s === s && nth(c) === v);
    return { ...this.common(seat), won: S.won, last: S.last, under: S.pile.map(pub), runs: [...'hsdc'].map(s => ({ s, l: S.run[s] ? [...new Set([S.run[s][1], 7, S.run[s][0]])].map(v => pub(id(s, v))) : [] })), can: this.mine(seat) ? { play: true, ids: this.cur.cards.filter(c => this.ok(c)).map(c => c.id) } : {} };
  }
}

/* ---------- الذاكرة: افتح كرتين، وإذا تشابهوا أخذتهم ولعبت مرة ثانية ---------- */
export class Memory extends Turns {
  done() { return this.S.round >= 3; }
  deal(list, prev) {
    this.start(list, prev, [], {}); const S = this.S, half = shuf(RK.flatMap(r => [['h', 'd'], ['s', 'c']].map(q => q.map(s => ({ r, s }))))).slice(0, list.length > 4 ? 18 : 12).flat();
    S.grid = shuf(half).map(c => ({ ...c, by: -1 })); S.open = []; S.seen = {}; S.p.forEach(x => { x.got = 0; }); S.ev = 'كل كرت له واحد مثله بنفس الرقم واللون'; this.begin();
  }
  same(i, j) { const a = this.S.grid[i], b = this.S.grid[j], r = c => 'hd'.includes(c.s); return i !== j && a.r === b.r && r(a) === r(b); }
  flip(i, late) {
    const S = this.S; S.open.push(i); if (Math.random() < .62) S.seen[i] = 1; const [a, b] = S.open;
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

/* ---------- طق: الكروت تنكشف وحدة وحدة، وأول واحد يطق لما يتشابه آخر كرتين ياخذ الكومة ---------- */
export class Slap extends Table {
  done() { return this.S.round >= 3; }
  deal(list, prev) {
    this.start(list, prev, [], { hot: false, lock: [], who: -1, n: 0 }); const S = this.S; S.turn = -1; S.phase = 'go';
    S.deck = shuf([...pack(), ...pack()].filter(c => ['A', 'K', 'Q', 'J', '10', '7'].includes(c.r))); S.deck.forEach(c => { c.id = ++S.ids; }); S.p.forEach(x => { x.got = 0; }); S.ev = 'جهّز إصبعك!|إذا جا كرتين نفس الرقم، طق'; this.later('flip', 3200); this.sync();
  }
  flip() {
    const S = this.S, c = S.deck.pop(); if (!c) return this.score(x => x.got);
    S.hot = S.pile.at(-1)?.r === c.r; S.pile.push(c); S.lock = []; S.phase = 'go'; S.ev = ''; S.n++;
    const b = S.hot && Math.random() < .85 ? shuf(S.p.map((_, i) => i).filter(i => S.p[i].b)) : []; S.who = b[0] ?? -1;
    S.who >= 0 ? this.later('botTap', 750 + rnd(1300)) : this.later('flip', S.hot ? 3000 : 1150 + rnd(700)); this.sync();
  }
  botTap() { this.tap(this.S.who); }
  tap(i) { const S = this.S, k = S.pile.length; S.p[i].got += k; S.pile = []; S.hot = false; S.ev = `${N(i)} طقها!|وأخذ ${k === 2 ? 'كرتين' : k < 11 ? k + ' كروت' : k + ' كرت'}`; S.phase = 'pause'; this.later('flip', 2300); this.sync(); }
  act(seat, m) {
    const S = this.S; if (S?.phase !== 'go' || m?.a !== 'tap' || !S.p[seat] || !S.pile.length || S.lock.includes(seat)) return; if (S.hot) return this.tap(seat);
    S.lock.push(seat); S.p[seat].got = Math.max(0, S.p[seat].got - 2); S.ev = `${N(seat)} استعجل!|راح عليه كرتين`; this.sync();
  }
  tick() {}
  view(seat) {
    const S = this.S, v = this.common(seat); v.p.forEach((x, i) => { x.got = S.p[i].got; });
    return { ...v, under: S.pile.slice(-6).map(pub), pileN: S.pile.length, deckN: S.deck.length, locked: S.lock.includes(seat), can: { tap: S.phase === 'go' && S.pile.length > 0 && !S.lock.includes(seat) } };
  }
}

/* ---------- عندك؟: اطلب من أي لاعب رقم معك منه. الأربع المتشابهة مجموعة، والأكثر مجموعات يفوز ---------- */
export class Ask extends Turns {
  done() { return this.S.round >= 3; }
  deal(list, prev) {
    const all = shuf(pack()), hands = all.splice(0, list.length * (list.length > 3 ? 5 : 7));
    this.start(list, prev, hands, { deck: all, seen: {} }); const S = this.S;
    S.deck.forEach(c => { c.id = ++S.ids; }); S.p.forEach((x, i) => { x.books = 0; this.books(i); }); S.ev = 'اطلب رقم معك منه|اللي يجمع مجموعات أكثر يفوز'; this.begin();
  }
  books(i) {
    const x = this.S.p[i], out = [];
    for (const r of RK) if (x.cards.filter(c => c.r === r).length === 4) { x.cards = x.cards.filter(c => c.r !== r); x.books = (x.books || 0) + 1; out.push(r); }
    return out;
  }
  begin() { // اللي ما عنده كروت يسحب، وإذا خلصت الكومة يتعداه الدور
    const S = this.S, n = S.p.length;
    if (!S.deck.length && S.p.every(x => !x.cards.length)) return this.score(x => x.books || 0);
    for (let k = 0; k < n; k++) { if (!this.cur.cards.length && S.deck.length) this.cur.cards.push(S.deck.pop()); if (this.cur.cards.length) break; S.turn = (S.turn + 1) % n; }
    super.begin();
  }
  targets() { return this.S.p.map((x, i) => i !== this.S.turn && x.cards.length ? i : -1).filter(i => i >= 0); }
  has(i, r) { return this.S.p[i].cards.some(c => c.r === r); }
  ask(t, r, late) {
    const S = this.S, me = S.turn, x = this.cur; (S.seen[me] ||= {})[r] = 1;
    const got = S.p[t].cards.filter(c => c.r === r); let again = got.length > 0;
    let ev = `${late ? 'خلص الوقت! ' : ''}${N(me)} طلب ${r} من ${N(t)}`;
    if (again) { S.p[t].cards = S.p[t].cards.filter(c => c.r !== r); x.cards.push(...got); delete S.seen[t]?.[r]; ev += ` وأخذ ${got.length === 1 ? 'كرت' : got.length === 2 ? 'كرتين' : '3 كروت'}`; }
    else { const c = S.deck.pop(); if (c) { x.cards.push(c); again = c.r === r; } ev += c ? again ? '، وسحب نفس الرقم!' : '، ما عنده فسحب' : '، ما عنده'; }
    const made = this.books(me); if (made.length) { made.forEach(k => { delete S.seen[me][k]; }); ev += `، وكمّل مجموعة ${made.join(' و')}`; }
    if (!again) S.turn = (me + 1) % S.p.length;
    S.ev = `${ev}|${again ? `${N(me)} يلعب مرة ثانية` : `الدور على ${N(S.turn)}`}`; S.phase = 'pause'; this.later('begin', made.length ? 3200 : 2500); this.sync();
  }
  move(m) { if (m.a === 'ask' && this.targets().includes(m.i) && this.has(this.S.turn, m.r)) this.ask(m.i, m.r); }
  auto1(late) { // يطلب من اللي طلب هالرقم قبل، وإلا تخمين
    const S = this.S, t = this.targets(), ranks = shuf([...new Set(this.cur.cards.map(c => c.r))]);
    if (!t.length) { const c = S.deck.pop(); if (c) this.cur.cards.push(c); this.books(S.turn); S.turn = (S.turn + 1) % S.p.length; S.phase = 'pause'; this.later('begin', 1500); return this.sync(); }
    for (const r of ranks) for (const i of t) if (S.seen[i]?.[r] && Math.random() < .7) return this.ask(i, r, late);
    const have = r => this.cur.cards.filter(c => c.r === r).length; ranks.sort((a, b) => have(b) - have(a));
    this.ask(t[rnd(t.length)], ranks[Math.random() < .6 ? 0 : rnd(ranks.length)], late);
  }
  lateMove() { this.auto1(true); }
  bot() { this.auto1(false); }
  view(seat) {
    const S = this.S, v = this.common(seat); v.p.forEach((x, i) => { x.books = S.p[i].books || 0; });
    return { ...v, under: [], deckN: S.deck.length, can: this.mine(seat) ? { ask: true, targets: this.targets() } : {} };
  }
}
