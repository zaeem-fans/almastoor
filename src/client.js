const $=i=>document.getElementById(i), M=$('m');
const esc=t=>String(t).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const SU={h:'♥\uFE0E',d:'♦\uFE0E',s:'♠\uFE0E',c:'♣\uFE0E'};
const HAT='<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M10 44C2 30 2 14 12 9c8 2 11 11 12 18C24 16 26 8 30 3c4 5 6 13 6 24 1-7 4-16 12-18 10 5 10 21 2 35z" fill="currentColor"/><path d="M10 44h40v7H10z" fill="#ffc02e"/><circle cx="12" cy="9" r="4.5" fill="#ffc02e"/><circle cx="30" cy="4" r="4" fill="#ffc02e"/><circle cx="48" cy="9" r="4.5" fill="#ffc02e"/><path d="M15 53h30c0 10-6 16-15 16s-15-6-15-16z" fill="#f2d3b8"/><path d="M23 61q7 5 14 0" stroke="#17131a" stroke-width="2" fill="none"/></svg>';
const COL=['#ffd75e','#4fd8d0','#ff9a4d','#8fc1ff','#b9e34f','#ff9ad5','#c9a7ff','#ff8b7b','#8ff0c0','#dcdcdc'];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const face=(c,o={})=>{const t=o.a?'button':'span',up=!!c.r;
  return `<${t} class="c ${up?(red(c)?'r':''):'back'} ${o.cls||''} ${o.a?'pick':''}" ${c.id?`data-c="${c.id}" data-z="${o.z||''}"`:''} ${o.a?`data-a="${o.a}" data-i="${o.i}"`:''} aria-label="${up?label(c):o.al||'كرت مقلوب'}">${up?(joker(c)?HAT:`<b>${c.r}</b><i>${SU[c.s]}</i>`):''}</${t}>`};

/* ---------- الحالة ---------- */
const BOTS=['سالم','حمدان','راشد','مبارك','خليفة','سيف'];
let seats=store.get('mst-seats')||[{n:'أنت',b:false},...BOTS.slice(0,3).map(n=>({n,b:true}))];
seats.forEach((s,i)=>s.b=i>0);
let V=null, G=null, L=null, R=null, U={m:'',sel:-1,from:-1}, note='';
// V: اللي أشوفه من اللعبة، G: لعبة محلية ضد البوتات، L: غرفة الانتظار، R: اتصال الغرفة
const ONLINE=/(^|\.)pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
// اسم الخادم حسب ما انكتب وقت إنشائه في Cloudflare
const SERVERS=/pages\.dev$/.test(location.hostname)?['almastoor-rooms','almastoor'].map(n=>`wss://${n}.hmdoon99.workers.dev`):[`ws://${location.hostname}:8787`];
let srv=0;

function local(){G=new Game({sync(){store.set('mst-g6',G.S);update(G.view(0))},say})}
const act=m=>{U={m:'',sel:-1,from:-1};if(G)G.act(0,m);else R?.send(m);if(V)render()};

/* ---------- الغرف ---------- */
const WHY={none:'ما في غرفة بهالرقم. تأكد من الرقم',started:'اللعبة بدأت في هالغرفة. انتظرهم يخلصون',full:'الغرفة مليانة، أقصى شي 10 لاعبين',bad:'صار خطأ، جرّب مرة ثانية'};
function room(code,mk){
  let key=store.get('mst-key');if(!key){key=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');store.set('mst-key',key)}
  let ws,off=false,tries=0,ok=false,ping=0;
  const quit=e=>{off=true;clearInterval(ping);try{ws.close()}catch{}if(R===api){R=null;L=V=null;store.set('mst-room',null);note=e||'';page=e?'on':page;busy=false;render()}};
  const open=()=>{
    if(off)return;
    const w=ws=new WebSocket(`${SERVERS[srv%SERVERS.length]}/ws/${code}`);
    const slow=setTimeout(()=>{if(w.readyState!==1)w.close()},9000);
    w.onopen=()=>{clearTimeout(slow);w.send(JSON.stringify({a:'join',k:key,n:seats[0].n,code,mk:mk&&!ok}))};
    w.onmessage=e=>{
      let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='s')return say(m.p,m.i);
      if(m.t==='no'){if(m.e==='taken'){off=true;clearInterval(ping);R=null;return create()}return quit(WHY[m.e]||WHY.bad)}
      if(m.t==='l'||m.t==='g'){
        ok=true;tries=0;busy=false;note='';store.set('mst-room',code);api.info=m;$('net').hidden=true;
        if(m.t==='l'){L=m;V=null;render()}else{L=null;update(m.v)}
      }
    };
    w.onclose=e=>{
      clearTimeout(slow);if(off||w!==ws)return;
      if(e.code===4000)return quit('الغرفة انفتحت من صفحة ثانية');
      if(!ok){srv++;if(++tries>3)return quit('ما قدرنا نوصل لخادم الغرف. جرّب بعد شوي')}
      if(ok){$('net').hidden=false;tries++}
      setTimeout(open,Math.min(6000,500*2**tries));
    };
  };
  const api={code,info:null,send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m))},leave(){api.send({a:'leave'});quit()},wake(){if(!off&&ws?.readyState>1){tries=0;open()}else api.send({a:'ping'})}};
  ping=setInterval(()=>api.send({a:'ping'}),20000);
  R=api;busy=true;note='';open();render();
}
let busy=false;
const create=()=>room(String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000),true);
addEventListener('visibilitychange',()=>{if(!document.hidden)R?.wake()});
addEventListener('online',()=>R?.wake());

/* ---------- التعليقات ---------- */
const INK='#17131a',RED='#d3122f';
const eye=(x,y=44)=>`<circle cx="${x}" cy="${y}" r="5" fill="${INK}"/>`,arc=(d,w=4,c=INK)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const MUG={
 laugh:arc('M22 44q7-9 14 0M44 44q7-9 14 0')+`<path d="M22 58h36q-2 22-18 22T22 58z" fill="${INK}"/><path d="M30 74q10-8 20 0-4 6-10 6t-10-6z" fill="${RED}"/><path d="M14 50q-8 10 0 13 7-3 0-13zM66 50q-8 10 0 13 7-3 0-13z" fill="#4fb8e8"/>`,
 cry:eye(29)+eye(51)+arc('M20 34l12-5M60 34l-12-5')+arc('M28 74q12-14 24 0')+`<path d="M24 51h8v26q-4 6-8 0zM48 51h8v26q-4 6-8 0z" fill="#4fb8e8"/>`,
 angry:eye(29,48)+eye(51,48)+arc('M18 34l16 8M62 34l-16 8',5)+arc('M28 72q12-10 24 0')+arc('M56 20l8-6M62 26l10-2',4,RED),
 sleep:arc('M20 46q8 7 15 0M45 46q8 7 15 0')+`<ellipse cx="40" cy="68" rx="7" ry="9" fill="${INK}"/><text x="56" y="28" font-size="22" font-weight="700" fill="${RED}" font-family="Readex Pro">z</text><text x="67" y="17" font-size="15" font-weight="700" fill="${RED}" font-family="Readex Pro">z</text>`,
 cool:`<path d="M14 36h52v6q-2 14-13 14-10 0-12-12h-2q-2 12-12 12-11 0-13-14z" fill="${INK}"/>`+arc('M20 41l8 0M46 41l8 0',3,'#fff')+arc('M28 70q14 10 26-4'),
 shock:`<circle cx="28" cy="42" r="9" fill="#fff" stroke="${INK}" stroke-width="3.5"/><circle cx="52" cy="42" r="9" fill="#fff" stroke="${INK}" stroke-width="3.5"/><circle cx="28" cy="42" r="3" fill="${INK}"/><circle cx="52" cy="42" r="3" fill="${INK}"/><ellipse cx="40" cy="70" rx="8" ry="11" fill="${INK}"/>`,
 fish:eye(29)+eye(51)+arc('M30 66q5-7 10 0t10 0')+`<path d="M52 16q10-9 18 0-8 9-18 0l-7-6v12z" fill="#4fb8e8"/><circle cx="65" cy="14" r="1.8" fill="${INK}"/>`,
 king:eye(29,48)+eye(51,48)+arc('M28 66q12 11 24 0')+`<path d="M20 30l-3-20 12 9 11-14 11 14 12-9-3 20z" fill="#ffc02e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
 wink:eye(29)+arc('M45 44h14')+arc('M26 62q14 16 28 0')+`<path d="M36 70q5 14 12 6l-2-8z" fill="${RED}"/>`,
 fire:arc('M20 40l12 5M60 40l-12 5')+eye(29,50)+eye(51,50)+arc('M26 66q14 12 28 0')+`<path d="M40 26q-16-4-9-18 2 6 6 5-3-8 6-13-1 8 6 11 7 10-9 15z" fill="#ff7a1f"/>`,
 pray:eye(29)+eye(51)+arc('M22 33l10-4M58 33l-10-4')+`<path d="M29 64q11 14 22 0z" fill="${INK}"/><path d="M62 50q-7 9 0 12 6-3 0-12z" fill="#4fb8e8"/>`};
const mug=(k,w)=>`<svg viewBox="0 0 80 100" width="${w}" height="${w*1.25}" aria-hidden="true"><rect x="2" y="2" width="76" height="96" rx="13" fill="#fffdf8" stroke="#17131a" stroke-width="3"/>${MUG[k]}</svg>`;
const TALK=[['laugh','ههههه راحت عليك!'],['fish','ذاكرتي ذاكرة سمكة'],['fire','حرقتها وحرقت قلبك'],['shock','وش هالكرت؟!'],['sleep','صحّوني إذا لعب'],['cry','نسيت كروتي كلها'],['cool','عادي، ولا همّني'],['angry','لا تطالع كروتي!'],['king','وسّعوا للزعيم'],['wink','الجوكر يسلّم عليك'],['pray','تكفى لا تنهيها!']];
const B=new Map();let lastSay=0;
function say(p,i){ // فقاعة عند اللاعب، تختفي بعد 4 ثواني
  if(!V||V.phase==='end'||!TALK[i])return;
  B.get(p)?.el.remove();clearTimeout(B.get(p)?.t);
  const el=document.createElement('div');el.className='bub';el.style.setProperty('--p',COL[p]);el.innerHTML=mug(TALK[i][0],24)+`<span>${TALK[i][1]}</span><i></i>`;
  el.setAttribute('role','status');el.setAttribute('aria-label',`${V.p[p].n}: ${TALK[i][1]}`);
  $('bubs').append(el);B.set(p,{el,t:setTimeout(()=>{el.remove();B.delete(p)},4000)});place();
}
function clearBubs(){B.forEach(b=>{clearTimeout(b.t);b.el.remove()});B.clear()}
function place(){ // يختار المكان اللي ما يغطي الكروت ولا الأسماء
  if(!B.size)return;
  const box=q=>[...document.querySelectorAll(q)].map(e=>e.getBoundingClientRect()),W=innerWidth,H=innerHeight,mine=box('.hand')[0];
  if(!mine)return clearBubs();
  const walls=[...box('.op'),...box('.mid .c'),...box('.say b'),...box('.say small'),...box('.mine>*'),...box('.hand .c'),...box('.acts button'),...box('header')],used=[];
  B.forEach((b,p)=>{
    const el=b.el,w=el.offsetWidth,h=el.offsetHeight,me=p===V.me,r=me?mine:document.querySelector(`.op[data-s="${p}"]`)?.getBoundingClientRect();if(!r)return;
    const hc=me?box('.hand .c'):[],L=me?Math.min(...hc.map(c=>c.left),W/2):r.left,Rr=me?Math.max(...hc.map(c=>c.right),W/2):r.right,cx=(r.left+r.right)/2,cy=r.top+r.height*.36;
    const opt=[...(me?[['rt',L-w-8,cy-h/2],['lt',Rr+8,cy-h/2]]:[]),['dn',cx-w/2,r.top-h-8],['up',cx-w/2,r.bottom+8]].map(([d,x,y])=>{
      const X=Math.max(5,Math.min(W-w-5,x)),Y=Math.max(4,Math.min(H-h-4,y));let hit=Math.abs(X-x)*(me?8:.5)+(me&&(d==='up'||d==='dn')?900:0);
      for(const q of[...walls,...used])hit+=Math.max(0,Math.min(X+w,q.right)-Math.max(X,q.left))*Math.max(0,Math.min(Y+h,q.bottom)-Math.max(Y,q.top));
      return{d,X,Y,hit}});
    const o=opt.reduce((a,c)=>c.hit<a.hit-1?c:a);
    el.style.left=o.X+'px';el.style.top=o.Y+'px';el.dataset.d=o.d;el.style.setProperty('--ax',Math.max(10,Math.min(w-20,cx-o.X-5))+'px');
    used.push({left:o.X,right:o.X+w,top:o.Y,bottom:o.Y+h});
  });
}
addEventListener('resize',place);

/* ---------- الصوت ---------- */
let mute=store.get('mst-mute')===true,AC=null;
function snd(k){
  if(mute)return;
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    if(AC.state!=='running')AC.resume();
    const t=AC.currentTime+.02;
    if(k==='draw'){ /* حفيف ورقة */
      const n=AC.createBuffer(1,AC.sampleRate*.34,AC.sampleRate),d=n.getChannelData(0);
      for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length)**2;
      const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
      s.buffer=n;f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(1300,t);f.frequency.exponentialRampToValueAtTime(4800,t+.3);g.gain.value=.55;
      s.connect(f).connect(g).connect(AC.destination);s.start(t);
    }else (k==='mine'?[[587,0],[880,.15]]:k==='tick'?[[1047,0]]:[[392,0]]).forEach(([hz,w])=>{ /* نغمة الدور */
      const o=AC.createOscillator(),g=AC.createGain(),a=t+w;
      o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(.0001,a);
      g.gain.exponentialRampToValueAtTime(k==='mine'?.3:.14,a+.02);g.gain.exponentialRampToValueAtTime(.0001,a+.5);
      o.connect(g).connect(AC.destination);o.start(a);o.stop(a+.55);
    });
  }catch{}
}

/* ---------- تحديث الطاولة: الصوت والحركة من الفرق بين الحالتين ---------- */
function update(v){
  const o=V;V=v;
  if(!o||o.phase!==v.phase||o.turn!==v.turn||o.drawn?.id!==v.drawn?.id)U={m:'',sel:-1,from:-1};
  const old=new Map();document.querySelectorAll('[data-c]').forEach(e=>old.set(e.dataset.c,[e.dataset.z,e.getBoundingClientRect()]));
  const deck=$('deck')?.getBoundingClientRect();
  render();
  if(!o||!old.size||o.round!==v.round||o.hist.length!==v.hist.length||v.phase==='end')return v.phase==='end'||v.phase==='peek'?0:turnSound(o,v);
  let drew=false;const had=new Set([...o.p.flatMap(x=>x.cards),...(o.under||[]),o.top||{},o.drawn||{}].map(c=>c.id));
  document.querySelectorAll('[data-c]').forEach(e=>{const was=old.get(e.dataset.c);
    if(was){if(was[0]!==e.dataset.z)fly(was[1],e)}else if(!had.has(+e.dataset.c)){if(e.dataset.z!=='d')drew=true;fly(deck,e)}});
  if(drew)snd('draw');
  turnSound(o,v);
}
const turnSound=(o,v)=>{if(v.phase!=='peek'&&v.phase!=='end'&&(!o||o.turn!==v.turn||o.phase==='peek'))snd(v.turn===v.me?'mine':'turn')};
function fly(r,to){
  if(!r||!to.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const t=to.getBoundingClientRect();
  to.animate([{transform:`translate(${r.x+r.width/2-t.x-t.width/2}px,${r.y+r.height/2-t.y-t.height/2}px)`},{transform:'none'}],{duration:1700,easing:'cubic-bezier(.45,.05,.25,1)'});
}
setInterval(()=>{ // عداد الثواني. ضد البوتات يوقف إذا فتحت القوانين
  if(!V)return;
  const live=live_(),pause=G&&(document.hidden||document.querySelector('dialog[open]:not(#tray)'));
  if(pause)return;
  if(live&&V.left>0){
    V.left--;const k=$('clk');
    if(k){k.textContent=V.left;k.parentNode.classList.toggle('low',V.left<=5);k.nextElementSibling.style.transform=`scaleX(${V.left/LIMIT})`}
    if(V.left>0&&V.left<=5&&V.turn===V.me&&V.phase!=='bot'&&V.phase!=='peek')snd('tick');
  }
  if(G)G.tick();
},1000);
const live_=()=>['turn','drawn','second','bot'].includes(V.phase)||(!!R&&V.phase==='peek');

/* ---------- الرسم ---------- */
const pill=i=>`<span class="pl" style="--p:${COL[i]}">${esc(V.p[i].n)}</span>`;
const rich=t=>esc(t).replace(/§(\d)§/g,(_,i)=>V.p[i]?pill(+i):'');
let scr='';
function render(){
  const s=V?(V.phase==='end'?'end':'game'):L?'lobby':'home';document.body.className='s-'+s;if(s!=='home')page=R?'on':'bots';
  $('bQuit').hidden=s==='home';$('ttl').hidden=s==='home';$('bBoard').hidden=s!=='game';
  if(!R)$('net').hidden=true;
  const f=document.activeElement?.id;
  M.innerHTML=s==='home'?home():s==='lobby'?lobby():s==='end'?results():table();
  if(s==='game')place();else{clearBubs();if($('tray').open)$('tray').close()}
  if(f&&s==='home')$(f)?.focus();
  if(s!==scr){scr=s;M.scrollTop=0}
  $('bInst').hidden=!(s==='home'&&page==='home'&&ONLINE&&!APP);
  $('bQuit').textContent=s==='home'?'رجوع':'خروج';if(s==='home'){$('bQuit').hidden=page==='home';$('ttl').hidden=true}
}
const IC={ // أيقونتين الشاشة الأولى
  on:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 16a34 34 0 100 68 34 34 0 000-68z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M16 50h68M50 16c-22 20-22 48 0 68M50 16c22 20 22 48 0 68" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="74" r="13" fill="#4fd8d0"/><path d="M4 100c0-26 40-26 40 0z" fill="#4fd8d0"/><circle cx="76" cy="74" r="13" fill="#ff9a4d"/><path d="M56 100c0-26 40-26 40 0z" fill="#ff9a4d"/></svg>',
  bot:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8v14" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="8" r="6" fill="#ffc02e"/><rect x="18" y="22" width="64" height="52" rx="16" fill="currentColor"/><rect x="6" y="38" width="9" height="20" rx="4" fill="currentColor"/><rect x="85" y="38" width="9" height="20" rx="4" fill="currentColor"/><circle cx="37" cy="45" r="7.5" fill="#d3122f"/><circle cx="63" cy="45" r="7.5" fill="#d3122f"/><path d="M37 61h26" stroke="#17131a" stroke-width="5" stroke-linecap="round"/><path d="M26 100c0-26 48-26 48 0z" fill="currentColor"/></svg>'};
let page='home'; // home / on / bots
function home(){
  const n=seats.length-1,err=note?`<p class="note" role="alert">${esc(note)}</p>`:'',name=`<label for="n0">اسمك</label><input id="n0" maxlength="14" value="${esc(seats[0].n)}" autocomplete="off">`;
  if(busy&&page==='home')return '<div class="home wait"><h2>المستور</h2><p>نرجعك لغرفتك...</p></div>';
  if(page==='on')return `<div class="set sub"><div class="ico">${IC.on}</div><h2>أونلاين</h2>${name}${err}
    <button class="go" data-a="create" ${busy?'disabled':''}>${busy?'لحظة...':'أنشئ غرفة'}</button>
    <p class="or">أو ادخل غرفة ربعك</p>
    <div class="join"><input id="code" inputmode="numeric" maxlength="5" placeholder="رقم الغرفة" aria-label="رقم الغرفة" autocomplete="off" value="${esc(wantCode)}"><button data-a="join" ${busy?'disabled':''}>ادخل</button></div></div>`;
  if(page==='bots')return `<div class="set sub"><div class="ico">${IC.bot}</div><h2>ضد البوتات</h2>${name}
    <span class="lb" id="lb">كم بوت تلعب ضده؟</span><div class="cnt" role="group" aria-labelledby="lb">${[1,2,3,4,5].map(i=>`<button data-a="count" data-i="${i}" aria-pressed="${i===n}" aria-label="${i} بوت">${i}</button>`).join('')}</div>
    <button class="go" data-a="start">ابدأ اللعب</button>
    <details><summary>غيّر أسماء البوتات</summary>${seats.slice(1).map((s,i)=>`<input id="n${i+1}" maxlength="14" value="${esc(s.n)}" aria-label="اسم البوت ${i+1}" style="border-inline-start:10px solid ${COL[i+1]}">`).join('')}</details></div>`;
  return `<div class="home"><div class="hero"><div class="disc"></div><div class="fan" aria-hidden="true">${[{r:'10',s:'h'},{r:'K',s:'s'},{r:'JK',s:'R'},{}].map(c=>face(c)).join('')}</div></div>
  <h2>المستور</h2>${err}
  <div class="tiles">${ONLINE?`<button data-a="page" data-i="1">${IC.on}<b>أونلاين</b><small>غرفة مع ربعك</small></button>`:''}<button data-a="page" data-i="2">${IC.bot}<b>ضد البوتات</b><small>من 1 إلى 5</small></button></div></div>`;
}
/* ---------- التثبيت ---------- */
const APP=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let ask=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
addEventListener('appinstalled',()=>{ask=null;$('inst').close()});
async function install(){
  if(ask){const e=ask;ask=null;await e.prompt();return}
  const inApp=/FBAN|FBAV|Instagram|Snapchat|Twitter|TikTok|musical_ly/i.test(navigator.userAgent);
  $('how').innerHTML=(IOS?[...(inApp?['افتح الرابط في Safari أول: اضغط النقاط الثلاث واختر الفتح في المتصفح']:[]),'اضغط زر المشاركة <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#0a7aff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 6.5L12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>','انزل واختر <b>إضافة إلى الشاشة الرئيسية</b>','اضغط <b>إضافة</b>']
    :['افتح قائمة المتصفح (النقاط الثلاث)','اختر <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>','اضغط <b>تثبيت</b>']).map(x=>`<li>${x}</li>`).join('');
  $('inst').showModal();
}
let wantCode=(location.hash.match(/^#(\d{5})$/)||[])[1]||'';
function lobby(){
  const l=L,tot=l.ps.length+l.bots;
  return `<div class="lob"><p>رقم الغرفة</p><div class="code">${esc(l.code)}</div>
  <button class="go" data-a="share">أرسل الدعوة</button>
  <h3>اللاعبين (${tot} من 10)</h3><ul class="${tot>4?'two':''}">${l.ps.map((p,i)=>`<li><span class="pl" style="--p:${COL[i]}">${esc(p.n)}</span><small>${p.host?'صاحب الغرفة':''}${p.on?'':' غايب'}${i===l.me?' (أنت)':''}</small></li>`).join('')}${Array.from({length:l.bots},(_,i)=>`<li><span class="pl" style="--p:${COL[l.ps.length+i]}">بوت</span></li>`).join('')}</ul>
  ${l.host?`<div class="step"><span>عدد البوتات</span><button data-a="bots" data-i="${l.bots-1}" ${l.bots<1?'disabled':''} aria-label="انقص بوت">−</button><b>${l.bots}</b><button data-a="bots" data-i="${l.bots+1}" ${tot>9?'disabled':''} aria-label="زيد بوت">+</button></div>
  <button class="go" data-a="begin" ${tot<2?'disabled':''}>${tot<2?'ننتظر لاعب ثاني':'ابدأ اللعب'}</button>`:`<p>ننتظر ${esc(l.hostName||'صاحب الغرفة')} يبدأ اللعب...</p>`}</div>`;
}
/* أماكن اللاعبين: أنت تحت، بعدك اللي على يمينك ثم فوق ثم اليسار */
const POS=[,[[50,11]],[[16,22],[84,22]],[[11,30],[50,11],[89,30]],[[11,36],[29,11],[71,11],[89,36]],[[11,43],[16,14],[50,11],[84,14],[89,43]],[[9,54],[10,26],[34,9],[66,9],[90,26],[91,54]],[[9,56],[9,31],[27,10],[50,8],[73,10],[91,31],[91,56]],[[9,68],[9,44],[10,19],[34,9],[66,9],[90,19],[91,44],[91,68]],[[9,68],[9,44],[9,20],[29,9],[50,8],[71,9],[91,20],[91,44],[91,68]]];
const badge=i=>{
  if(V.turn!==i||V.phase==='peek')return '';
  const w=i===V.me?(V.caller>=0?'دورك الأخير':'دورك'):V.drawn?(V.kk?(V.more?'سحب الأول':'سحب الثاني'):'سحب كرت'):'دوره';
  return `<span class="turn ${live_()&&V.left<=5?'low':''}">${w}${live_()?` <b id="clk">${V.left}</b><s style="transform:scaleX(${V.left/LIMIT})"></s>`:''}</span>`};
function table(){
  const v=V.me,me=V.p[v],k=V.p.length,mine=V.turn===v&&!V.auto,d=V.drawn,can=V.can;
  // خطوتي الحالية
  let ph=V.phase;
  if(ph==='peek')ph=me.ok?'wait':'peek';
  else if(['turn','drawn','second'].includes(ph)&&!mine)ph='watch';
  else if(ph==='drawn'&&d.r==='JK')ph=d.s==='R'?'jr':me.cards.length?'jb':'drawn';
  else if(U.m)ph=U.m;
  const tgt=ph==='jr'||(ph==='jb'&&U.sel>=0)||(ph==='jt'&&U.from<0);
  let ops='';
  for(let q=1;q<k;q++){const i=(v+q)%k,x=V.p[i],hit=tgt&&(ph!=='jt'||x.cards.length),t=hit?'button':'div',l=100-POS[k-1][q-1][0],p=POS[k-1][q-1][1];
    ops+=`<${t} class="op ${V.turn===i&&V.phase!=='peek'?'on':''} ${hit||(ph==='jt'&&U.from===i)?'tgt':''} ${x.away?'gone':''}" style="--p:${COL[i]};left:${l}%;top:${p}%" data-s="${i}" ${hit?`data-a="tgt" data-i="${i}"`:''}>${badge(i)}<strong>${pill(i)}</strong><span class="cs" style="--k:${Math.max(2,Math.ceil(x.cards.length/2))}">${x.cards.map(c=>face(c,{z:'h'+i,cls:c.pub?'pub':''})).join('')}</span></${t}>`}
  const pick=ph==='jt'&&U.from>=0,a={peek:me.cards.filter(c=>c.r).length<2?'peek':'',drawn:'swap',jb:'sel',jo:'sel',burn:'burn',q:'look',take:'takeit'}[ph],list=pick?V.p[U.from].cards:me.cards,k2=Math.max(2,Math.ceil(list.length/2));
  const hand=list.map((c,i)=>`<span>${face(pick?{...c,id:0}:c,{z:'h'+v,i,a:pick?'grab':a&&!(ph==='peek'&&c.r)?a:'',cls:(c.r?'':c.pub?'pub ':c.seen?'seen ':'')+(!pick&&U.sel===i?'sel':''),al:pick?`كرت ${i+1} عند ${esc(V.p[U.from].n)}`:`كرتك رقم ${i+1}`})}</span>`).join('');
  const shown=V.show&&V.p.flatMap(x=>x.cards).find(c=>c.id===V.show);
  const now=shown?face({...shown,id:0}):d?face(d,{z:'n'}):'';
  const kk=V.kk?(V.more?'الأول:':'الثاني:'):'سحبت';
  let [ev,todo]=V.ev.includes('|')?V.ev.split('|'):['',V.ev];
  const flat=V.ev.replace('|',' ');
  if(ph==='peek'){ev=R?`معك ${LIMIT} ثانية`:'';todo=a?'اضغط كرتين عشان تشوفهم':'احفظهم زين!'}
  if(ph==='wait'){ev='';todo='ننتظر الباقين يحفظون كروتهم'}
  if(ph==='turn'){ev=flat;todo=can.pick?`اسحب كرت، أو خذ ${V.top.r}`:'اسحب كرت'}
  if(ph==='second'){ev=flat;todo='اسحب الكرت الثاني'}
  if(ph==='bot'||ph==='watch'){ev='';todo=flat}
  if(ph==='jr'){ev='طلع لك الجوكر الأحمر';todo='اضغط لاعب تزيده كرت'}
  if(ph==='jb'){ev='طلع لك الجوكر الأسود';todo=U.sel<0?'اضغط كرت من كروتك تعطيه غيرك':'اضغط اللاعب اللي بتعطيه'}
  if(ph==='burn'){ev='إذا غلطت ينزاد عليك كرت ويروح دورك';todo=`اضغط الكرت اللي تظن إنه ${can.burn}`}
  if(ph==='take'){ev=`بتاخذ ${label(V.top)}`;todo='اضغط كرتك اللي بتبدّله فيه'}
  if(ph==='q'){ev='كرت واحد بس، حتى لو شفته من قبل';todo='اضغط الكرت اللي تبي تشوفه'}
  if(ph==='jo'){ev='الخطوة 1 من 3';todo='اضغط الكرت اللي بتعطيه'}
  if(ph==='jt'){ev=`الخطوة ${pick?3:2} من 3`;todo=pick?`اضغط الكرت اللي بتاخذه من §${U.from}§`:'اضغط اللاعب اللي بتبدّل معه'}
  if(ph==='drawn'){
    const put=me.cards.length?'ارمه، أو بدّله بكرت من كروتك':'ارمه';
    if(d.r==='JK'){ev='جوكر أسود، بس ما عندك كروت';todo='ارمه'}
    else if(can.k){ev='طلع لك K';todo='تقدر تسحب كرتين، واحد بعد الثاني'}
    else if(can.look){ev='طلع لك Q';todo='تقدر تشوف كرت واحد من كروتك'}
    else if(can.jack){ev='طلع لك J';todo='تقدر تبدّل كرتك مع كرت أي لاعب'}
    else if(d.r==='J'){ev=V.kk?'J بعد K ما ينستخدم':'طلع لك J، بس ما في كروت تبدّل معها';todo=put}
    else if(V.peek.length){ev='احفظه';todo='بعدها ارمِ الـQ أو بدّله'}
    else{ev=`${kk} ${label(d)}، قيمته ${val(d)}`;todo=put}
  }
  const go=(x,t,c='')=>`<button class="${c}" data-a="${x}">${t}</button>`;
  const acts=ph==='peek'&&!a?go('memo','حفظتهم','go'):ph==='turn'?go('draw','اسحب','go')+(can.pick?go('pickup','خذ '+V.top.r):'')+(can.burn?go('tryburn','احرق '+can.burn):'')
    :ph==='second'?go('second','اسحب الثاني','go'):['burn','jo','jt','q','take'].includes(ph)?go('back','رجوع')
    :ph==='drawn'?(can.k?go('two','اسحب كرتين','go'):'')+(can.look?go('queen','شوف كرت','go'):'')+(can.jack?go('usej','بدّل مع لاعب','go'):'')+go('drop','ارمه'):'';
  return `<div class="ring ${k>6?'crowd':''}"><div class="felt"></div>${[[19.5,67,58],[80.5,67,-58]].map(([l,p,r])=>`<svg class="way" viewBox="0 0 24 24" style="left:${l}%;top:${p}%;rotate:${r}deg" aria-hidden="true"><path d="M8 5l8 7-8 7"/></svg>`).join('')}
  <div class="mid"><div class="now" style="--p:${mine?'var(--gold)':COL[V.turn]}">${now}</div>
  <div class="pile">${ph==='turn'||ph==='second'?`<button class="c back stack pick" id="deck" data-a="${ph==='turn'?'draw':'second'}" aria-label="اسحب كرت"></button>`:'<span class="c back stack" id="deck"></span>'}</div>
  <div class="pile heap">${(V.under||[]).map(c=>`<span style="rotate:${(c.id*37)%49-24}deg;translate:${(c.id*13)%17-8}px ${(c.id*7)%15-7}px">${face(c,{z:'d'})}</span>`).join('')}${V.top?face(V.top,{z:'d',a:ph==='turn'&&can.pick?'pickup':''}):'<span class="c slot"></span>'}</div></div>${ops}
  <div class="say" aria-live="polite">${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div></div>
  <section class="me"><div class="mine">${ph==='turn'&&can.call?'<button class="fin" data-a="call">إنهاء الجولة</button>':''}<div>${badge(v)}${pill(v)}</div><button class="talk" data-a="talk">${mug('laugh',19)}تعليق</button></div><div class="hand" style="--k:${k2}">${hand||'ما عندك كروت، مجموعك 0'}</div>
  <div class="acts">${acts}</div></section>`;
}
function board(){
  if(!V.hist.length)return '<p>ما خلصت ولا جولة لين الحين.</p>';
  const min=Math.min(...V.p.map(x=>x.tot)),cls=x=>x.tot>=GOAL?'out':x.tot===min?'top':'';
  if(V.p.length>6)return `<div class="wide"><table class="score long"><thead><tr><th>اللاعب</th><th>المجموع</th>${V.hist.map((h,k)=>`<th>ج${k+1}</th>`).join('')}</tr></thead><tbody>${V.p.map((x,i)=>`<tr><td>${pill(i)}</td><td class="sum ${cls(x)}">${x.tot}</td>${V.hist.map(h=>`<td>${h.s[i]}${h.d===i?'<small>×2</small>':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<table class="score"><thead><tr><th>الجولة</th>${V.p.map((x,i)=>`<th>${pill(i)}</th>`).join('')}</tr></thead>
  <tbody>${V.hist.map((h,k)=>`<tr><td>${k+1}</td>${h.s.map((x,i)=>`<td>${x}${h.d===i?'<small>×2</small>':''}</td>`).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><td>المجموع</td>${V.p.map(x=>`<td class="${x.tot>=GOAL?'out':x.tot===min?'top':''}">${x.tot}</td>`).join('')}</tr></tfoot></table>`;
}
function results(){
  const ix=x=>V.p.indexOf(x),o=[...V.p].sort((a,b)=>a.sum-b.sum),names=(l,w)=>l.length>1?'تعادل: '+l.map(x=>esc(x.n)).join(' و'):esc(l[0].n)+w;
  const w=o.filter(x=>x.sum===o[0].sum),mt=Math.min(...V.p.map(x=>x.tot)),out=V.p.filter(x=>x.tot>=GOAL),boss=G||R?.info?.host;
  return `<h2 class="fin-t">${V.over?names(V.p.filter(x=>x.tot===mt),' فاز بالقيم!'):names(w,` فاز بالجولة ${V.round}`)}</h2>
  <p class="fin-s">${V.over?`انتهى القيم، لأن ${out.map(x=>pill(ix(x))).join(' و')} وصل ${GOAL}`:`القيم ينتهي إذا وصل أي لاعب ${GOAL}`}</p>
  <div class="paper">${board()}</div>
  <div class="acts" style="margin:0 0 20px">${boss?`<button class="go" data-a="next">${V.over?'قيم جديد':'الجولة التالية'}</button><button data-a="${G?'quit':'lobby'}">تغيير اللاعبين</button>`:`<p>ننتظر ${esc(R?.info?.hostName||'صاحب الغرفة')} يبدأ ${V.over?'قيم جديد':'الجولة التالية'}...</p>`}</div>
  ${o.map(x=>`<div class="res ${w.includes(x)?'win':''}"><div><strong>${pill(ix(x))}${V.p[V.caller]===x?' (أنهى الجولة)':''}</strong><b class="n">${x.sum}</b></div><p>${x.cards.map(c=>face({...c,id:0})).join('')||'بدون كروت'}</p>${V.dbl&&V.p[V.caller]===x?`<span class="dbl">أنهى الجولة وفيه أقل منه، فتضاعف: ${x.raw} × 2 = ${x.sum}</span>`:''}</div>`).join('')}`;
}

/* ---------- الأحداث ---------- */
const saveSeats=()=>store.set('mst-seats',seats);
const quit=()=>{if(R)return R.leave();G?.stop();G=V=L=null;store.set('mst-g6',null);render()};
const named=()=>{const n=seats[0].n.trim();if(n&&n!=='أنت')return true;note='اكتب اسمك أول، عشان يعرفونك ربعك';render();$('n0').focus();$('n0').select();return false};
const ui=(m,x={})=>{U={m,sel:-1,from:-1,...x};render()};
const A={
  count(n){while(seats.length>n+1)seats.pop();while(seats.length<n+1)seats.push({n:BOTS.find(b=>!seats.some(s=>s.n===b))||'بوت',b:true});saveSeats();render()},
  start(){note='';local();V=null;G.deal(seats.map((s,i)=>({n:s.n.replace(/[§|]/g,'').trim()||(i?`بوت ${i}`:'أنت'),b:s.b})))},
  page(i){page=i===1?'on':'bots';note='';render();M.scrollTop=0},
  video(){$('film').showModal();const v=$('vid');if(!v.src)v.src=v.dataset.src;v.currentTime=0;v.play().catch(()=>{})},
  create(){if(named())create()},
  join(){const c=$('code').value.replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g,'');wantCode=c;if(!named())return;if(c.length!==5){note='رقم الغرفة 5 أرقام';return render()}room(c)},
  async share(){const url=`${location.origin}/#${L.code}`,text=`تعال العب معي المستور! رقم الغرفة ${L.code}`;
    try{if(navigator.share)return await navigator.share({text,url});await navigator.clipboard.writeText(`${text}\n${url}`);document.querySelector('[data-a=share]').textContent='انتسخت الدعوة'}catch{}},
  bots(n){R.send({a:'bots',n})},begin(){R.send({a:'start'})},lobby(){R.send({a:'lobby'})},
  talk(){$('tray').showModal()},
  next(){G?G.next():R.send({a:'next'})},quit,
  peek(i){act({a:'peek',i})},memo(){act({a:'memo'})},draw(){act({a:'draw'})},second(){act({a:'second'})},drop(){act({a:'drop'})},call(){act({a:'call'})},two(){act({a:'two'})},
  swap(i){act({a:'swap',i})},burn(i){act({a:'burn',i})},takeit(i){act({a:'pickup',i})},look(i){act({a:'look',i})},
  tryburn(){ui('burn')},pickup(){ui('take')},queen(){ui('q')},usej(){ui('jo')},back(){ui('')},
  sel(i){U.m==='jo'?ui('jt',{sel:i}):ui('',{sel:i})},
  tgt(i){if(U.m==='jt')return ui('jt',{sel:U.sel,from:i});act(V.drawn.s==='R'?{a:'red',j:i}:{a:'black',i:U.sel,j:i})},
  grab(h){act({a:'jack',i:U.sel,j:U.from,h})}
};
M.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](+b.dataset.i)});
M.addEventListener('input',e=>{if(/^n\d$/.test(e.target.id)){seats[+e.target.id[1]].n=e.target.value;saveSeats()}if(e.target.id==='code')wantCode=e.target.value});
M.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='code')A.join()});
$('bQuit').onclick=()=>{if(!V&&!L){page='home';note='';if(R)R.leave();return render()}if(R&&V&&V.phase!=='end')$('sure').showModal();else quit()};
$('talks').innerHTML=TALK.map((c,i)=>`<button data-i="${i}">${mug(c[0],38)}${c[1]}</button>`).join('');
$('talks').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('tray').close();if(Date.now()-lastSay<3000)return;lastSay=Date.now();const i=+b.dataset.i;G?say(0,i):R?.send({a:'say',i})};
$('tray').onclick=e=>{if(e.target===$('tray'))$('tray').close()};$('bT2').onclick=()=>$('tray').close();
$('bYes').onclick=()=>{$('sure').close();quit()};$('bNo').onclick=()=>$('sure').close();
const icon=()=>{$('bSnd').setAttribute('aria-pressed',!mute);$('bSnd').setAttribute('aria-label',mute?'شغّل الصوت':'اقفل الصوت');$('waves').setAttribute('d',mute?'M16 9l6 6M22 9l-6 6':'M16 8.5a5 5 0 010 7M19 5.5a9 9 0 010 13')};
$('bSnd').onclick=()=>{mute=!mute;store.set('mst-mute',mute);icon();snd('mine')};icon();
addEventListener('pointerdown',()=>{if(AC&&AC.state!=='running')AC.resume()});
$('bRules').onclick=()=>{$('rules').showModal();$('rules').scrollTop=0};
$('bBoard').onclick=()=>{$('bt').innerHTML=board();$('board').showModal()};
$('bC2').onclick=()=>$('board').close();$('bClose').onclick=()=>$('rules').close();$('bVid').onclick=()=>{$('rules').close();A.video()};$('film').addEventListener('close',()=>$('vid').pause());$('bV2').onclick=()=>$('film').close();$('bInst').onclick=install;$('bI2').onclick=()=>$('inst').close();
$('sp').innerHTML=[[{r:'K',s:'s'},'ترميه وتسحب كرتين: تشوف الأول وتبدّله أو ترميه، وبعدها تسحب الثاني. إذا طلع واحد منهم J ما تقدر تستخدمه'],[{r:'Q',s:'h'},'تشوف كرت واحد من كروتك، أي كرت تختاره، حتى لو شفته من قبل'],[{r:'J',s:'s'},'تبدّل كرت من كروتك مع أي كرت عند أي لاعب، بدون ما تشوفه'],[{r:'JK',s:'R'},'تزيد أي لاعب كرت من التوزيعة'],[{r:'JK',s:'B'},'تعطي أي لاعب كرت من كروتك']].map(([c,x])=>`<div class="sp">${face(c)}<div>${x}</div></div>`).join('');
$('vals').innerHTML=[[{r:'10',s:'h'},0],[{r:'10',s:'s'},10],[{r:'A',s:'s'},1],[{r:'J',s:'c'},10],[{r:'Q',s:'d'},10],[{r:'K',s:'s'},10]].map(([c,n])=>`<div>${face(c)}= ${n}</div>`).join('')+'<div>2 إلى 9 = رقمها</div>';

/* يكمل من مكانه إذا انقفلت الصفحة */
const lastRoom=store.get('mst-room'),saved=store.get('mst-g6');
addEventListener('hashchange',()=>{wantCode=(location.hash.match(/^#(\d{5})$/)||[])[1]||wantCode;if(!V&&!L){if(wantCode)page='on';render()}});
/* ثابتة مثل التطبيق: بدون تكبير ولا سحب */
for(const g of['gesturestart','gesturechange'])document.addEventListener(g,e=>e.preventDefault());
document.addEventListener('dblclick',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
if(wantCode)page='on';
if(ONLINE&&lastRoom&&(!wantCode||wantCode===lastRoom))room(lastRoom);
else if(!wantCode&&saved&&saved.phase!=='end'){local();G.S=saved;update(G.view(0));G.resume()}
else render();
