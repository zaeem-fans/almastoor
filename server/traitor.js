// الخاين: لعبة أدوار بالورق. نفس واجهة Table في games.js
import { N, rnd, shuf } from "./engine.js";
import { Table } from "./games.js";
export const KSEC = { night: 25, dawn: 5, mission: 35, reveal: 6, vote: 60, result: 7 };
export const KWIN = 5, KFAIL = 3, KROLE = { x: 'الخاين', d: 'المحقق', g: 'الحارس', w: 'الوفي' };

export class Khayen extends Table {
  deal(list, prev) {
    this.start(list, prev, [], { clean: 0, fail: 0, night: 0, dead: [], picks: {}, cards: null, votes: null, out: -1, guard: -1 });
    const S = this.S, n = S.p.length, roles = shuf([...'x'.repeat(n >= 8 ? 2 : 1), 'd', ...(n >= 6 ? ['g'] : [])].concat(Array(n).fill('w')).slice(0, n));
    S.p.forEach((x, i) => { x.role = roles[i]; x.dead = false; x.seen = {}; x.last = false; x.sum = x.raw = 0; });
    this.toNight();
  }
  get win() { return this.S.p.length >= 8 ? 4 : KWIN; }
  get lose() { return this.S.p.length >= 8 ? 4 : KFAIL; }
  get alive() { return this.S.p.map((x, i) => i).filter(i => !this.S.p[i].dead); }
  // منو المطلوب منه يختار في هالمرحلة
  needs(i) {
    const S = this.S, x = S.p[i]; if (x.dead) return false;
    if (S.phase === 'night') return x.role === 'd' || (S.night > 1 && (x.role === 'x' || x.role === 'g'));
    return S.phase === 'mission' || S.phase === 'vote';
  }
  waiting() { return this.alive.filter(i => this.needs(i) && !this.isBot(i) && !(i in this.S.picks)); }
  stage(phase, ev, f, ms) { const S = this.S; S.phase = phase; S.left = KSEC[phase]; S.ev = ev; this.later(f, ms); this.sync(); }
  // مرحلة فيها اختيار: تخلص إذا اختاروا كلهم أو خلص الوقت
  ask(phase, ev) {
    const S = this.S; S.picks = {}; S.phase = phase; S.left = KSEC[phase]; S.ev = ev;
    if (this.waiting().length) { this.stop(); S.next = null; } else this.later('close', 3500);
    this.sync();
  }
  toNight() { const S = this.S; S.night++; S.cards = null; S.votes = null; S.out = -1; this.ask('night', S.night === 1 ? 'الليلة الأولى أمان، ما حد يطلع فيها' : 'الدنيا ليل... الخاين يختار ضحيته'); }
  toMission() { this.ask('mission', 'خلّص مهمتك قبل لا يخلص الوقت'); }
  toVote() { this.ask('vote', 'تناقشوا بالمايك، وصوّتوا منو الخاين'); }
  // يختار بالنيابة عن البوت أو اللي ما اختار
  auto(i) {
    const S = this.S, x = S.p[i], others = this.alive.filter(j => j !== i), any = l => l[rnd(l.length)];
    if (S.phase === 'mission') return this.canFail(i) && Math.random() < .6 ? 0 : 1;
    if (S.phase === 'night') {
      if (x.role === 'x') return any(others.filter(j => S.p[j].role !== 'x'));
      if (x.role === 'd') { const l = others.filter(j => !(j in x.seen)); return any(l.length ? l : others); }
      return any(this.alive.filter(j => j !== S.guard));
    }
    if (x.role === 'x') return any(others.filter(j => S.p[j].role !== 'x'));
    const known = others.find(j => x.seen[j] === true); if (known !== undefined) return known;
    const human = Object.entries(S.picks).filter(([k, v]) => !this.isBot(+k) && v >= 0 && v !== i && x.seen[v] !== false).map(([, v]) => v);
    if (human.length && Math.random() < .5) return any(human);
    const l = others.filter(j => x.seen[j] !== false); return Math.random() < .35 || !l.length ? -1 : any(l);
  }
  canFail(i) { const x = this.S.p[i]; return x.role === 'x' && !x.last; }
  valid(i, v) {
    const S = this.S, x = S.p[i], to = Number.isInteger(v) && S.p[v] && !S.p[v].dead;
    if (S.phase === 'mission') return v === 1 || (v === 0 && this.canFail(i));
    if (S.phase === 'vote') return v === -1 || (to && v !== i);
    if (x.role === 'x') return to && S.p[v].role !== 'x';
    if (x.role === 'd') return to && v !== i;
    return to && v !== S.guard;
  }
  act(seat, m) {
    const S = this.S; if (m?.a !== 'kp' || !S?.p[seat] || !this.needs(seat) || this.isBot(seat) || seat in S.picks || !this.valid(seat, m.v)) return;
    S.picks[seat] = m.v;
    if (S.phase === 'night' && S.p[seat].role === 'd') S.p[seat].seen[m.v] = S.p[m.v].role === 'x';
    if (!this.waiting().length) this.close(); else this.sync();
  }
  setAway(i, away) { this.S.p[i].away = away; if (away && ['night', 'mission', 'vote'].includes(this.S.phase) && !this.waiting().length && !this.S.next) this.later('close', 2000); this.sync(); }
  close() {
    const S = this.S; if (!['night', 'mission', 'vote'].includes(S.phase)) return; this.stop(); S.next = null;
    for (const i of this.alive) if (this.needs(i) && !(i in S.picks)) {
      // الحقيقي اللي ما لحق: مهمته تنحسب شغل، وصوته تخطّي
      const v = !this.isBot(i) && S.phase === 'mission' ? 1 : !this.isBot(i) && S.phase === 'vote' ? -1 : this.auto(i); if (v === undefined) continue; S.picks[i] = v;
      if (S.phase === 'night' && S.p[i].role === 'd') S.p[i].seen[v] = S.p[v].role === 'x';
    }
    if (S.phase === 'night') this.dawn(); else if (S.phase === 'mission') this.reveal(); else this.count();
  }
  kill(i) { const S = this.S; S.p[i].dead = true; S.dead.push(i); S.out = i; }
  dawn() {
    const S = this.S, by = r => this.alive.filter(i => S.p[i].role === r && i in S.picks).map(i => S.picks[i]);
    const hit = shuf(by('x'))[0], save = by('g')[0]; S.guard = save ?? -1; S.out = -1;
    let ev = 'طلع الصبح، والكل بخير';
    if (S.night > 1 && hit !== undefined) { if (hit === save) ev = 'الحارس أنقذ واحد الليلة!'; else { this.kill(hit); ev = `طلع الصبح... ${N(hit)} طلع من اللعبة|طلع ${KROLE[S.p[hit].role]}`; } }
    this.stage('dawn', ev, 'afterDawn', 5000);
  }
  afterDawn() { if (!this.check()) this.toMission(); }
  reveal() {
    const S = this.S, l = this.alive.map(i => S.picks[i]); this.alive.forEach(i => { if (S.p[i].role === 'x') S.p[i].last = S.picks[i] === 0; });
    S.cards = shuf(l); S.out = -1; const bad = l.filter(v => v === 0).length; if (bad) S.fail++; else S.clean++;
    this.stage('reveal', bad ? `المهمة تخرّبت! (${bad === 1 ? 'كرت تخريب واحد' : bad + ' كروت تخريب'})` : 'المهمة نجحت!', 'afterReveal', 6000);
  }
  afterReveal() { if (!this.check()) this.toVote(); }
  count() {
    const S = this.S, c = {}; let skip = 0; for (const v of Object.values(S.picks)) if (v < 0) skip++; else c[v] = (c[v] || 0) + 1;
    const top = Math.max(0, ...Object.values(c)), w = Object.keys(c).filter(k => c[k] === top).map(Number); S.votes = { ...S.picks }; S.out = -1;
    let ev = 'تعادلت الأصوات، وما حد طلع';
    if (w.length === 1 && top > skip) { this.kill(w[0]); ev = `التصويت طلّع ${N(w[0])}|طلع ${KROLE[S.p[w[0]].role]}`; } else if (skip >= top) ev = 'أغلبكم تخطّى، وما حد طلع';
    this.stage('result', ev, 'afterVote', 7000);
  }
  afterVote() { if (!this.check()) this.toNight(); }
  check() {
    const S = this.S, x = this.alive.filter(i => S.p[i].role === 'x').length;
    const loyal = !x || S.clean >= this.win, bad = !loyal && (S.fail >= this.lose || x >= this.alive.length - x); if (!loyal && !bad) return false;
    S.phase = 'end'; S.next = null; S.over = true; S.winner = bad ? 1 : 0;
    S.why = !x ? 'انكشف الخاين وطلع' : S.clean >= this.win ? `نجحت ${this.win} مهام` : S.fail >= this.lose ? `تخرّبت ${this.lose} مهام` : 'ما بقى أوفياء كفاية';
    S.p.forEach(p => { p.sum = p.raw = (p.role === 'x') === bad ? 1 : 0; p.tot += p.sum; }); S.hist.push({ s: S.p.map(p => p.sum), d: -1 }); this.sync(); return true;
  }
  tick() {
    const S = this.S; if (!S || S.phase === 'end') return; S.left = Math.max(0, S.left - 1);
    if (!S.left && ['night', 'mission', 'vote'].includes(S.phase)) this.close();
  }
  view(seat) {
    const S = this.S, v = this.common(seat), me = S.p[seat], end = S.phase === 'end', spy = me.role === 'x';
    v.p.forEach((x, i) => { const p = S.p[i]; x.dead = p.dead; x.role = end || p.dead || i === seat || (spy && p.role === 'x') ? p.role : ''; x.done = !p.dead && S.phase !== 'night' && i in S.picks; });
    const need = !end && this.needs(seat) && !(seat in S.picks);
    return { ...v, turn: -1, lim: KSEC[S.phase] || 20, clean: S.clean, fail: S.fail, win: this.win, lose: this.lose, night: S.night, out: S.out, why: S.why, cards: S.phase === 'reveal' ? S.cards : null, votes: S.phase === 'result' ? S.votes : null,
      seen: me.role === 'd' ? me.seen : {}, mine: seat in S.picks ? S.picks[seat] : null,
      can: need ? { pick: true, fail: this.canFail(seat), ids: S.phase === 'mission' ? [] : this.alive.filter(i => this.valid(seat, i)) } : {} };
  }
}
