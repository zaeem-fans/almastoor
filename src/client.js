const $=i=>document.getElementById(i), M=$('m');
const esc=t=>String(t).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const SU={h:'♥\uFE0E',d:'♦\uFE0E',s:'♠\uFE0E',c:'♣\uFE0E'};
const HAT='<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M10 44C2 30 2 14 12 9c8 2 11 11 12 18C24 16 26 8 30 3c4 5 6 13 6 24 1-7 4-16 12-18 10 5 10 21 2 35z" fill="currentColor"/><path d="M10 44h40v7H10z" fill="#ffc02e"/><circle cx="12" cy="9" r="4.5" fill="#ffc02e"/><circle cx="30" cy="4" r="4" fill="#ffc02e"/><circle cx="48" cy="9" r="4.5" fill="#ffc02e"/><path d="M15 53h30c0 10-6 16-15 16s-15-6-15-16z" fill="#f2d3b8"/><path d="M23 61q7 5 14 0" stroke="#17131a" stroke-width="2" fill="none"/></svg>';
const COL=['#ffd75e','#4fd8d0','#ff9a4d','#8fc1ff','#b9e34f','#ff9ad5','#c9a7ff','#ff8b7b','#8ff0c0','#dcdcdc'];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const face=(c,o={})=>{const t=o.a?'button':'span',up=!!c.r;
  return `<${t} class="c ${up?(red(c)?'r':''):'back'} ${o.cls||''} ${o.a?'pick':''}" ${c.id?`data-c="${c.id}" data-z="${o.z||''}"`:''} ${o.a?`data-a="${o.a}" data-i="${o.i}"`:''} aria-label="${up?label(c):o.al||'كرت مقلوب'}">${up?(joker(c)?HAT:`<b>${c.r}</b><i>${SU[c.s]}</i>`):''}${o.no?`<em class="no">${o.no}</em>`:''}</${t}>`};
// كل كرت في مكانه برقمه، واللي انحرق يبقى مكانه فاضي
const most=l=>Math.max(4,...l.map(c=>c.n)),cell=n=>n<5?`grid-area:${Math.ceil(n/2)}/${(n-1)%2+1}`:`grid-area:${(n-1)%2+1}/${Math.ceil(n/2)}`;
const slots=(l,f)=>Array.from({length:most(l)},(_,k)=>{const i=l.findIndex(c=>c.n===k+1);return `<span style="${cell(k+1)}">${i<0?`<span class="c gap" role="img" aria-label="مكان ${k+1} فاضي"><em class="no">${k+1}</em></span>`:f(l[i],i)}</span>`}).join('');

/* ---------- الحالة ---------- */
const BOTS=['سالم','حمدان','راشد','مبارك','خليفة','سيف'];
let seats=store.get('mst-seats')||[{n:'أنت',b:false},...BOTS.slice(0,3).map(n=>({n,b:true}))];
seats.forEach((s,i)=>s.b=i>0);
// صفحة «الخاين» في تحدي المجلس تنبني من نفس الكود (window.SOLO)، واللعبة ما تنعرض في موقع المستور
const SOLO=window.SOLO||null,LIST=Object.keys(KINDS).filter(k=>k!=='t');
let kind=SOLO||(LIST.includes(store.get('mst-kind'))?store.get('mst-kind'):'m');
if(SOLO){try{const n=localStorage.getItem('majlis-name');if(n)seats[0].n=n.slice(0,14)}catch{}} // نفس الاسم في تحدي المجلس
const PLAY={m:Game,s:Shayeb,k:Kathab,c:Hokm,d:Memory,j:Jackaroo,t:Khayen}, KEYS={m:'mst-g6',s:'mst-s1',k:'mst-k1',c:'mst-c1',d:'mst-d1',j:'mst-j1',t:'mst-t1'};
let V=null, G=null, L=null, R=null, U={m:'',sel:-1,from:-1}, note='';
// V: اللي أشوفه من اللعبة، G: لعبة محلية ضد البوتات، L: غرفة الانتظار، R: اتصال الغرفة
const ONLINE=!!SOLO||/(^|\.)pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
// اسم الخادم حسب ما انكتب وقت إنشائه في Cloudflare
const SERVERS=/pages\.dev$|workers\.dev$/.test(location.hostname)?['almastoor-rooms','almastoor'].map(n=>`wss://${n}.hmdoon99.workers.dev`):[`ws://${location.hostname}:8787`];
let srv=0;

const setKind=k=>{if(SOLO)return;kind=k;store.set('mst-kind',k)};
function local(){const k=kind,g=G=new PLAY[k]({sync(){store.set(KEYS[k],g.S);update({...g.view(0),kind:k})}})}
const act=m=>{U={m:'',sel:-1,from:-1};if(G)G.act(0,m);else R?.send(m);if(V)render()};

/* ---------- الغرف ---------- */
const WHY={none:'ما في غرفة بهالرقم. تأكد من الرقم',started:'اللعبة بدأت في هالغرفة. انتظرهم يخلصون',full:'الغرفة مليانة، أقصى شي 10 لاعبين',bad:'صار خطأ، جرّب مرة ثانية'};
function room(code,mk,back){ // back: رجوع تلقائي لغرفة قديمة، إذا خلصت ما نطلع تنبيه
  let key=store.get('mst-key');if(!key){key=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');store.set('mst-key',key)}
  let ws,off=false,tries=0,ok=false,ping=0;
  const quit=e=>{off=true;clearInterval(ping);try{ws.close()}catch{}if(R===api){R=null;L=V=W=null;vstop();store.set('mst-room',null);note=e||'';page=e?(mk||page==='on'||SOLO?'on':TABS.includes(page)?page:'join'):page;busy=false;render()}};
  const open=()=>{
    if(off)return;
    const w=ws=new WebSocket(`${SERVERS[srv%SERVERS.length]}/ws/${code}`);
    const slow=setTimeout(()=>{if(w.readyState!==1)w.close()},9000);
    w.onopen=()=>{clearTimeout(slow);w.send(JSON.stringify({a:'join',k:key,n:seats[0].n,code,kind,mk:mk&&!ok}))};
    w.onmessage=e=>{
      let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='v')return vsig(m);
      if(m.t==='p')return kPos(m.l,m.snap);
      if(m.t==='n')return toast(m.x);
      if(m.t==='no'){if(m.e==='taken'){off=true;clearInterval(ping);R=null;return create()}return quit(back&&!ok?'':WHY[m.e]||WHY.bad)}
      if('lgw'.includes(m.t)){
        if(SOLO&&m.kind&&m.kind!==SOLO){api.send({a:'leave'});return quit('هذا الرقم مب لغرفة الخاين')}
        // دعوة قديمة لغرفة خاين: نوديه للعبة في مكانها الجديد
        if(!SOLO&&m.kind==='t'){store.set('mst-room',null);off=true;return location.replace(`https://majlis7.pages.dev/khayen#${code}`)}
        ok=true;tries=0;busy=false;wantCode='';if(m.kind)setKind(m.kind);note='';store.set('mst-room',code);api.info=m;$('net').hidden=true;vsync(m);
        if(m.t==='l'){L=m;V=W=null;render()}else if(m.t==='w'){W=m;V=L=null;render()}else{L=W=null;update({...m.v,kind:m.kind||'m'})}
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

//VOICE
//GAMES
//MORE
//PARTY
/* ---------- الصوت ---------- */
let mute=store.get('mst-mute')===true,AC=null;
//MUSIC
let music=!SOLO&&store.get('mst-music')!==false,MB=null,mi=0,mt=0;
function tune(){ // تشتغل وتوقف حسب الحال. ما تشتغل في الغرف أبداً، وتوقف مع فيديو الشرح أو التطبيق بالخلفية
  const on=music&&!mute&&!document.hidden&&AC?.state==='running'&&!$('film').open&&!R;
  if(!on){if(MB){MB.disconnect();MB=null}return}
  if(!MB){MB=AC.createGain();MB.gain.value=.3;MB.connect(AC.destination);mi=0;mt=AC.currentTime+.1}
  const table=!!V&&V.phase!=='end';
  if(mt<AC.currentTime)mt=AC.currentTime+.05;
  while(mt<AC.currentTime+.4){beat(AC,MB,mi,mt,table);mt+=mi++%2?.32:.46} // سوينغ: طويلة ثم قصيرة
}
setInterval(()=>{try{tune()}catch{}},120);
const wake=()=>{try{if(music&&!mute)AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC&&AC.state!=='running')AC.resume()}catch{}};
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

/* ---------- لوحة الترتيب: عدد مرات الفوز في الغرف الأونلاين ---------- */
let lb=null,lbErr=false,lbKind='',lbBusy=false;
async function loadLb(){
  if(lbBusy)return;lbBusy=true;lbErr=false;let got=null;
  if(ONLINE)for(const s of SERVERS)try{
    const r=await fetch(`${s.replace(/^ws/,'http')}/board`,{cache:'no-store'});if(!r.ok)continue;got=await r.json();break;
  }catch{}
  if(got)lb=got;else lbErr=true;lbBusy=false;if(page==='log'&&!V&&!L&&!W)render();
}
function lbPage(){
  const rows=Object.entries(lb||{}).map(([n,g])=>{const l=Object.entries(g).filter(([k])=>LIST.includes(k)&&(!lbKind||k===lbKind));return {n,p:l.reduce((a,[,x])=>a+x[0],0),w:l.reduce((a,[,x])=>a+x[1],0)}}).filter(x=>x.p).sort((a,b)=>b.w-a.w||a.p-b.p||a.n.localeCompare(b.n,'ar'));
  const chips=['',...LIST].map((k,i)=>`<button data-a="bk" data-i="${i}" aria-pressed="${k===lbKind}">${k?KINDS[k].name:'الكل'}</button>`).join('');
  const body=rows.length?rows.map((x,i)=>`<div class="br"><i class="${i<3?'top':''}">${i+1}</i><span>${esc(x.n)}</span><b>${x.w} فوز</b></div>`).join(''):`<p class="lead">${board?'ما في نتايج لين الحين. العبوا قيم كامل في غرفة أونلاين، لاعبين أو أكثر، ويطلع اسمكم هني.':lbErr?'ما قدرنا نجيب اللوحة. تأكد من النت وافتحها مرة ثانية.':'لحظة...'}</p>`;
  return `<div class="tab lbp"><div class="bks">${chips}</div>${body}</div>`;
}

/* ---------- مطرقة النيون: تدق مرتين لما لاعب ينهي الجولة ---------- */
let gv=null; // الطبقة المعروضة الحين
const gvOff=()=>{if(!gv)return;clearTimeout(gv.t);cancelAnimationFrame(gv.f);gv.el.remove();gv=null};
function knockSnd(){
  if(mute)return;
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    if(AC.state!=='running')AC.resume();
    const R=AC.sampleRate,b=AC.createBuffer(1,R*1.2|0,R),d=b.getChannelData(0);let ph=0,max=0;
    for(let i=0;i<d.length;i++){
      const t=i/R;let x=0;
      for(const [f,a,tau] of[[330,.7,.18],[660,.5,.14],[1320,.3,.1],[1975,.15,.08]])x+=a*Math.sin(2*Math.PI*f*t)*Math.exp(-t/tau);
      ph+=2*Math.PI*80*(1+1.2*Math.exp(-t/.03))/R;x+=.5*Math.sin(ph)*Math.exp(-t/.1)+.4*(Math.random()*2-1)*Math.exp(-t/.006);
      d[i]=x*Math.min(1,i/40);max=Math.max(max,Math.abs(d[i]));
    }
    for(let i=0;i<d.length;i++)d[i]/=max;
    for(const [at,v] of[[.6,.5],[1.25,.8]]){const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(AC.destination);s.start(AC.currentTime+at)}
  }catch{}
}
function gavel(name){
  gvOff();
  const cl=x=>Math.max(0,Math.min(1,x)),mix=(a,b,k)=>a+(b-a)*k;
  const ang=t=>{for(const h of[.6,1.25]){if(t>=h-.4&&t<h-.12)return mix(h<1?-55:0,-55,cl((t-h+.4)/.28));if(t>=h-.12&&t<h)return mix(-55,0,((t-h+.12)/.12)**2);if(t>=h&&t<h+.25)return mix(0,-22,(t-h)/.25)}return t<.2?-55:t<1.25?-22:mix(-22,0,cl((t-1.5)/.2))};
  const neon=(body,c)=>`<g fill="none" stroke="${c}" stroke-linejoin="round" stroke-linecap="round"><g stroke-width="14" opacity=".22">${body}</g><g stroke-width="5">${body}</g></g>`;
  const head=neon('<rect x="148" y="292" width="94" height="108" rx="16"/><rect x="139" y="292" width="112" height="22" rx="10"/><rect x="139" y="378" width="112" height="22" rx="10"/><rect x="242" y="335" width="125" height="26" rx="12"/>','#ffd75e');
  const txt=(y,s,c,size,glow)=>`<text x="195" y="${y}" text-anchor="middle" direction="rtl" font-family="Lalezar,Tahoma" font-size="${size}" fill="${c}" style="filter:drop-shadow(0 0 10px ${glow})">${s}</text>`;
  const who=name==='أنت'?txt(560,'أنت','#fff',62,'#4fd8d0')+txt(615,'أنهيت الجولة','#ffd75e',38,'#ff9a4d'):txt(560,esc(name),'#fff',name.length>9?44:62,'#4fd8d0')+txt(615,'أنهى الجولة','#ffd75e',38,'#ff9a4d');
  const el=document.createElement('div');el.id='gavel';el.setAttribute('role','status');el.setAttribute('aria-label',`${name} أنهى الجولة`);
  el.innerHTML='<svg viewBox="0 100 390 600" aria-hidden="true"></svg>';el.onclick=gvOff;document.body.append(el);
  const svg=el.firstChild,still=matchMedia('(prefers-reduced-motion:reduce)').matches,t0=performance.now();
  const me=gv={el,t:setTimeout(gvOff,3200),f:0};
  const draw=now=>{
    if(gv!==me)return;
    const t=still?2.2:(now-t0)/1000,h=t>=1.25?cl((t-1.25)/.35):t>=.6?cl((t-.6)/.35):-1,fl=t<.6?0:(t<.9&&Math.floor(t*22)%2?.35:1);
    svg.innerHTML=`<g transform="rotate(${-ang(t)} 355 350)">${head}</g>${neon('<path d="M95 425h200M115 445h160"/>','#4fd8d0')}${h>=0&&h<1?`<g opacity="${1-h}">${neon(`<circle cx="195" cy="405" r="${50+190*h}"/>`,'#ff4d8d')}</g>`:''}<g opacity="${fl}"><rect x="38" y="490" width="314" height="150" rx="26" fill="none" stroke="#ff4d8d" stroke-width="12" opacity=".25"/><rect x="38" y="490" width="314" height="150" rx="26" fill="none" stroke="#ff4d8d" stroke-width="4"/>${who}</g>`;
    el.style.opacity=cl((3.2-t)/.35);
    if(!still&&t<3.2)me.f=requestAnimationFrame(draw);
  };
  draw(t0);knockSnd();
}

/* ---------- تحديث الطاولة: الصوت والحركة من الفرق بين الحالتين ---------- */
function update(v){
  const o=V;V=v;if(!v.peek?.length)seen5.clear();
  if(v.tie&&v.phase!=='end'&&(!o||o.round!==v.round))toast(`الجولة الحاسمة بين ${v.tie.map(i=>v.p[i].n).join(' و')}`);
  if(!o||o.phase!==v.phase||o.turn!==v.turn||o.drawn?.id!==v.drawn?.id)U={m:'',sel:-1,from:-1};
  if(o&&o.round===v.round&&o.hist.length===v.hist.length&&!(o.caller>=0)&&v.caller>=0&&v.phase!=='end')gavel(v.p[v.caller].n);
  const old=new Map();document.querySelectorAll('[data-c]').forEach(e=>old.set(e.dataset.c,[e.dataset.z,e.getBoundingClientRect()]));
  const deck=(v.src!=null?document.querySelector(`[data-s="${v.src}"]`):$('deck'))?.getBoundingClientRect();
  render();
  if(!o||!old.size||o.round!==v.round||o.hist.length!==v.hist.length||v.phase==='end')return v.phase==='end'||v.phase==='peek'?0:turnSound(o,v);
  let drew=false;const had=new Set([...o.p.flatMap(x=>x.cards),...(o.under||[]),o.top||{},o.drawn||{}].map(c=>c.id));
  document.querySelectorAll('[data-c]').forEach(e=>{const was=old.get(e.dataset.c);
    if(was){if(was[0]!==e.dataset.z)fly(was[1],e)}else if(!had.has(+e.dataset.c)){if(e.dataset.z!=='d'||'kc'.includes(v.kind))drew=true;fly(deck,e)}});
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
  const live=live_(),pause=G&&(document.hidden||document.querySelector('dialog[open]'));
  if(pause)return;
  if(live&&V.left>0){
    V.left--;const k=$('clk');
    if(k){k.textContent=V.left;k.parentNode.classList.toggle('low',low());k.nextElementSibling.style.transform=`scaleX(${V.left/lim()})`}
    if(V.left>0&&V.left<=5&&V.turn===V.me&&!['bot','peek','claim'].includes(V.phase))snd('tick');
  }
  if(G)G.tick();
},1000);
const live_=()=>['turn','drawn','second','burn2','bot','claim'].includes(V.phase)||(!!R&&V.phase==='peek')||(V.kind==='t'&&V.phase!=='end');

/* ---------- الرسم ---------- */
const pill=i=>`<span class="pl" style="--p:${(V.kind==='j'?JC:COL)[i]}">${esc(V.p[i].n)}</span>`;
const rich=t=>esc(t).replace(/§(\d)§/g,(_,i)=>V.p[i]?pill(+i):'');
let scr='',was='';const TABS=['games','log','join','me'];
/* التحديث: كل ما ترجع للعبة يتأكد من النسخة، ويحدّث بروحه إذا ما كنت وسط جولة */
const VER=$('tabs').dataset.v;let fresh_=false,asked=0;
async function renew(){
  if(SOLO||!ONLINE||document.hidden||Date.now()-asked<15000)return;asked=Date.now();
  try{
    const v=(await(await fetch('version.txt?'+Date.now(),{cache:'no-store'})).text()).trim(),k='mst-re'+v;
    if(!/^\d+$/.test(v)||+v<=+VER||sessionStorage.getItem(k))return;sessionStorage.setItem(k,1);
    fresh_=true;render();
  }catch{}
}
/* عداد الزيارات: اللي يطلع ويرجع بعد نص ساعة ينحسب زيارة جديدة */
let vis=null,visBusy=false;
const visText=()=>vis?`عدد الزيارات <b>${vis.n.toLocaleString('en')}</b>`:'';
async function visit(){
  if(SOLO||!ONLINE||document.hidden||visBusy)return;visBusy=true;
  const q=Date.now()-(store.get('mst-visit')||0)>18e5?1:0;
  for(const s of SERVERS)try{
    const r=await fetch(`${s.replace(/^ws/,'http')}/visits?new=${q}`,{method:'POST'});if(!r.ok)continue;
    const j=await r.json();if(!(j.n>0))continue;
    vis={n:+j.n};store.set('mst-visit',Date.now());const e=$('vis');if(e)e.innerHTML=visText();break;
  }catch{}
  visBusy=false;
}
addEventListener('visibilitychange',()=>{if(!document.hidden)visit();else if(vis)store.set('mst-visit',Date.now())});addEventListener('online',visit);visit();
addEventListener('visibilitychange',renew);addEventListener('pageshow',renew);setInterval(renew,60000);
function render(){
  M.style.removeProperty('--rest');
  if(!V)gvOff();
  if(!V||V.phase!=='roam')kClose();
  const s=V?(V.phase==='end'?'end':'game'):L||W?'lobby':'home';document.body.className='s-'+s;if(s!=='home')page=R?'on':'bots';$('ttl').textContent=KINDS[kind].name;
  $('bQuit').hidden=s==='home';$('ttl').hidden=s==='home';$('bBoard').hidden=s!=='game'||V.kind==='t';
  if(!R)$('net').hidden=true;
  const f=document.activeElement?.id,tk=[...document.querySelectorAll('.talking')].map(e=>e.dataset.s);
  M.innerHTML=s==='home'?home():s==='lobby'?(W?waiting():lobby()):s==='end'?results():V.kind==='t'?tableT():V.kind==='s'?tableS():({k:tableK,c:tableC,d:tableD,j:tableJ}[V.kind]||table)();
  if(R){marks();tk.forEach(i=>document.querySelector(`#m [data-s="${i}"]`)?.classList.add('talking'))}
  if(f&&s==='home')$(f)?.focus();
  if(s!==scr){scr=s;M.scrollTop=0}
  const tab=s==='home'&&TABS.includes(page);document.body.classList.toggle('tabs',tab);document.querySelector('meta[name=theme-color]')?.setAttribute('content',tab?'#2a242f':'#74102a');$('tabs').hidden=!tab;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.t===page?'page':'false'));
  if(tab){$('ttl').textContent={games:'ألعاب الورق',log:'لوحة الترتيب',join:'ادخل غرفة',me:'حسابي'}[page]}
  const at=s+page;if(at!==was){if(was&&s==='home'&&M.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches)M.animate(tab&&was.startsWith('home')&&TABS.includes(was.slice(4))?[{opacity:.2},{opacity:1}]:[{transform:`translateX(${tab?40:-40}px)`,opacity:.2},{transform:'none',opacity:1}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'});was=at;M.scrollTop=0}
  if(fresh_&&(s==='home'||s==='end')&&!busy)location.reload();
  $('bInst').hidden=!!SOLO||!(s==='home'&&page==='games'&&ONLINE&&!APP);$('bRules').hidden=tab;$('bSnd').hidden=page==='me'&&tab;$('bMus').hidden=$('bSnd').hidden||!!R;
  $('bQuit').textContent=s==='home'?'رجوع':'خروج';if(s==='home'){$('bQuit').hidden=tab;$('ttl').hidden=!tab}
  if(SOLO){document.body.classList.toggle('mjhome',s==='home'&&!busy);$('bMus').hidden=true}
}
const IC={ // أيقونتين الشاشة الأولى
  on:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 16a34 34 0 100 68 34 34 0 000-68z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M16 50h68M50 16c-22 20-22 48 0 68M50 16c22 20 22 48 0 68" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="74" r="13" fill="#4fd8d0"/><path d="M4 100c0-26 40-26 40 0z" fill="#4fd8d0"/><circle cx="76" cy="74" r="13" fill="#ff9a4d"/><path d="M56 100c0-26 40-26 40 0z" fill="#ff9a4d"/></svg>',
  bot:'<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8v14" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="8" r="6" fill="#ffc02e"/><rect x="18" y="22" width="64" height="52" rx="16" fill="currentColor"/><rect x="6" y="38" width="9" height="20" rx="4" fill="currentColor"/><rect x="85" y="38" width="9" height="20" rx="4" fill="currentColor"/><circle cx="37" cy="45" r="7.5" fill="#d3122f"/><circle cx="63" cy="45" r="7.5" fill="#d3122f"/><path d="M37 61h26" stroke="#17131a" stroke-width="5" stroke-linecap="round"/><path d="M26 100c0-26 48-26 48 0z" fill="currentColor"/></svg>'};
const LIONS_END=Date.parse('2026-12-31T04:10:00+04:00');
// الصفحة الرئيسية: المستور على منصة ذهبية، وباقي الألعاب أزرار بارزة تحته
const GI=['<path d="M2 16C9 6 23 6 30 16C23 26 9 26 2 16Z" fill="none" stroke="C" stroke-width="2.5"/><circle cx="16" cy="16" r="5" fill="C"/>','<path d="M4 24 2 9l8 6 6-10 6 10 8-6-2 15zM5 27h22v3H5z" fill="C"/>','<path d="M16 29C-6 14 7-2 16 9c9-11 22 5 0 20Z" fill="C"/>','<path d="M16 2c6 9 14 11 14 18 0 6-8 8-12 3l2 7h-8l2-7c-4 5-12 3-12-3C2 13 10 11 16 2Z" fill="C"/>','<path d="M16 1l11 15-11 15L5 16z" fill="C"/>','<path d="M11 2h10v9h9v10h-9v9H11v-9H2V11h9z" fill="C"/>'];
const gold=(i,k)=>`<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="au-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#d9a93f"/><stop offset="1" stop-color="#9a6d1c"/></linearGradient></defs>${GI[i%GI.length].replaceAll('"C"',`"url(#au-${k})"`)}</svg>`;
const podium=()=>{const b=(k,i,c)=>`<button class="${c}" data-a="game" data-k="${k}">${gold(i,k)}<b>${KINDS[k].name}</b></button>`;
  return `<div class="pdh"><i class="plinth"></i>${b(LIST[0],0,'pdb')}</div><h2 class="vh">باقي الألعاب</h2><div class="pods">${LIST.slice(1).map((k,i)=>b(k,i+1,'pod')).join('')}</div>`};
const lions=()=>Date.now()<LIONS_END?`<div class="lions"><h2>أسود اللعبة 🦁</h2><ul>${['أحمد سعيد','راشد سعيد','أيمن خليفة'].map(n=>`<li>👑 ${n}</li>`).join('')}</ul></div>`:'';
let page=SOLO?'home':'games'; // games / home / on / bots
function home(){
  const n=kind==='j'?3:seats.length-1,err=note?`<p class="note" role="alert">${esc(note)}</p>`:'',name=`<label for="n0">اسمك</label><input id="n0" maxlength="14" value="${esc(seats[0].n)}" autocomplete="off">`;
  if(busy&&['games','log','home','join','me'].includes(page))return '<div class="home wait"><h2>لحظة</h2><p>ندخلك الغرفة...</p></div>';
  if(page==='games')return `<div class="tab"><div class="quick"><label for="code">رقم الغرفة</label><input id="code" inputmode="numeric" maxlength="5" placeholder="اكتبه وتدخل على طول" autocomplete="off" value="${esc(wantCode)}"></div>${err}${podium()}${lions()}<p id="vis">${visText()}</p></div>`;
  if(SOLO)return mjHome(name,err);
  if(page==='log')return lbPage();
  if(page==='join')return `<div class="set tab"><p class="lead">اكتب رقم الغرفة اللي وصلك من ربعك، وتدخل على نفس اللعبة.</p>${err}<div class="box">${name}<label for="code">رقم الغرفة</label><input id="code" class="huge" inputmode="numeric" maxlength="5" placeholder="•••••" autocomplete="off" value="${esc(wantCode)}"></div><button class="go" data-a="join" ${busy?'disabled':''}>${busy?'لحظة...':'ادخل الغرفة'}</button></div>`;
  if(page==='me')return `<div class="set tab"><div class="box">${name}<small>هذا الاسم يطلع لربعك في الغرف</small></div><div class="rows"><button data-a="mute"><span>الأصوات</span><i class="sw ${mute?'':'on'}"></i></button><button data-a="music"><span>الموسيقى</span><i class="sw ${music&&!mute?'on':''}"></i></button>${ONLINE&&!APP?'<button data-a="inst"><span>ثبّت اللعبة على الجوال</span><i>‹</i></button>':''}<div><span>النسخة</span><i>${VER}</i></div></div></div>`;
  if(page==='on')return `<div class="set sub"><div class="ico">${icon2(kind)}</div><h2>${KINDS[kind].name} أونلاين</h2>${name}${err}
    <button class="go" data-a="create" ${busy?'disabled':''}>${busy?'لحظة...':'أنشئ غرفة'}</button>
    <p class="or">أو ادخل غرفة ربعك</p>
    <div class="join"><input id="code" inputmode="numeric" maxlength="5" placeholder="رقم الغرفة" aria-label="رقم الغرفة" autocomplete="off" value="${esc(wantCode)}"><button data-a="join" ${busy?'disabled':''}>ادخل</button></div></div>`;
  if(page==='bots')return `<div class="set sub"><div class="ico">${icon2(kind)}</div><h2>${KINDS[kind].name}</h2>${name}
    <span class="lb" id="lb">كم بوت تلعب ضده؟</span><div class="cnt" role="group" aria-labelledby="lb">${(kind==='j'?[3]:[1,2,3,4,5]).map(i=>`<button data-a="count" data-i="${i}" aria-pressed="${i===n}" ${i+1<KINDS[kind].min?'disabled':''} aria-label="${i} بوت">${i}</button>`).join('')}</div>
    <button class="go" data-a="start">ابدأ اللعب</button>
    <details><summary>غيّر أسماء البوتات</summary>${seats.slice(1,kind==='j'?4:undefined).map((s,i)=>`<input id="n${i+1}" maxlength="14" value="${esc(s.n)}" aria-label="اسم البوت ${i+1}" style="border-inline-start:10px solid ${COL[i+1]}">`).join('')}</details></div>`;
  return `<div class="gp">${icon2(kind)}<h2>${KINDS[kind].name}</h2><p>${TAG[kind]}</p><small class="chip">${kind==='j'?'4 لاعبين، فريقين':`من ${KINDS[kind].min} إلى 10 لاعبين`}</small>${err}
  <div class="modes">${ONLINE?`<button class="go" data-a="page" data-i="1">${IC.on}<span><b>أونلاين</b><small>غرفة مع ربعك</small></span></button>`:''}<button data-a="page" data-i="2">${IC.bot}<span><b>ضد البوتات</b><small>${kind==='j'?'3 بوتات، واحد منهم معك':`من ${KINDS[kind].min-1} إلى 5`}</small></span></button></div></div>`;
}
/* صفحة الخاين في تحدي المجلس: بنفس ترتيب باقي ألعاب المجلس */
const mjIc=d=>`<svg class="mjic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const mjAv=()=>`<svg viewBox="8 6 84 114" aria-hidden="true"><path d="M14 120Q14 84 36 82H64Q86 84 86 120Z" fill="#0d7c78"/><path d="M38 82Q50 92 62 82" fill="none" stroke="#fff" stroke-width="4"/><text x="50" y="112" text-anchor="middle" font-family="Tajawal,sans-serif" font-weight="800" font-size="20" fill="#fff">1</text><rect x="22" y="20" width="56" height="62" rx="27" fill="#f5b021"/><circle cx="39" cy="50" r="4" fill="#2a0a12"/><circle cx="61" cy="50" r="4" fill="#2a0a12"/><path d="M40 64q10 8 20 0" fill="none" stroke="#2a0a12" stroke-width="3.5" stroke-linecap="round"/><path d="M24 34Q50 22 76 34V42Q50 30 24 42Z" fill="#0d7c78"/></svg>`;
function mjHome(name,err){
  const bot=page==='bots',n=seats.length-1,my=seats[0].n==='أنت'?'':seats[0].n;
  return `<div class="mj"><div class="mjsadu"></div><div class="mjtop"><button data-a="mjback" aria-label="رجوع">${mjIc('<path d="M9 5l7 7-7 7"/>')}</button><h2>الخاين</h2></div>
  <label class="mjme">${mjAv()}<input id="n0" maxlength="14" value="${esc(my)}" placeholder="اكتب اسمك" aria-label="اسمك" autocomplete="off"></label>${err}
  <div class="mjmodes"><button data-a="page" data-i="1" aria-pressed="${!bot}">${mjIc('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-9 13-9 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.5.8 3.5 3 3.5 5.5"/>')}<b>مع ربعك</b></button><button data-a="page" data-i="2" aria-pressed="${bot}">${mjIc('<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2M1.5 13v3M22.5 13v3"/><circle cx="12" cy="3" r="1"/>')}<b>ضد البوت</b></button></div>
  <section class="mjbox">${bot?`<p>كم بوت تلعب ضده؟</p><div class="cnt" role="group">${[3,4,5].map(i=>`<button data-a="count" data-i="${i}" aria-pressed="${i===n}">${i}</button>`).join('')}</div><button class="mjgo" data-a="start">ابدأ اللعب</button>`
  :`<p>من 4 إلى 10 لاعبين، كل واحد من جواله.</p><button class="mjgo" data-a="create" ${busy?'disabled':''}>${busy?'لحظة...':'سوّ غرفة جديدة'}</button><div class="mjjoin"><input id="code" inputmode="numeric" maxlength="5" placeholder="رمز الغرفة" aria-label="رمز الغرفة" autocomplete="off" value="${esc(wantCode)}"><button class="mjgo" data-a="join" ${busy?'disabled':''}>ادخل</button></div>`}</section>
  <details class="mjbox"><summary>طريقة اللعب</summary>${RULES.t.replace(/<h2>.*?<\/h2>/,'')}</details></div>`;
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
const COPY='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H4v13h4"/></svg>';
const codeBtn=c=>`<div class="cpy"><div class="code" data-a="copy">${esc(c)}</div><button data-a="copy" aria-label="انسخ رقم الغرفة">${COPY}<span>انسخ الرقم</span></button></div>`;
/* دخل متأخر والقيم شغال: ينتظر الجولة الجاية */
let W=null;
function waiting(){
  const w=W;
  return `<div class="lob"><p>${KINDS[kind].name}، رقم الغرفة</p>${codeBtn(w.code)}<h2>${w.end?'خلصت الجولة':'اللعب شغال'}</h2><p>${w.end?'بتدخل معهم الحين':'بتلعب معهم من الجولة الجاية'}</p>
  ${w.host&&w.end?'<button class="go" data-a="next">الجولة التالية</button>':''}${micBtn('wide-b')}
  <h3>اللاعبين (${w.ps.length} من ${KINDS[kind].max||10})</h3><ul class="${w.ps.length>4?'two':''}">${w.ps.map((p,i)=>`<li data-s="${i}"><span class="pl" style="--p:${COL[i]}">${esc(p.n)}</span><small>${p.wait?(i===w.me?'ينتظر (أنت)':'ينتظر'):'المجموع '+p.tot}</small>${i===w.me?'':mark(i)}</li>`).join('')}</ul></div>`;
}
function lobby(){
  const l=L,tot=l.ps.length+l.bots;
  return `<div class="lob"><div class="gn">${icon2(kind)}<b>${KINDS[kind].name}</b></div><p>رقم الغرفة</p>${codeBtn(l.code)}
  <button class="go" data-a="share">أرسل الدعوة</button>
  ${micBtn('wide-b')}
  <h3>اللاعبين (${tot} من ${KINDS[kind].max||10})</h3><ul class="${tot>4?'two':''}">${l.ps.map((p,i)=>`<li data-s="${i}"><span class="pl" style="--p:${COL[i]}">${esc(p.n)}</span><small>${p.host?'صاحب الغرفة':''}${p.on?'':' غايب'}${i===l.me?' (أنت)':''}</small>${i===l.me?'':mark(i)}</li>`).join('')}${Array.from({length:l.bots},(_,i)=>`<li><span class="pl" style="--p:${COL[l.ps.length+i]}">بوت</span></li>`).join('')}</ul>
  ${kind==='j'?'<p>صاحب الغرفة وأول واحد يدخل بعده فريق واحد. والناقص تكمّله البوتات</p>':''}
  ${l.host?`<div class="step"><span>عدد البوتات</span><button data-a="bots" data-i="${l.bots-1}" ${l.bots<1?'disabled':''} aria-label="انقص بوت">−</button><b>${l.bots}</b><button data-a="bots" data-i="${l.bots+1}" ${tot>=(KINDS[kind].max||10)?'disabled':''} aria-label="زيد بوت">+</button></div>
  <button class="go" data-a="begin" ${tot<KINDS[kind].min?'disabled':''}>${tot<KINDS[kind].min?(KINDS[kind].min>2?`${KINDS[kind].name} تبي 3 على الأقل`:'ننتظر لاعب ثاني'):'ابدأ اللعب'}</button>`:`<p>ننتظر ${esc(l.hostName||'صاحب الغرفة')} يبدأ اللعب...</p>`}</div>`;
}
/* أماكن اللاعبين: أنت تحت، بعدك اللي على يمينك ثم فوق ثم اليسار */
const POS=[,[[50,11]],[[16,22],[84,22]],[[11,30],[50,11],[89,30]],[[11,36],[29,11],[71,11],[89,36]],[[11,43],[16,14],[50,11],[84,14],[89,43]],[[9,54],[10,26],[34,9],[66,9],[90,26],[91,54]],[[9,56],[9,31],[27,10],[50,8],[73,10],[91,31],[91,56]],[[9,68],[9,44],[10,19],[34,9],[66,9],[90,19],[91,44],[91,68]],[[9,68],[9,44],[9,20],[29,9],[50,8],[71,9],[91,20],[91,44],[91,68]]];
const badge=i=>{
  if(V.turn!==i||V.phase==='peek')return '';
  const w=i===V.me?(V.caller>=0?'دورك الأخير':'دورك'):V.drawn?(V.kk?(V.more?'سحب الأول':'سحب الثاني'):'سحب كرت'):'دوره';
  return `<span class="turn ${low()?'low':''}">${V.phase==='claim'?'رمى':w}${live_()?` <b id="clk">${V.left}</b><s style="transform:scaleX(${V.left/lim()})"></s>`:''}</span>`};
const lim=()=>V.kind==='t'?V.lim:V.phase==='claim'?5:V.kind==='j'?JTIME:LIMIT,low=()=>live_()&&V.left<=(V.phase==='claim'?2:5);
// أماكن المستور: كم لاعب فوق وكم على كل جنب، والكروت تكبر على قد المساحة
const SEATS=[,[1,0],[0,1],[1,1],[2,1],[3,1],[2,2],[3,2],[4,2],[5,2]];
const seatAt=(n,q)=>{ // q: ترتيبه بعدي، من يميني
  const [t,s]=SEATS[n],side=j=>n>7||n===5?`calc(var(--sh)*${j+1.5} + ${5*(j+1)}px)`:n>5?`calc(var(--H)*${n===6?.07:.05} + var(--sh)*${j+.5} + ${6*j}px)`:`calc(var(--H)*${[,,.28,.36,.44][n]})`;
  if(q<s)return `left:calc(100% - var(--sw)/2);top:${side(s-1-q)}`;
  if(q>=s+t)return `left:calc(var(--sw)/2);top:${side(q-s-t)}`;
  const i=q-s;return `left:${t>3?`calc(100% - var(--sw)/2 - (100% - var(--sw))*${i/(t-1)})`:`calc(50% + (var(--sw) + 8px)*${(t-1)/2-i})`};top:calc(var(--sh)/2)`;
};
const seatW=n=>({5:'(var(--H)*.96 - 6px)/2',6:'(var(--H)*.93 - 6px)/2',7:'(var(--H)*.95 - 6px)/2',8:'(var(--H) - 10px)/3',9:'(var(--H) - 10px)/3'}[n]||'var(--H)');
const wide=n=>({6:4,7:5,8:4,9:5}[n]||4); // كم خانة جنب بعض في أعرض صف
function table(){
  const v=V.me,me=V.p[v],k=V.p.length,mine=V.turn===v&&!V.auto,d=V.drawn,can=V.can;
  // خطوتي الحالية
  let ph=V.phase;
  if(ph==='peek')ph=me.ok?'wait':'peek';
  else if(['turn','drawn','second','burn2'].includes(ph)&&!mine)ph='watch';
  else if(ph==='drawn'&&d.r==='JK')ph=d.s==='R'?'jr':me.cards.length?'jb':'drawn';
  else if(U.m)ph=U.m;
  const tgt=ph==='jr'||(ph==='jb'&&U.sel>=0)||(ph==='jt'&&U.from<0);
  let ops='';
  for(let q=1;q<k;q++){const i=(v+q)%k,x=V.p[i],hit=tgt&&(ph!=='jt'||x.cards.length),t=hit?'button':'div',at=seatAt(k-1,q-1);
    ops+=`<${t} class="op ${V.turn===i&&V.phase!=='peek'?'on':''} ${hit||(ph==='jt'&&U.from===i)?'tgt':''} ${x.away?'gone':''}" style="--p:${COL[i]};${at}" data-s="${i}" ${hit?`data-a="tgt" data-i="${i}"`:''}>${badge(i)}<strong>${pill(i)}</strong><span class="cs" style="--k:${Math.ceil(most(x.cards)/2)}">${slots(x.cards,c=>face(c,{z:'h'+i,no:c.n,cls:c.pub?'pub':''}))}</span></${t}>${mark(i,at)}`}
  const pick=ph==='jt'&&U.from>=0,a={peek:me.cards.filter(c=>c.r).length<2?'peek':'',drawn:'swap',jb:'sel',jo:'sel',burn:'burn',burn2:'burn',q:'look',take:'takeit'}[ph],list=pick?V.p[U.from].cards:me.cards,k2=Math.ceil(most(list)/2);
  const hand=slots(list,(c,i)=>{const no=c.n,sec=!pick&&c.r&&c.id!==V.show,left=sec?peekLeft(c.id):0,shut=sec&&!left;if(shut)c={id:c.id,seen:true};const hide=sec&&!shut;
    return `${face(pick?{...c,id:0}:c,{z:'h'+v,i,no,a:hide?'see':pick?'grab':shut&&ph==='peek'?'':a,cls:(hide?`seen sec ${H?.i===i?'held':''} `:c.r?'':c.pub?'pub ':c.seen?'seen ':'')+(!pick&&U.sel===i?'sel':''),al:pick?`كرت ${no} عند ${esc(V.p[U.from].n)}`:`كرتك رقم ${no}`})}${hide?`<s class="cd" style="animation-delay:${left-SEE}ms"></s>`:''}`});
  const shown=V.show&&V.p.flatMap(x=>x.cards).find(c=>c.id===V.show);
  const now=shown?face({...shown,id:0}):d?face(d,{z:'n'}):'';
  const kk=V.kk?(V.more?'الأول:':'الثاني:'):'سحبت';
  let [ev,todo]=V.ev.includes('|')?V.ev.split('|'):['',V.ev];
  const flat=V.ev.replace('|',' ');
  if(ph==='peek'){ev='تشوف كل كرت 5 ثواني بس';todo=!a?'احفظهم زين!':V.peek.length?'باقي كرت واحد':'اضغط مطوّل على كرتين'}
  if(ph==='wait'){ev='';todo='ننتظر الباقين يحفظون كروتهم'}
  if(ph==='turn'){ev=flat;todo=can.pick?`اسحب كرت، أو خذ ${V.top.r}`:'اسحب كرت'}
  if(ph==='second'){ev=flat;todo='اسحب الكرت الثاني'}
  if(ph==='bot'||ph==='watch'){ev='';todo=flat}
  if(ph==='jr'){ev='طلع لك الجوكر الأحمر';todo='اضغط لاعب تزيده كرت'}
  if(ph==='jb'){ev='طلع لك الجوكر الأسود';todo=U.sel<0?'اضغط كرت من كروتك تعطيه غيرك':'اضغط اللاعب اللي بتعطيه'}
  if(ph==='burn'){ev='إذا غلطت ينزاد عليك كرت ويروح دورك';todo=`اضغط الكرت اللي تظن إنه ${can.burn}`}
  if(ph==='burn2'){ev=`انحرق! باقي عندك ${me.cards.length}`;todo=`تحرق ${can.burn} بعد؟`}
  if(ph==='take'){ev=`بتاخذ ${label(V.top)}`;todo='اضغط كرتك اللي بتبدّله فيه'}
  if(ph==='q'){ev='كرت واحد بس، حتى لو شفته من قبل';todo='اضغط مطوّل على كرت واحد'}
  if(ph==='jo'){ev='الخطوة 1 من 3';todo='اضغط الكرت اللي بتعطيه'}
  if(ph==='jt'){ev=`الخطوة ${pick?3:2} من 3`;todo=pick?`اضغط الكرت اللي بتاخذه من §${U.from}§`:'اضغط اللاعب اللي بتبدّل معه'}
  if(ph==='drawn'){
    const put=me.cards.length?'ارمه، أو بدّله بكرت من كروتك':'ارمه';
    if(d.r==='JK'){ev='جوكر أسود، بس ما عندك كروت';todo='ارمه'}
    else if(can.k){ev='طلع لك K';todo='تقدر تسحب كرتين، واحد بعد الثاني'}
    else if(can.look){ev='طلع لك Q';todo='تقدر تشوف كرت واحد من كروتك'}
    else if(can.jack){ev='طلع لك J';todo='تقدر تبدّل كرتك مع كرت أي لاعب'}
    else if(d.r==='J'){ev=V.kk?'J بعد K ما ينفعك':'طلع لك J، بس ما في كروت تبدّل معها';todo=put}
    else if(V.peek.length){const sh=!peekLeft(me.cards[V.peek[0]]?.id);ev=sh?'خلص الوقت':'تشوفه 5 ثواني بس';todo=sh?'ارمِ الـQ أو بدّله':'اضغط عليه مطوّل'}
    else{ev=`${kk} ${label(d)}، قيمته ${val(d)}`;todo=put}
  }
  const go=(x,t,c='')=>`<button class="${c}" data-a="${x}">${t}</button>`;
  const acts=ph==='turn'?go('draw','اسحب','go')+(can.pick?go('pickup','خذ '+V.top.r):'')+(can.burn?go('tryburn','احرق '+can.burn):'')
    :ph==='burn2'?go('enough','خلاص، بدون حرق'):ph==='second'?go('second','اسحب الثاني','go'):['burn','jo','jt','q','take'].includes(ph)?go('back','رجوع')
    :ph==='drawn'?(can.k?go('two','اسحب كرتين','go'):'')+(can.look?go('queen','شوف كرت','go'):'')+(can.jack?go('usej','بدّل مع لاعب','go'):'')+go('drop','ارمه'):'';
  return `<div class="ring big ${k>6?'crowd':''}" style="--hl:${seatW(k-1)};--n:${wide(k-1)}"><div class="felt"></div>${[[19.5,67,58],[80.5,67,-58]].map(([l,p,r])=>`<svg class="way" viewBox="0 0 24 24" style="left:${l}%;top:${p}%;rotate:${r}deg" aria-hidden="true"><path d="M8 5l8 7-8 7"/></svg>`).join('')}
  <div class="mid"><div class="now" style="--p:${mine?'var(--gold)':COL[V.turn]}">${now}</div>
  <div class="pile">${ph==='turn'||ph==='second'?`<button class="c back stack pick" id="deck" data-a="${ph==='turn'?'draw':'second'}" aria-label="اسحب كرت"></button>`:'<span class="c back stack" id="deck"></span>'}</div>
  <div class="pile heap">${(V.under||[]).map(c=>`<span style="rotate:${(c.id*37)%49-24}deg;translate:${(c.id*13)%17-8}px ${(c.id*7)%15-7}px">${face(c,{z:'d'})}</span>`).join('')}${V.top?face(V.top,{z:'d',a:ph==='turn'&&can.pick?'pickup':''}):'<span class="c slot"></span>'}</div></div><div class="seats">${ops}</div>
  <div class="say" aria-live="polite">${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div></div>
  <section class="me"><div class="mine">${ph==='turn'&&can.call?'<button class="fin" data-a="call">إنهاء الجولة</button>':''}<div data-s="${v}">${badge(v)}${pill(v)}</div>${micBtn()}</div><div class="hand" style="--k:${k2}">${hand}</div>
  <div class="acts">${acts}</div></section>`;
}
function board(){
  if(!V.hist.length)return '<p>ما خلصت ولا جولة لين الحين.</p>';
  const GOAL=KINDS[V.kind].goal,min=Math.min(...V.p.map(x=>x.tot)),top=HI(V.kind)?Math.max(...V.p.map(x=>x.tot)):min,won=V.over&&V.kind!=='s'?V.p[V.winner]:null,cls=x=>won?(x===won?'top':''):!HI(V.kind)&&x.tot>=GOAL?'out':x.tot===top?'top':'';
  if(V.p.length>6)return `<div class="wide"><table class="score long"><thead><tr><th>اللاعب</th><th>المجموع</th>${V.hist.map((h,k)=>`<th>ج${k+1}</th>`).join('')}</tr></thead><tbody>${V.p.map((x,i)=>`<tr><td>${pill(i)}</td><td class="sum ${cls(x)}">${x.tot}</td>${V.hist.map(h=>`<td>${h.s[i]??'–'}${h.d===i?'<small>×2</small>':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<table class="score"><thead><tr><th>الجولة</th>${V.p.map((x,i)=>`<th>${pill(i)}</th>`).join('')}</tr></thead>
  <tbody>${V.hist.map((h,k)=>`<tr><td>${k+1}</td>${h.s.map((x,i)=>`<td>${x??'–'}${h.d===i?'<small>×2</small>':''}</td>`).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><td>المجموع</td>${V.p.map(x=>`<td class="${cls(x)}">${x.tot}</td>`).join('')}</tr></tfoot></table>`;
}
function results(){
  if(V.kind==='t')return resultsT();
  const GOAL=KINDS[V.kind].goal,old=V.kind==='s',ix=x=>V.p.indexOf(x),o=[...V.p].sort((a,b)=>a.sum-b.sum),names=(l,w)=>l.length>1?'تعادل: '+l.map(x=>esc(x.n)).join(' و'):esc(l[0].n)+w;
  const w=o.filter(x=>x.sum===o[0].sum),mt=Math.min(...V.p.map(x=>x.tot)),out=V.p.filter(x=>x.tot>=GOAL),boss=G||R?.info?.host,T=V.kind==='j'?resultsJ():HI(V.kind)?resultsH():null;
  const lose=V.kind==='s',tie=!V.over&&V.tie?V.tie.map(i=>esc(V.p[i].n)).join(' و'):'',champ=V.over&&V.winner!=null?V.p[V.winner]:null;
  return `<h2 class="fin-t">${tie?'تعادل! جولة حاسمة':champ&&!lose&&V.kind!=='j'?esc(champ.n)+' فاز بالقيم!':champ&&lose&&V.tie?esc(champ.n)+' خسر القيم!':T?T[0]:old?esc(V.p.find(x=>x.sum).n)+(V.over?' خسر القيم!':' طلع عنده الشايب!'):V.over?names(V.p.filter(x=>x.tot===mt),' فاز بالقيم!'):w.length>1&&new Set(w.map(x=>x.raw)).size>1?w.map(x=>esc(x.n)).join(' و')+' انحسب لهم صفر':names(w,` فاز بالجولة ${V.round}`)}</h2>
  <p class="fin-s">${tie?`بين ${tie}. ${lose?'الأضعف فيها يخسر القيم':'الأحسن فيها يفوز بالقيم'}، وإذا تعادلوا تنعاد`:champ&&V.tie?'حسمتها الجولة الحاسمة':T?T[1]:old?(V.over?'طلع عنده الشايب 3 مرات':'أول واحد يطلع عنده الشايب 3 مرات يخسر القيم'):V.over?`انتهى القيم، لأن ${out.map(x=>pill(ix(x))).join(' و')} وصل ${GOAL}`:`القيم ينتهي إذا وصل أي لاعب ${GOAL}`}</p>
  ${R?.info?.wait?.length?`<p class="fin-s">يدخل معكم الجولة الجاية: ${R.info.wait.map(esc).join(' و')}</p>`:''}
  ${V.kind==='j'?'':`<div class="paper">${board()}</div>`}${micBtn('wide-b')}
  <div class="acts" style="margin:0 0 20px">${boss?`<button class="go" data-a="next">${V.over?'قيم جديد':tie?'الجولة الحاسمة':'الجولة التالية'}</button><button data-a="${G?'quit':'lobby'}">تغيير اللاعبين</button>`:`<p>ننتظر ${esc(R?.info?.hostName||'صاحب الغرفة')} يبدأ ${V.over?'قيم جديد':'الجولة التالية'}...</p>`}</div>
  ${T?T[2]:(old?o.filter(x=>x.sum):o).map(x=>`<div class="res ${old?'bad':w.includes(x)?'win':''}"><div><strong>${pill(ix(x))}${V.p[V.caller]===x?' (أنهى الجولة)':''}</strong><b class="n">${old?'':x.sum}</b></div><p>${x.cards.map(c=>face({...c,id:0})).join('')||'بدون كروت'}</p>${V.dbl&&V.p[V.caller]===x?`<span class="dbl">أنهى الجولة وفيه أقل منه، فتضاعف: ${x.raw} × 2 = ${x.sum}</span>`:''}</div>`).join('')}`;
}

/* ---------- الأحداث ---------- */
const saveSeats=()=>store.set('mst-seats',seats);
const quit=()=>{if(R)return R.leave();G?.stop();G=V=L=null;store.set(KEYS[kind],null);render()};
const hasName=()=>{const n=seats[0].n.trim();return !!n&&n!=='أنت'};
const named=()=>{if(hasName())return true;note='اكتب اسمك أول، عشان يعرفونك ربعك';render();$('n0').focus();$('n0').select();return false};
const ui=(m,x={})=>{U={m,sel:-1,from:-1,...x};render()};
/* ---------- الكروت السرية: ما تنكشف إلا والإصبع عليها، وتتغطى الشاشة إذا طلعت من اللعبة ---------- */
let H=null,heldAt=0,finger=null; // finger: الإصبع اللي بدأ الضغط، عشان رفعته ما تنحسب ضغطة على الكرت
const SEE=5000,seen5=new Map(); // كل كرت ينشاف 5 ثواني من أول ضغطة، وبعدها يتغطى خلاص
function peekLeft(id){
  if(!seen5.has(id)){seen5.set(id,Date.now()+SEE);setTimeout(peekEnd,SEE+30)}
  return Math.max(0,seen5.get(id)-Date.now());
}
function peekEnd(){
  if(!V?.peek?.length)return;
  const c=V.p[V.me].cards,done=V.peek.map(i=>!peekLeft(c[i].id));
  if(!done.some(Boolean))return;
  if(H&&done[V.peek.indexOf(H.i)])unhold();
  V.phase==='peek'&&V.peek.length===2&&done.every(Boolean)?act({a:'memo'}):render();
}
const unhold=()=>{if(!H)return;H=null;heldAt=Date.now();
  document.querySelectorAll('.held').forEach(e=>e.classList.remove('held'))};
const hold=(b,id)=>{const a=b.dataset.a,i=+b.dataset.i;H={i,id};
  if(a==='see')b.classList.add('held');else A[a](i)};
M.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-a=see],[data-a=peek],[data-a=look]');if(!b||H||e.button)return;
  try{M.setPointerCapture(e.pointerId)}catch{}
  ['touchend','touchcancel'].forEach(t=>b.addEventListener(t,()=>{heldAt=Date.now();unhold()}));finger=e.pointerId;hold(b,e.pointerId)});
['pointerup','pointercancel'].forEach(t=>addEventListener(t,e=>{if(finger===e.pointerId){finger=null;heldAt=Date.now()}if(H&&H.id===e.pointerId)unhold()}));
M.addEventListener('keydown',e=>{const b=e.target.closest('[data-a=see]');if(b&&!H&&(e.key==='Enter'||e.key===' ')){e.preventDefault();hold(b,-1)}});
addEventListener('keyup',()=>{if(H?.id===-1)unhold()});
M.addEventListener('contextmenu',e=>{if(V)e.preventDefault()});
const cover=on=>{if(on)unhold();$('veil').hidden=!(on&&V&&V.phase!=='end')};
addEventListener('blur',()=>cover(true));addEventListener('pagehide',()=>cover(true));addEventListener('focus',()=>cover(false));
document.addEventListener('visibilitychange',()=>cover(document.hidden));$('veil').addEventListener('click',()=>cover(false));
addEventListener('keyup',e=>{if(e.key==='PrintScreen')cover(true)});
const A={
  see(){},music(){$('bMus').onclick();render()},bk(i){lbKind=['',...LIST][i]||'';render()},
  count(n){while(seats.length>n+1)seats.pop();while(seats.length<n+1)seats.push({n:BOTS.find(b=>!seats.some(s=>s.n===b))||'بوت',b:true});saveSeats();render()},
  mjback(){if(R)R.leave();location.href='/'},
  start(){note='';local();V=null;G.deal(seats.map((s,i)=>({n:s.n.replace(/[§|]/g,'').trim()||(i?`بوت ${i}`:'أنت'),b:s.b})))},
  game(){},
  pull(i){act({a:'pull',i})},pickc(id){pickd.has(id)?pickd.delete(id):pickd.size<4?pickd.add(id):toast('أكثر شي 4 كروت');render()},ask(){ui('rank')},throwc(){act({a:'throw',ids:[...pickd]})},rank(){},skip(){act({a:'skip'})},play(id){act({a:'play',id})},open(i){act({a:'open',i})},tap(){act({a:'tap'})},mute(){$('bSnd').click();render()},inst(){install()},toss(id){act({a:'toss',id})},pass(){act({a:'pass'})},doubt(){act({a:'doubt'})},trust(){act({a:'trust'})},
  page(i){page=i===1?'on':'bots';if(seats.length<KINDS[kind].min||kind==='j')A.count(3);note='';render();M.scrollTop=0},
  video(){$('film').showModal();const v=$('vid');if(!v.src)v.src=v.dataset.src;v.currentTime=0;v.play().catch(()=>{})},
  create(){if(named())create()},
  join(){const c=$('code').value.replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g,'');wantCode=c;if(c.length!==5){note='رقم الغرفة 5 أرقام';return render()}document.activeElement?.blur();
    if(!hasName()){$('who').showModal();return $('whoN').focus()}room(c)},
  async share(){const url=`${location.origin}${SOLO?'/khayen':'/'}#${L.code}`,text=`تعال العب معي ${KINDS[kind].name}! رقم الغرفة ${L.code}`;
    try{if(navigator.share)return await navigator.share({text,url});await navigator.clipboard.writeText(`${text}\n${url}`);document.querySelector('[data-a=share]').textContent='انتسخت الدعوة'}catch{}},
  async copy(){
    const c=R?.code;if(!c)return;let ok=false;
    try{await navigator.clipboard.writeText(c);ok=true}catch{
      const t=document.createElement('textarea');t.value=c;t.readOnly=true;t.style.cssText='position:fixed;opacity:0;font-size:16px';document.body.append(t);t.select();t.setSelectionRange(0,9);try{ok=document.execCommand('copy')}catch{}t.remove()}
    toast(ok?"تم نسخ رقم الغرفة":'ما قدرنا ننسخه. اضغط مطوّل على الرقم وانسخه');
  },
  bots(n){R.send({a:'bots',n})},begin(){R.send({a:'start'})},lobby(){R.send({a:'lobby'})},
  mic(){micToggle()},hush,
  next(){G?G.next():R.send({a:'next'})},quit,
  peek(i){act({a:'peek',i})},draw(){act({a:'draw'})},second(){act({a:'second'})},drop(){act({a:'drop'})},call(){act({a:'call'})},two(){act({a:'two'})},
  swap(i){act({a:'swap',i})},burn(i){act({a:'burn',i})},takeit(i){act({a:'pickup',i})},look(i){act({a:'look',i})},
  tryburn(){ui('burn')},enough(){act({a:'enough'})},pickup(){ui('take')},queen(){ui('q')},usej(){ui('jo')},back(){ui('')},
  sel(i){U.m==='jo'?ui('jt',{sel:i}):ui('',{sel:i})},
  tgt(i){if(U.m==='jt')return ui('jt',{sel:U.sel,from:i});act(V.drawn.s==='R'?{a:'red',j:i}:{a:'black',i:U.sel,j:i})},
  grab(h){act({a:'jack',i:U.sel,j:U.from,h})}
};
Object.assign(A,jActs,tActs);
M.addEventListener('keydown',e=>{const g=e.target.closest('[data-a=jm]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
M.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled||(Date.now()-heldAt<350&&b.closest('.hand')))return;const k=b.dataset.k;
  if(b.dataset.a==='game'){setKind(k);page='home';note='';M.scrollTop=0;return render()}
  if(b.dataset.a==='rank')return act({a:'throw',ids:[...pickd],r:b.dataset.r});
  A[b.dataset.a](+b.dataset.i)});
M.addEventListener('input',e=>{if(/^n\d$/.test(e.target.id)){seats[+e.target.id[1]].n=e.target.value;saveSeats()}if(SOLO&&e.target.id==='n0'){const v=e.target.value.trim();try{if(v)localStorage.setItem('majlis-name',v)}catch{}}if(e.target.id==='code'){wantCode=e.target.value;if(!busy&&/^[\d٠-٩]{5}$/.test(wantCode))A.join()}});
M.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='code')A.join()});
$('bQuit').onclick=()=>{if(!V&&!L&&!W){if(SOLO&&page==='home')return location.href='/';page=page==='home'?'games':'home';note='';if(R)R.leave();return render()}if(R&&V&&V.phase!=='end')$('sure').showModal();else quit()};
$('whoF').onsubmit=e=>{e.preventDefault();const v=$('whoN').value.trim();if(!v)return $('whoN').focus();seats[0].n=v;saveSeats();$('who').close();room(wantCode)};$('whoX').onclick=()=>$('who').close();
$('bYes').onclick=()=>{$('sure').close();quit()};$('bNo').onclick=()=>$('sure').close();
const icon=()=>{$('bSnd').setAttribute('aria-pressed',!mute);$('bSnd').setAttribute('aria-label',mute?'شغّل الصوت':'اقفل الصوت');$('waves').setAttribute('d',mute?'M16 9l6 6M22 9l-6 6':'M16 8.5a5 5 0 010 7M19 5.5a9 9 0 010 13')};
document.querySelectorAll('#tabs button').forEach(b=>{b.querySelector('svg').innerHTML=TB[b.dataset.t];b.onclick=()=>{page=b.dataset.t;note='';if(page==='log')loadLb();render()}});
$('bSnd').onclick=()=>{mute=!mute;store.set('mst-mute',mute);icon();snd('mine')};icon();
addEventListener('pointerdown',wake);addEventListener('click',wake);
const tabbed=()=>document.body.classList.contains('tabs');
const note_=()=>{$('bMus').setAttribute('aria-pressed',music);$('bMus').setAttribute('aria-label',music?'اقفل الموسيقى':'شغّل الموسيقى')};
$('bMus').onclick=()=>{if(mute){mute=false;music=true;store.set('mst-mute',false);icon()}else music=!music;store.set('mst-music',music);note_();wake();if(tabbed())render()};note_();
$('bRules').onclick=()=>{$('rm').hidden=kind!=='m';$('rx').innerHTML=RULES[kind]||'';$('rules').showModal();$('rules').scrollTop=0};
$('bBoard').onclick=()=>{$('bt').innerHTML=board();$('board').showModal()};
$('bC2').onclick=()=>$('board').close();$('bClose').onclick=()=>$('rules').close();$('bVid').onclick=()=>{$('rules').close();A.video()};$('film').addEventListener('close',()=>$('vid').pause());$('bV2').onclick=()=>$('film').close();$('bInst').onclick=install;$('bI2').onclick=()=>$('inst').close();
$('sp').innerHTML=[[{r:'K',s:'s'},'ترميه وتسحب كرتين: تشوف الأول وتبدّله أو ترميه، وبعدها تسحب الثاني. إذا طلع واحد منهم J ما تقدر تستخدمه'],[{r:'Q',s:'h'},'تشوف كرت واحد من كروتك، أي كرت تختاره، حتى لو شفته من قبل'],[{r:'J',s:'s'},'تبدّل كرت من كروتك مع أي كرت عند أي لاعب، بدون ما تشوفه'],[{r:'JK',s:'R'},'تزيد أي لاعب كرت من التوزيعة'],[{r:'JK',s:'B'},'تعطي أي لاعب كرت من كروتك']].map(([c,x])=>`<div class="sp">${face(c)}<div>${x}</div></div>`).join('');
$('vals').innerHTML=[[{r:'10',s:'h'},0],[{r:'10',s:'s'},10],[{r:'A',s:'s'},1],[{r:'J',s:'c'},10],[{r:'Q',s:'d'},10],[{r:'K',s:'s'},10]].map(([c,n])=>`<div>${face(c)}= ${n}</div>`).join('')+'<div>2 إلى 9 = رقمها</div>';

/* يكمل من مكانه إذا انقفلت الصفحة */
const lastRoom=store.get('mst-room'),saved=store.get(KEYS[kind]);
addEventListener('hashchange',()=>{wantCode=(location.hash.match(/^#(\d{5})$/)||[])[1]||wantCode;if(!V&&!L&&!W){if(wantCode)page=SOLO?'on':'join';render()}});
/* ثابتة مثل التطبيق: بدون تكبير ولا سحب */
for(const g of['gesturestart','gesturechange'])document.addEventListener(g,e=>e.preventDefault());
document.addEventListener('dblclick',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
if(wantCode)page=SOLO?'on':'join';
if(ONLINE&&lastRoom&&(!wantCode||wantCode===lastRoom))room(lastRoom,false,true);
else if(!wantCode&&saved&&saved.phase!=='end'){local();G.S=saved;update({...G.view(0),kind});G.resume()}
else render();
