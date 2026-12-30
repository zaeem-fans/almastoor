// غرف المستور: كل غرفة Durable Object يدير اللعب، ويرسل لكل لاعب اللي يحق له يشوفه بس
import { Khayen } from "./traitor.js";
import { DurableObject } from "cloudflare:workers";
import { Game } from "./engine.js";
import { Shayeb, Kathab, KINDS } from "./games.js";
import { Jackaroo } from "./jackaroo.js";
import { Hokm, Memory } from "./party.js";
const PLAY = { m: Game, s: Shayeb, k: Kathab, c: Hokm, d: Memory, j: Jackaroo, t: Khayen };
const MAX = 10, KEEP = 30 * 60e3, JSEAT = [0, 2, 1, 3];

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.ws = new Map(); this.r = null; this.g = null; this.iv = 0; this.vid = 0;
    ctx.blockConcurrencyWhile(async () => {
      this.r = await ctx.storage.get("r") || null;
      if (this.r && !PLAY[this.r.kind || "m"]) { this.r.kind = "m"; this.r.S = null; } // غرفة على لعبة انحذفت
      if (this.r) { this.r.ps.forEach(p => p.on = false); if (this.r.S) { this.game(); this.g.S = this.r.S; this.g.S.p.forEach((x, i) => { if (this.r.ps[i] && !this.r.ps[i].left) x.away = true; }); } }
    });
  }
  game() { this.g = new (PLAY[this.r.kind] || Game)({ online: true, sync: () => { this.r.S = this.g.S; this.score(); this.push(); } }); }
  score() { // لوحة الترتيب: قيم خلص وفيه لاعبين حقيقيين على الأقل
    const S = this.g.S, kind = this.r.kind || "m"; if (kind === "t" || !S?.over || S.phase !== "end" || S.scored) return;
    S.scored = true;
    const won = i => kind === "t" ? (S.p[i].role === "x") === (S.winner === 1) : kind === "s" ? i !== S.winner : kind === "j" ? i % 2 === S.winner : i === S.winner;
    const all = S.p.map((x, i) => ({ n: x.n, b: x.b, w: won(i) })).filter(x => !x.b);
    const list = all.filter(x => !/^(أنت|لاعب)( \d+)?$/.test(x.n) && !(x.n in {})).map(x => [x.n, x.w]);
    if (S.winner != null && all.length >= 2 && list.length) this.ctx.waitUntil(this.env.VISITS.get(this.env.VISITS.idFromName("board")).add(kind, list));
  }
  async fetch() {
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const bye = () => { const id = this.ws.get(ws)?.id; if (!this.ws.delete(ws) || !id) return; this.off(id); };
    ws.addEventListener("message", e => { try { this.msg(ws, e.data); } catch (x) { console.error(x); } });
    ws.addEventListener("close", bye); ws.addEventListener("error", bye);
    if (this.ws.size > 30) ws.close(1013, "busy"); else this.ws.set(ws, { id: null, at: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  cap() { return KINDS[this.r.kind || "m"].max || MAX; }
  host() { const a = this.r.ps.filter(p => !p.left); return (a.find(p => p.id === this.r.host && p.on) || a.find(p => p.on) || a[0])?.id; }
  waiters() { return this.r.S ? this.r.ps.slice(this.r.S.p.length) : []; }
  note(f) { for (const [ws, c] of this.ws) { const x = c.id && f(c.id); if (x) this.send(ws, { t: "n", x }); } }
  next() { // اللي ينتظرون ينزلون مع الجولة الجديدة بمتوسط مجموع اللاعبين
    const r = this.r, S = this.g.S; if (S?.phase !== "end") return;
    const n = S.p.length, avg = Math.floor(S.p.reduce((a, x) => a + x.tot, 0) / n), w = r.ps.slice(n).filter(p => p.on);
    r.ps = [...r.ps.slice(0, n), ...w];
    for (const p of w) { S.p.push({ n: p.n, b: false, away: false, tot: avg, cards: [], peek: [], sum: 0, raw: 0 }); S.hist.forEach(h => h.s.push(null)); }
    if (w.length) this.note(id => w.some(p => p.id === id) ? (S.over || !avg ? "دخلت معهم!" : `دخلت معهم، وتبدأ بمجموع ${avg}`) : `${w.map(p => p.n).join(" و")} ${w.length > 1 ? "دخلوا" : "دخل"} معكم`);
    this.g.next();
  }
  late(id, n) { // دخل والقيم شغال: ياخذ مكان بوت بكروته ومجموعه، وإذا ما في بوت ينتظر الجولة الجاية
    const r = this.r, S = this.g.S; let i = r.ps.findIndex((p, k) => p.left && k < S.p.length);
    const bot = i < 0 && r.ps.length < S.p.length; if (bot) { i = r.ps.length; r.bots = Math.max(0, r.bots - 1); }
    if (i < 0) { if (r.ps.length >= this.cap()) return -1; this.note(() => `${n} دخل الغرفة، ويلعب معكم من الجولة الجاية`); return r.ps.push({ id, n, on: false }) - 1; }
    const x = S.p[i], was = x.n, all = c => S.p.every((_, j) => c.k?.includes(j)); r.ps[i] = { id, n, on: false };
    S.p.forEach(p => p.cards.forEach(c => { if (c.k && !all(c)) c.k = c.k.filter(k => k !== i); })); // ما يعرف اللي شافه البوت
    Object.assign(x, { n, b: false, peek: [] }); if (S.phase === "peek") x.ok = false;
    this.note(() => `${n} دخل مكان ${was}`); this.took = `أخذت مكان ${was}، بكروته ومجموعه`;
    return i;
  }
  push() {
    const r = this.r, h = this.host(); this.ctx.storage.put("r", r);
    const seat = c => r.ps.findIndex(p => p.id === c.id && !p.left), vo = [...this.ws.values()].map(c => ({ v: c.v, s: seat(c), mic: !!c.mic, n: r.ps[seat(c)]?.n })).filter(x => x.v && x.s >= 0);
    for (const [ws, c] of this.ws) {
      const i = seat(c); if (i < 0) continue;
      const base = { kind: r.kind || "m", you: c.v, vo, code: r.code, host: c.id === h, hostName: r.ps.find(p => p.id === h)?.n, wait: this.waiters().map(p => p.n) };
      if (r.S && i >= r.S.p.length) { // دخل متأخر وما في مكان بوت: ينتظر الجولة الجاية، ويشوف المجموع بس
        this.send(ws, { t: "w", ...base, me: i, end: r.S.phase === "end", round: r.S.round, ps: [...r.S.p.map(x => ({ n: x.n, tot: x.tot })), ...this.waiters().map(p => ({ n: p.n, wait: true }))] }); continue;
      }
      this.send(ws, r.S ? { t: "g", ...base, v: this.g.view(i) } : { t: "l", ...base, me: i, bots: r.bots, ps: r.ps.map(p => ({ n: p.n, on: p.on, host: p.id === h })) });
    }
  }
  clock() {
    const on = this.r?.S && this.r.ps.some(p => p.on);
    if (on && !this.iv) { this.g.resume(); this.iv = setInterval(() => { this.g.tick(); const t = Date.now(); for (const [ws, c] of this.ws) if (t - c.at > 70e3) { this.ws.delete(ws); try { ws.close(4002, "idle"); } catch {} if (c.id) this.off(c.id); } }, 1000); }
    // الخاين: البوتات تمشي وأماكن اللاعبين توصل للكل
    if (on && this.g.step && !this.iv2) this.iv2 = setInterval(() => this.walk(), 150);
    if (!on && this.iv) { clearInterval(this.iv); this.iv = 0; clearInterval(this.iv2); this.iv2 = 0; this.g?.stop(); }
  }
  walk() {
    const g = this.g; if (!g?.step || !this.r?.S) return;
    const moved = g.step(), snap = g.snap; g.snap = undefined; if (!moved && snap === undefined) return;
    for (const [ws, c] of this.ws) { const i = this.r.ps.findIndex(p => p.id === c.id && !p.left); if (i >= 0 && i < this.r.S.p.length) this.send(ws, { t: "p", l: g.positions(i), snap: snap === i }); }
  }
  off(id) { // انقطع: مكانه محفوظ، والبوت يلعب عنه لين يرجع
    const r = this.r; if (!r || [...this.ws.values()].some(c => c.id === id)) return;
    const i = r.ps.findIndex(p => p.id === id); if (i < 0) return;
    r.ps[i].on = false;
    if (!r.ps.some(p => p.on)) { this.clock(); this.ctx.storage.put("r", r); this.ctx.storage.setAlarm(Date.now() + KEEP); return; }
    if (r.S && i < r.S.p.length) this.g.setAway(i, true); else this.push();
  }
  async alarm() { if (this.ws.size && this.r?.ps.some(p => p.on)) return; this.g?.stop(); this.r = this.g = null; await this.ctx.storage.deleteAll(); }
  toLobby() { const r = this.r; this.g?.stop(); clearInterval(this.iv); this.iv = 0; clearInterval(this.iv2); this.iv2 = 0; this.g = null; r.S = null; if (r.kind === "j" && r.ps.length >= 4) r.ps = [...JSEAT.map(i => r.ps[i]), ...r.ps.slice(4)]; r.ps = r.ps.filter(p => !p.left && p.on); r.bots = Math.min(r.bots, this.cap() - r.ps.length); this.push(); }
  msg(ws, data) {
    const c = this.ws.get(ws); if (!c || typeof data !== "string" || data.length > (data.startsWith('{"a":"v"') ? 12000 : 600)) return;
    let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== "object") return;
    c.at = Date.now(); if (m.a === "ping") return this.send(ws, { t: "pong" });
    if (m.a === "join") return this.join(ws, c, m);
    const r = this.r, i = r ? r.ps.findIndex(p => p.id === c.id && !p.left) : -1; if (!c.id || i < 0) return;
    if (m.a === "mic") { c.mic = m.on === true; return this.push(); }
    if (m.a === "v") { // تعارف الصوت بين لاعبين: يوصل مثل ما هو، والصوت نفسه ما يمر من هنا
      if (c.at - (c.w || 0) > 10e3) { c.w = c.at; c.n = 0; } if (++c.n > 400) return;
      for (const [w, x] of this.ws) if (x.v === m.to && x !== c && x.id) this.send(w, { t: "v", from: c.v, d: m.d });
      return;
    }
    if (m.a === "leave") {
      this.ws.delete(ws); try { ws.close(4001); } catch {}
      r.ps[i].on = false;
      if (r.S && i < r.S.p.length) { r.ps[i].left = true; this.g.S.p[i].b = true; if (!r.ps.some(p => p.on)) return this.off(c.id); return this.g.setAway(i, true); }
      r.ps.splice(i, 1); r.bots = Math.min(r.bots, this.cap() - r.ps.length);
      return r.ps.some(p => p.on) ? this.push() : this.ctx.storage.setAlarm(Date.now() + KEEP);
    }
    if (c.id === this.host()) {
      if (!r.S && m.a === "bots" && Number.isInteger(m.n)) { r.bots = Math.max(0, Math.min(this.cap() - r.ps.length, m.n)); return this.push(); }
      if (!r.S && m.a === "start" && r.ps.length + r.bots >= KINDS[r.kind || "m"].min) {
        const names = ["سالم", "حمدان", "راشد", "مبارك", "خليفة", "سيف", "عبيد", "مطر", "ناصر", "سعيد"].filter(n => !r.ps.some(p => p.n === n));
        this.game();
        if (r.kind === "j") {
          const seats = [null, null, null, null]; r.ps.slice(0, 4).forEach((p, k) => seats[JSEAT[k]] = p);
          r.ps = seats.map(p => p || { id: "", n: names.shift(), on: false, left: true });
          this.g.deal(r.ps.map(p => p.left ? { n: p.n, b: true } : { n: p.n, away: !p.on }));
        } else this.g.deal([...r.ps.map(p => ({ n: p.n, away: !p.on })), ...names.slice(0, r.bots).map(n => ({ n, b: true }))]);
        return this.clock();
      }
      if (r.S && m.a === "next") return this.next();
      if (r.S?.phase === "end" && m.a === "lobby") return this.toLobby();
    }
    if (r.S && i < r.S.p.length) this.g.act(i, m);
  }
  join(ws, c, m) {
    if (c.id) return;
    const id = typeof m.k === "string" && /^[\w-]{16,64}$/.test(m.k) ? m.k : null, no = (e) => { this.send(ws, { t: "no", e }); this.ws.delete(ws); try { ws.close(4003); } catch {} };
    if (!id) return no("bad");
    let r = this.r;
    if (!r) { if (!m.mk) return no("none"); r = this.r = { code: String(m.code || "").replace(/\D/g, "").slice(0, 5), ps: [], bots: 0, host: id, S: null, kind: PLAY[m.kind] ? m.kind : "m" }; }
    else if (m.mk && !r.ps.some(p => p.id === id)) return no("taken");
    let i = r.ps.findIndex(p => p.id === id);
    if (i < 0) {
      if (!r.S && r.ps.length >= this.cap()) return no("full");
      let n = String(m.n || "").replace(/[§|<>]/g, "").trim().slice(0, 14) || "لاعب"; const b = n; for (let q = 2; r.ps.some(p => p.n === n && !p.left) || r.S?.p.some(p => p.n === n); q++) n = `${b} ${q}`;
      if (r.S) { this.took = ""; i = this.late(id, n); if (i < 0) return no("full"); if (this.took) this.send(ws, { t: "n", x: this.took }); }
      else i = r.ps.push({ id, n, on: false }) - 1;
      if (!r.S) r.bots = Math.min(r.bots, this.cap() - r.ps.length);
    }
    for (const [w, x] of this.ws) if (w !== ws && x.id === id) { this.ws.delete(w); try { w.close(4000, "replaced"); } catch {} }
    c.id = id; c.v = this.vid = Math.max(this.vid + 1, Date.now()); r.ps[i].on = true;
    if (r.S && i >= r.S.p.length) { this.clock(); this.push(); }
    else if (r.S) { if (r.ps[i].left) { r.ps[i].left = false; this.g.S.p[i].b = false; } this.clock(); this.g.setAway(i, false); } else this.push();
  }
}

// الزيارات من أول يوم لين ما انضاف العداد (27 ديسمبر 2026)، تقريبية من سجل Cloudflare
const BEFORE = 69;
export class Visits extends DurableObject {
  ips = new Map();
  // عداد الزيارات: المجموع وزيارات اليوم بتوقيت الإمارات. الجوال يقول هل هذي زيارة جديدة (fresh)
  async hit(fresh, ip) {
    const day = new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10), v = await this.ctx.storage.get("visits") || { n: 0, day, d: 0 };
    if (v.day !== day) { v.day = day; v.d = 0; }
    if (fresh && !this.busy(ip)) { v.n++; v.d++; await this.ctx.storage.put("visits", v); }
    return { n: BEFORE + v.n, d: v.d };
  }
  // لوحة الترتيب: { الاسم: { اللعبة: [لعب، فاز] } }
  async board() { return await this.ctx.storage.get("board") || {}; }
  async add(kind, list) {
    let b = await this.board();
    for (const [n, w] of list) { const k = (b[n] ??= {})[kind] ??= [0, 0]; k[0]++; if (w) k[1]++; }
    const all = Object.entries(b); if (all.length > 500) { const sum = x => Object.values(x).reduce((a, k) => a + k[1] * 1000 + k[0], 0); b = Object.fromEntries(all.sort((a, c) => sum(c[1]) - sum(a[1])).slice(0, 500)); }
    await this.ctx.storage.put("board", b);
  }
  // حد لكل شبكة في الساعة، عشان ما أحد ينفخ العداد
  busy(ip) {
    const n = Date.now(); if (this.ips.size > 5000) this.ips.clear();
    const x = this.ips.get(ip); if (!x || x.end < n) { this.ips.set(ip, { c: 1, end: n + 36e5 }); return false; }
    return ++x.c > 60;
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if ((url.pathname === "/visits" && req.method === "POST") || (url.pathname === "/board" && req.method === "GET")) {
      const o = req.headers.get("Origin") || ""; let h = ""; try { h = new URL(o).hostname; } catch {}
      if (!/^(.+\.)?(mstor|almastoor)\.pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(h)) return new Response("forbidden", { status: 403 });
      const board = url.pathname === "/board";
      const v = board ? await env.VISITS.get(env.VISITS.idFromName("board")).board() : await env.VISITS.get(env.VISITS.idFromName("all")).hit(url.searchParams.get("new") === "1", req.headers.get("CF-Connecting-IP") || "?");
      return Response.json(v, { headers: { "cache-control": "no-store", "access-control-allow-origin": o, vary: "Origin" } });
    }
    const m = url.pathname.match(/^\/ws\/(\d{5})$/);
    if (!m) return new Response("المستور: خادم الغرف شغال", { status: url.pathname === "/" ? 200 : 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
    const from = req.headers.get("Origin"), h = from ? new URL(from).hostname : "";
    // tahaddi-majlis: لعبة الخاين في تحدي المجلس تستخدم نفس الغرف
    if (!/(^|\.)pages\.dev$|^localhost$|^127\.0\.0\.1$|^tahaddi-majlis\.hmdoon99\.workers\.dev$/.test(h)) return new Response("forbidden", { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  }
};
