// محرك اللعبة: نفسه يشتغل في المتصفح (ضد البوتات) وعلى الخادم (غرف الأونلاين)
export const LIMIT = 20, GOAL = 70, MAXBURN = 4;
export const SLOW = { turn: 2400, draw: 3600, act: 4400, show: 4600 };
export const RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const red = c => c.s === 'h' || c.s === 'd' || c.s === 'R';
export const joker = c => c.r === 'JK';
export const val = c => c.r === 'A' ? 1 : c.r === '10' ? (red(c) ? 0 : 10) : 'JQK'.includes(c.r) ? 10 : +c.r;
export const label = c => joker(c) ? (red(c) ? 'الجوكر الأحمر' : 'الجوكر الأسود') : `${c.r} ${red(c) ? 'أحمر' : 'أسود'}`;
export const rnd = n => Math.floor(Math.random() * n);
export const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pack = () => [...'hdsc'].flatMap(s => RK.map(r => ({ r, s, k: [] })));
export const N = i => `§${i}§`;

// نهاية القيم. التعادل على الفوز يفتح جولة حاسمة يتنافس فيها المتعادلين بس، وتتكرر لين يبقى واحد
export function decide(S, done, hi, val) {
  const cand = S.tie || (done ? done : null); S.over = false; S.winner = null; if (!cand) return;
  const by = S.tie ? i => val(S.p[i]) : i => S.p[i].tot, best = (hi ? Math.max : Math.min)(...cand.map(by)), w = cand.filter(i => by(i) === best);
  if (w.length > 1) S.tie = w; else { S.over = true; S.winner = w[0]; }
}

export class Game {
  // sync: ينادى بعد كل تغيير. online: وقت محدد لحفظ الكروت
  constructor({ sync, online }) { this.sync = sync; this.online = online; this.S = null; this.T = 0; }
  get cur() { return this.S.p[this.S.turn]; }
  stop() { clearTimeout(this.T); }
  resume() { const n = this.S?.next; if (n) this.later(n.f, n.ms); }
  later(f, ms) { this.stop(); this.S.next = { f, ms }; this.T = setTimeout(() => { this.S.next = null; this[f](); }, ms); }
  add(j, c) { const l = this.S.p[j].cards; c.n = Math.max(4, ...l.map(x => x.n || 0)) + 1; l.push(c); } // المكان الفاضي يبقى فاضي، والكرت الزايد رقمه 5 وطالع
  newId() { return ++this.S.ids; } // المعرّف ما يدل على الكرت

  /* ---------- بداية الجولة ---------- */
  deal(list, prev) {
    this.stop();
    const packs = 2, d = []; // شدّتين دايماً، مهما كان عدد اللاعبين
    for (let q = 0; q < packs; q++) d.push(...pack(), { r: '10', s: 'h', k: [] }, { r: '10', s: 'd', k: [] }); // 10 الحمراء (صفر) مضاعفة: 4 في كل شدّة
    shuf(d);
    const p = list.map(x => ({ n: x.n, b: !!x.b, away: !!x.away, tot: x.tot || 0, cards: d.splice(0, 4).map((c, i) => (c.n = i + 1, c)), ok: false, peek: [] }));
    d.push({ r: 'JK', s: 'R', k: [] }, { r: 'JK', s: 'B', k: [] }); // جوكرين بس
    shuf(d);
    const round = prev ? prev.round + 1 : 1;
    const S = this.S = {
      ids: 0, p, deck: d, disc: [], round, hist: prev ? prev.hist : [], turn: (round - 1) % p.length, count: 0, tie: prev?.tie || null, winner: null, caller: -1, phase: 'peek', left: LIMIT,
      auto: false, drawn: null, kk: false, more: false, again: false, looked: 0, fresh: null, pick: 0, show: 0, wrong: false, ev: '', next: null
    };
    for (const c of shuf([...d, ...p.flatMap(x => x.cards)])) c.id = this.newId();
    p.forEach((x, i) => { if (this.isBot(i)) this.know(i); });
    p.every(x => x.ok) ? this.begin() : this.sync();
  }
  isBot(i) { const x = this.S.p[i]; return x.b || x.away; }
  know(i) { const x = this.S.p[i]; x.cards.slice(0, 2).forEach(c => { if (!c.k.includes(i)) c.k.push(i); }); x.peek = []; x.ok = true; }
  next() {
    const S = this.S; if (S?.phase !== 'end') return;
    S.over ? this.deal(S.p.map(x => ({ ...x, tot: 0 }))) : this.deal(S.p, S);
  }

  /* ---------- الأدوار ---------- */
  begin() {
    const S = this.S;
    if (S.caller === S.turn) return this.reveal();
    Object.assign(S, { b2: null, drawn: null, looked: 0, kk: false, more: false, again: false, left: LIMIT, auto: this.isBot(S.turn) });
    S.phase = S.auto ? 'bot' : 'turn'; this.sync();
    if (S.auto) this.later('bot', SLOW.turn);
  }
  end() {
    const S = this.S; S.p.forEach(x => x.peek = []); S.drawn = null;
    if (S.more) { // بعد الـK: خلص من الكرت الأول، الحين الثاني
      S.more = false;
      if (S.auto) { S.phase = 'bot'; S.again = true; this.later('bot', SLOW.act); } else S.phase = 'second';
      return this.sync();
    }
    S.phase = 'pause'; this.later('advance', SLOW.act); this.sync();
  }
  advance() { const S = this.S; S.count++; S.turn = (S.turn + 1) % S.p.length; this.begin(); }
  take(noJoker) {
    const S = this.S;
    if (!S.deck.length || (noJoker && S.deck.every(joker))) {
      const top = S.disc.pop(); S.disc.forEach(c => { c.k = []; c.id = this.newId(); });
      S.deck = shuf(S.deck.concat(S.disc)); S.disc = top ? [top] : [];
      if (!S.deck.some(c => !joker(c))) S.deck.push(...shuf(pack()).map(c => ({ ...c, id: this.newId() }))); // خلصت الكروت كلها
    }
    let i = S.deck.length - 1; if (noJoker) while (i > 0 && joker(S.deck[i])) i--;
    return S.deck.splice(i, 1)[0];
  }
  toss(c) { const S = this.S; S.disc.push(c); S.fresh = joker(c) ? null : c.r; S.pick = 0; }
  all() { return this.S.p.map((_, i) => i); }

  /* ---------- الحركات ---------- */
  swap(i) { const S = this.S, c = S.drawn, o = this.cur.cards[i]; c.k = [S.turn]; c.n = o.n; this.cur.cards[i] = c; this.toss(o); S.pick = o.id; S.ev = `${N(S.turn)} بدّل كرت رقم ${o.n}، وطلع ${label(o)}`; this.end(); }
  drop(late) { const S = this.S, c = S.drawn; this.toss(c); if (!joker(c)) S.pick = c.id; S.ev = late ? `خلص وقت ${N(S.turn)}!|انرمى ${label(c)}` : `${N(S.turn)} رمى ${label(c)}`; this.end(); }
  pickup(i) { const S = this.S, c = S.disc.pop(), o = this.cur.cards[i]; c.k = this.all(); c.n = o.n; this.cur.cards[i] = c; this.toss(o); S.pick = o.id; S.ev = `${N(S.turn)} أخذ ${label(c)} من الميدان، وطلع من يده ${label(o)}`; this.end(); }
  burn(i) {
    const S = this.S, p = this.cur, c = p.cards[i], two = S.phase === 'burn2' || !!S.b2, was = two ? S.b2 : S.fresh, k = two ? (S.nb || 1) + 1 : 1; S.pick = 0; S.b2 = null;
    if (c.r === was) { 
      S.fresh = was; p.cards.splice(i, 1); S.disc.push(c); S.ev = `${N(S.turn)} حرق ${two ? ['الثاني', 'الثالث', 'الرابع'][k - 2] : 'كرت رقم ' + c.n}: ${label(c)}!|باقي عنده ${p.cards.length}`;
      S.nb = k; if (k >= MAXBURN || !p.cards.length) return this.end();
      if (S.auto) { // البوت يكمل الحرق أحياناً بس، وإذا يعرف إن عنده نفس الرقم
        if (Math.random() > .4 || !p.cards.some(x => x.k.includes(S.turn) && x.r === was && val(x) > 0)) return this.end();
        S.b2 = was; this.later('burnMore', SLOW.act); return this.sync();
      }
      S.b2 = was; S.phase = 'burn2'; S.left = LIMIT; return this.sync();
    }
    // غلط: الرقم يظل في الميدان واللي بعده يقدر يحرقه، إلا إذا انحرق منه قبل الغلط: الثالث ما يحرق
    S.fresh = two ? null : was; c.k = this.all(); S.show = c.id; S.phase = 'show'; S.ev = `${N(S.turn)} رمى بالغلط!|هذا ${label(c)} مو ${was}`; this.later('penalty', SLOW.show); this.sync();
  }
  burnMore() { const S = this.S; const i = this.cur.cards.findIndex(x => x.k.includes(S.turn) && x.r === S.b2); i < 0 ? this.enough() : this.burn(i); }
  enough() { this.S.b2 = null; this.end(); }
  penalty() { const S = this.S, c = this.take(true); S.show = 0; c.k = []; this.add(S.turn, c); S.pick = S.disc.at(-1)?.id || 0; S.ev = `انزاد على ${N(S.turn)} كرت|وانتقل الدور للي بعده`; this.end(); }
  jack(i, j, h) { const S = this.S, A = this.cur.cards, B = S.p[j].cards; [A[i], B[h]] = [B[h], A[i]]; [A[i].n, B[h].n] = [B[h].n, A[i].n]; this.toss(S.drawn); S.ev = `${N(S.turn)} بدّل كرته ${A[i].n} مع كرت ${B[h].n} عند ${N(j)}`; this.end(); }
  red(j) { const S = this.S, c = this.take(true); c.k = []; this.add(j, c); this.toss(S.drawn); S.ev = `جوكر أحمر! ${N(S.turn)} زاد ${N(j)} كرت من التوزيعة`; this.end(); }
  black(i, j) { const S = this.S, c = this.cur.cards.splice(i, 1)[0]; this.add(j, c); this.toss(S.drawn); S.ev = `جوكر أسود! ${N(S.turn)} عطى ${N(j)} كرت من كروته`; this.end(); }
  two() { const S = this.S; S.kk = S.more = true; this.toss(S.drawn); S.drawn = this.take(); S.ev = `${N(S.turn)} طلع له K، وبيسحب كرتين`; this.sync(); }
  second() { const S = this.S; S.left = LIMIT; S.drawn = this.take(); S.phase = 'drawn'; this.sync(); }
  // يعلن الإنهاء ويكمل دوره عادي، والجولة تنتهي عند اللاعب اللي قبله
  call() { const S = this.S; S.caller = S.turn; S.ev = `${N(S.turn)} أنهى الجولة!|يلعب دوره، والباقين لهم دور أخير`; if (S.auto) this.later('bot', SLOW.act); this.sync(); }
  canCall() { const S = this.S; return S.caller < 0 && S.count >= S.p.length * 3; }
  canPick() { const S = this.S; return !!S.pick && S.disc.at(-1)?.id === S.pick && this.cur.cards.length > 0; }
  canBurn() { return !!this.S.fresh && this.cur.cards.length > 0; }
  canK() { return this.S.drawn?.r === 'K' && !this.S.kk; }
  canLook() { const S = this.S; return S.drawn?.r === 'Q' && S.looked !== S.drawn.id && this.cur.cards.length > 0; }
  canJack() { const S = this.S; return S.drawn?.r === 'J' && !S.kk && this.cur.cards.length > 0 && S.p.some((x, i) => i !== S.turn && x.cards.length); }
  reveal() {
    const S = this.S; S.phase = 'end'; S.next = null;
    S.p.forEach(x => { x.raw = x.sum = x.cards.reduce((a, c) => a + val(c), 0); });
    const low = Math.min(...S.p.map(x => x.raw)), k = S.p[S.caller]; S.p.forEach(x => { if (x.raw === low || x.raw < k.raw) x.sum = 0; }); // صفر لأقل مجموع، ولكل من هو أقل من اللي أنهى الجولة
    S.dbl = S.p.some(x => x.raw < k.raw); if (S.dbl) k.sum *= 2; // فيه أحد أقل من اللي أنهى الجولة
    S.p.forEach(x => x.tot += x.sum);
    S.hist.push({ s: S.p.map(x => x.sum), d: S.dbl ? S.caller : -1 }); decide(S, S.p.some(x => x.tot >= GOAL) && this.all(), false, x => x.sum); this.sync();
  }

  /* ---------- طلب من لاعب: يتأكد إنه دوره وإن الحركة مسموحة ---------- */
  act(seat, m) {
    const S = this.S, me = S?.p[seat]; if (!me || !m) return;
    const own = i => Number.isInteger(i) && i >= 0 && i < me.cards.length, foe = j => Number.isInteger(j) && j !== seat && !!S.p[j];
    if (S.phase === 'peek') {
      if (me.ok) return;
      if (m.a === 'peek' && own(m.i) && me.peek.length < 2 && !me.peek.includes(m.i)) { me.peek.push(m.i); me.cards[m.i].k.push(seat); this.sync(); }
      if (m.a === 'memo' && me.peek.length === 2) { me.ok = true; me.peek = []; S.p.every(x => x.ok) ? this.begin() : this.sync(); }
      return;
    }
    if (seat !== S.turn || S.auto) return;
    if (S.phase === 'turn') {
      if (m.a === 'draw') { S.fresh = null; S.pick = 0; S.drawn = this.take(); S.phase = 'drawn'; this.sync(); }
      else if (m.a === 'pickup' && this.canPick() && own(m.i)) this.pickup(m.i);
      else if (m.a === 'burn' && this.canBurn() && own(m.i)) this.burn(m.i);
      else if (m.a === 'call' && this.canCall()) this.call();
    } else if (S.phase === 'burn2') { if (m.a === 'burn' && own(m.i)) this.burn(m.i); else if (m.a === 'enough') this.enough(); }
    else if (S.phase === 'second') { if (m.a === 'second') this.second(); }
    else if (S.phase === 'drawn') {
      const c = S.drawn;
      if (joker(c)) {
        if (red(c)) { if (m.a === 'red' && foe(m.j)) this.red(m.j); }
        else if (!me.cards.length) { if (m.a === 'drop') this.drop(); }
        else if (m.a === 'black' && own(m.i) && foe(m.j)) this.black(m.i, m.j);
      } else if (m.a === 'drop') this.drop();
      else if (m.a === 'swap' && own(m.i)) this.swap(m.i);
      else if (m.a === 'two' && this.canK()) this.two();
      else if (m.a === 'look' && this.canLook() && own(m.i)) { const x = me.cards[m.i]; if (!x.k.includes(seat)) x.k.push(seat); me.peek = [m.i]; S.looked = c.id; this.sync(); }
      else if (m.a === 'jack' && this.canJack() && own(m.i) && foe(m.j) && Number.isInteger(m.h) && S.p[m.j].cards[m.h]) this.jack(m.i, m.j, m.h);
    }
  }
  tick() { // كل ثانية
    const S = this.S; if (!S) return;
    const mine = !S.auto && ['turn', 'drawn', 'second', 'burn2'].includes(S.phase), mem = this.online && S.phase === 'peek';
    if (!mine && !mem && S.phase !== 'bot') return;
    S.left = Math.max(0, S.left - 1); if (S.left) return;
    if (mem) { S.p.forEach(x => { x.ok = true; x.peek = []; }); return this.begin(); }
    if (!mine) return;
    if (S.phase === 'burn2') return this.enough();
    S.more = S.again = false;
    if (!S.drawn) { S.fresh = null; S.pick = 0; S.drawn = this.take(); }
    this.drop(true);
  }
  setAway(i, away) {
    const S = this.S, x = S.p[i]; x.away = away;
    if (away && S.phase === 'peek' && !x.ok) { this.know(i); if (S.p.every(y => y.ok)) return this.begin(); }
    this.sync();
  }

  /* ---------- البوت: يلعب باللي يعرفه بس ---------- */
  bot() {
    const S = this.S, me = S.turn, p = this.cur, est = c => c.k.includes(me) ? val(c) : 6.2;
    const best = () => p.cards.reduce((b, c, i) => b < 0 || est(c) > est(p.cards[b]) ? i : b, -1);
    const unk = p.cards.filter(c => !c.k.includes(me)), sum = p.cards.reduce((a, c) => a + est(c), 0);
    if (S.again) { S.again = false; S.drawn = this.take(); this.later('bot', SLOW.draw); return this.sync(); }
    if (!S.drawn) {
      if (S.fresh) {
        const b = p.cards.findIndex(c => c.k.includes(me) && c.r === S.fresh && val(c) > 0);
        if (b >= 0 && Math.random() < .5) return this.burn(b); // ينسى نص المرات
        if (unk.length && S.caller < 0 && Math.random() < .12) return this.burn(p.cards.indexOf(unk[0])); // يجرّب حظه
      }
      if (this.canCall() && unk.length < 3 && sum <= 12 + S.count / S.p.length * .5 && Math.random() < .5) return this.call(); // يستعجل وينهي ومجموعه عالي
      if (this.canPick()) { const v = val(S.disc.at(-1)), b = best(); if (v <= 4 && est(p.cards[b]) - v > 2 && Math.random() < .4) return this.pickup(b); }
      S.fresh = null; S.pick = 0; S.drawn = this.take(); this.later('bot', SLOW.draw); return this.sync();
    }
    if (this.canK()) { this.later('bot', SLOW.act); return this.two(); }
    const c = S.drawn, sloppy = Math.random() < .35, i = sloppy && p.cards.length ? rnd(p.cards.length) : best(); // مرات يلخبط بين كروته
    const foes = shuf(this.all().filter(j => j !== me)).sort((a, b) => S.p[a].cards.length - S.p[b].cards.length);
    const tgt = shuf([...foes])[0]; // ما يقصد المتصدر
    if (joker(c)) return red(c) ? this.red(tgt) : p.cards.length ? this.black(i, tgt) : this.drop();
    if (c.r === 'Q' && unk.length) { shuf(unk)[0].k.push(me); this.toss(c); S.ev = `${N(me)} طلع له Q وشاف كرت واحد من كروته`; return this.end(); }
    if (this.canJack() && Math.random() < .4) {
      const o = []; S.p.forEach((x, j) => j !== me && x.cards.forEach((y, h) => o.push([est(y) + Math.random() * .1, j, h]))); o.sort((a, b) => a[0] - b[0]);
      if (est(p.cards[i]) - o[0][0] > 1.5) return this.jack(i, o[0][1], o[0][2]);
    }
    if (i >= 0 && val(c) < est(p.cards[i]) - (p.cards[i].k.includes(me) ? 0 : 1) && Math.random() < .75) this.swap(i); else this.drop();
  }

  /* ---------- اللي يشوفه لاعب واحد: كروت غيره بدون قيمها ---------- */
  view(seat) {
    this.S.p.forEach(x => x.cards.forEach((c, h) => { c.n ??= h + 1; })); // قيم انحفظ قبل الترقيم
    const S = this.S, end = S.phase === 'end', mine = S.turn === seat && !S.auto, up = c => ({ id: c.id, r: c.r, s: c.s });
    return {
      me: seat, phase: S.phase, round: S.round, hist: S.hist, turn: S.turn, caller: S.caller, left: S.left, auto: S.auto, ev: S.ev, kk: S.kk, more: S.more, over: !!S.over, tie: S.tie, winner: S.winner, dbl: !!S.dbl,
      p: S.p.map((x, i) => ({
        n: x.n, b: x.b, away: x.away, ok: x.ok, tot: x.tot, ...(end ? { sum: x.sum, raw: x.raw } : {}),
        cards: x.cards.map((c, h) => ({ ...(end || c.id === S.show || (i === seat && x.peek.includes(h)) ? up(c) : { id: c.id }), n: c.n, pub: S.p.every((_, j) => c.k.includes(j)), seen: i === seat && c.k.includes(seat) }))
      })),
      top: S.disc.length ? up(S.disc.at(-1)) : null, under: S.disc.slice(-5, -1).map(up), show: S.show, peek: S.p[seat].peek,
      drawn: S.drawn ? (mine ? up(S.drawn) : { id: S.drawn.id }) : null,
      can: mine ? { pick: S.phase === 'turn' && this.canPick(), burn: S.phase === 'turn' && this.canBurn() ? S.fresh : S.phase === 'burn2' ? S.b2 : null, call: S.phase === 'turn' && this.canCall(), k: this.canK(), look: this.canLook(), jack: this.canJack() } : {}
    };
  }
}
