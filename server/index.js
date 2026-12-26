// غرف المستور: كل غرفة Durable Object يدير اللعب، ويرسل لكل لاعب اللي يحق له يشوفه بس
import { DurableObject } from "cloudflare:workers";
import { Game } from "./engine.js";
import { Shayeb, Kathab, KINDS } from "./games.js";
const PLAY = { m: Game, s: Shayeb, k: Kathab };
const MAX = 10, KEEP = 30 * 60e3;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.ws = new Map(); this.r = null; this.g = null; this.iv = 0; this.vid = 0;
    ctx.blockConcurrencyWhile(async () => {
      this.r = await ctx.storage.get("r") || null;
      if (this.r) { this.r.ps.forEach(p => p.on = false); if (this.r.S) { this.game(); this.g.S = this.r.S; this.g.S.p.forEach((x, i) => { if (this.r.ps[i]) x.away = true; }); } }
    });
  }
  game() { this.g = new (PLAY[this.r.kind] || Game)({ online: true, sync: () => { this.r.S = this.g.S; this.push(); } }); }
  async fetch() {
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const bye = () => { const id = this.ws.get(ws)?.id; if (!this.ws.delete(ws) || !id) return; this.off(id); };
    ws.addEventListener("message", e => { try { this.msg(ws, e.data); } catch (x) { console.error(x); } });
    ws.addEventListener("close", bye); ws.addEventListener("error", bye);
    if (this.ws.size > 30) ws.close(1013, "busy"); else this.ws.set(ws, { id: null, at: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  host() { const a = this.r.ps.filter(p => !p.left); return (a.find(p => p.id === this.r.host && p.on) || a.find(p => p.on) || a[0])?.id; }
  push() {
    const r = this.r, h = this.host(); this.ctx.storage.put("r", r);
    const seat = c => r.ps.findIndex(p => p.id === c.id && !p.left), vo = [...this.ws.values()].map(c => ({ v: c.v, s: seat(c), mic: !!c.mic })).filter(x => x.v && x.s >= 0);
    for (const [ws, c] of this.ws) {
      const i = seat(c); if (i < 0) continue;
      const base = { kind: r.kind || "m", you: c.v, vo, code: r.code, host: c.id === h, hostName: r.ps.find(p => p.id === h)?.n };
      this.send(ws, r.S ? { t: "g", ...base, v: this.g.view(i) } : { t: "l", ...base, me: i, bots: r.bots, ps: r.ps.map(p => ({ n: p.n, on: p.on, host: p.id === h })) });
    }
  }
  clock() {
    const on = this.r?.S && this.r.ps.some(p => p.on);
    if (on && !this.iv) { this.g.resume(); this.iv = setInterval(() => { this.g.tick(); const t = Date.now(); for (const [ws, c] of this.ws) if (t - c.at > 70e3) { this.ws.delete(ws); try { ws.close(4002, "idle"); } catch {} if (c.id) this.off(c.id); } }, 1000); }
    if (!on && this.iv) { clearInterval(this.iv); this.iv = 0; this.g?.stop(); }
  }
  off(id) { // انقطع: مكانه محفوظ، والبوت يلعب عنه لين يرجع
    const r = this.r; if (!r || [...this.ws.values()].some(c => c.id === id)) return;
    const i = r.ps.findIndex(p => p.id === id); if (i < 0) return;
    r.ps[i].on = false;
    if (!r.ps.some(p => p.on)) { this.clock(); this.ctx.storage.put("r", r); this.ctx.storage.setAlarm(Date.now() + KEEP); return; }
    if (r.S) this.g.setAway(i, true); else this.push();
  }
  async alarm() { if (this.ws.size && this.r?.ps.some(p => p.on)) return; this.g?.stop(); this.r = this.g = null; await this.ctx.storage.deleteAll(); }
  toLobby() { const r = this.r; this.g?.stop(); clearInterval(this.iv); this.iv = 0; this.g = null; r.S = null; r.ps = r.ps.filter(p => !p.left && p.on); r.bots = Math.min(r.bots, MAX - r.ps.length); this.push(); }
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
      if (r.S) { r.ps[i].left = true; this.g.S.p[i].b = true; if (!r.ps.some(p => p.on)) return this.off(c.id); return this.g.setAway(i, true); }
      r.ps.splice(i, 1); r.bots = Math.min(r.bots, MAX - r.ps.length);
      return r.ps.some(p => p.on) ? this.push() : this.ctx.storage.setAlarm(Date.now() + KEEP);
    }
    if (c.id === this.host()) {
      if (!r.S && m.a === "bots" && Number.isInteger(m.n)) { r.bots = Math.max(0, Math.min(MAX - r.ps.length, m.n)); return this.push(); }
      if (!r.S && m.a === "kind" && PLAY[m.k]) { r.kind = m.k; return this.push(); }
      if (!r.S && m.a === "start" && r.ps.length + r.bots >= KINDS[r.kind || "m"].min) {
        const names = ["سالم", "حمدان", "راشد", "مبارك", "خليفة", "سيف", "عبيد", "مطر", "ناصر", "سعيد"].filter(n => !r.ps.some(p => p.n === n));
        this.game(); this.g.deal([...r.ps.map(p => ({ n: p.n, away: !p.on })), ...names.slice(0, r.bots).map(n => ({ n, b: true }))]); return this.clock();
      }
      if (r.S && m.a === "next") return this.g.next();
      if (r.S?.phase === "end" && m.a === "lobby") return this.toLobby();
    }
    if (r.S) this.g.act(i, m);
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
      if (r.S) return no("started"); if (r.ps.length >= MAX) return no("full");
      let n = String(m.n || "").replace(/[§|<>]/g, "").trim().slice(0, 14) || "لاعب"; const b = n; for (let q = 2; r.ps.some(p => p.n === n); q++) n = `${b} ${q}`;
      i = r.ps.push({ id, n, on: false }) - 1; r.bots = Math.min(r.bots, MAX - r.ps.length);
    }
    for (const [w, x] of this.ws) if (w !== ws && x.id === id) { this.ws.delete(w); try { w.close(4000, "replaced"); } catch {} }
    c.id = id; c.v = this.vid = Math.max(this.vid + 1, Date.now()); r.ps[i].on = true;
    if (r.S) { if (r.ps[i].left) { r.ps[i].left = false; this.g.S.p[i].b = false; } this.clock(); this.g.setAway(i, false); } else this.push();
  }
}

export default {
  fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/ws\/(\d{5})$/);
    if (!m) return new Response("المستور: خادم الغرف شغال", { status: url.pathname === "/" ? 200 : 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
    const from = req.headers.get("Origin"), h = from ? new URL(from).hostname : "";
    if (!/(^|\.)pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(h)) return new Response("forbidden", { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  }
};
