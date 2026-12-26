const $=i=>document.getElementById(i), M=$('m');
const esc=t=>String(t).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const SU={h:'♥\uFE0E',d:'♦\uFE0E',s:'♠\uFE0E',c:'♣\uFE0E'};
const HAT='<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M10 44C2 30 2 14 12 9c8 2 11 11 12 18C24 16 26 8 30 3c4 5 6 13 6 24 1-7 4-16 12-18 10 5 10 21 2 35z" fill="currentColor"/><path d="M10 44h40v7H10z" fill="#ffc02e"/><circle cx="12" cy="9" r="4.5" fill="#ffc02e"/><circle cx="30" cy="4" r="4" fill="#ffc02e"/><circle cx="48" cy="9" r="4.5" fill="#ffc02e"/><path d="M15 53h30c0 10-6 16-15 16s-15-6-15-16z" fill="#f2d3b8"/><path d="M23 61q7 5 14 0" stroke="#17131a" stroke-width="2" fill="none"/></svg>';
const COL=['#ffd75e','#4fd8d0','#ff9a4d','#8fc1ff','#b9e34f','#ff9ad5'];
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

function local(){G=new Game({sync(){store.set('mst-g6',G.S);update(G.view(0))}})}
const act=m=>{U={m:'',sel:-1,from:-1};if(G)G.act(0,m);else R?.send(m);if(V)render()};

/* ---------- الغرف ---------- */
const WHY={none:'ما في غرفة بهالرقم. تأكد من الرقم',started:'اللعبة بدأت في هالغرفة. انتظرهم يخلصون',full:'الغرفة مليانة، أقصى شي 6 لاعبين',bad:'صار خطأ، جرّب مرة ثانية'};
function room(code,mk){
  let key=store.get('mst-key');if(!key){key=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');store.set('mst-key',key)}
  let ws,off=false,tries=0,ok=false,ping=0;
  const quit=e=>{off=true;clearInterval(ping);try{ws.close()}catch{}if(R===api){R=null;L=V=null;store.set('mst-room',null);note=e||'';busy=false;render()}};
  const open=()=>{
    if(off)return;
    const w=ws=new WebSocket(`${SERVERS[srv%SERVERS.length]}/ws/${code}`);
    const slow=setTimeout(()=>{if(w.readyState!==1)w.close()},9000);
    w.onopen=()=>{clearTimeout(slow);w.send(JSON.stringify({a:'join',k:key,n:seats[0].n,code,mk:mk&&!ok}))};
    w.onmessage=e=>{
      let m;try{m=JSON.parse(e.data)}catch{return}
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
  let drew=false;const had=new Set([...o.p.flatMap(x=>x.cards),o.top||{},o.drawn||{}].map(c=>c.id));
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
  const live=live_(),pause=G&&(document.hidden||document.querySelector('dialog[open]'));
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
function render(){
  const s=V?(V.phase==='end'?'end':'game'):L?'lobby':'home';
  $('bQuit').hidden=s==='home';$('ttl').hidden=s==='home';$('bBoard').hidden=s!=='game';
  if(!R)$('net').hidden=true;
  const f=document.activeElement?.id;
  M.innerHTML=s==='home'?home():s==='lobby'?lobby():s==='end'?results():table();
  if(f&&s==='home')$(f)?.focus();
}
function home(){
  const n=seats.length-1;
  return `<div class="home"><div class="hero"><div class="disc"></div><div class="fan" aria-hidden="true">${[{r:'10',s:'h'},{r:'K',s:'s'},{r:'JK',s:'R'},{}].map(c=>face(c)).join('')}</div></div>
  <h2>المستور</h2>
  <div class="set"><label for="n0">اسمك</label><input id="n0" maxlength="14" value="${esc(seats[0].n)}" autocomplete="off">
  ${note?`<p class="note" role="alert">${esc(note)}</p>`:''}
  ${ONLINE?`<section><h3>مع ربعك أونلاين</h3>
    <button class="go" data-a="create" ${busy?'disabled':''}>${busy?'لحظة...':'أنشئ غرفة'}</button>
    <div class="join"><input id="code" inputmode="numeric" maxlength="5" placeholder="رقم الغرفة" aria-label="رقم الغرفة" autocomplete="off" value="${esc(wantCode)}"><button data-a="join" ${busy?'disabled':''}>ادخل</button></div></section>`:''}
  <section><h3 id="lb">ضد البوتات</h3><div class="cnt" role="group" aria-labelledby="lb">${[1,2,3,4,5].map(i=>`<button data-a="count" data-i="${i}" aria-pressed="${i===n}" aria-label="${i} بوت">${i}</button>`).join('')}</div>
  <button class="${ONLINE?'alt':'go'}" data-a="start">العب ضد ${n===1?'بوت واحد':n===2?'بوتين':n+' بوتات'}</button>
  <details><summary>غيّر أسماء البوتات</summary>${seats.slice(1).map((s,i)=>`<input id="n${i+1}" maxlength="14" value="${esc(s.n)}" aria-label="اسم البوت ${i+1}" style="border-inline-start:10px solid ${COL[i+1]}">`).join('')}</details></section></div></div>`;
}
let wantCode=(location.hash.match(/^#(\d{5})$/)||[])[1]||'';
function lobby(){
  const l=L,tot=l.ps.length+l.bots;
  return `<div class="lob"><p>رقم الغرفة</p><div class="code">${esc(l.code)}</div>
  <button class="go" data-a="share">أرسل الدعوة</button>
  <h3>اللاعبين (${tot} من 6)</h3><ul>${l.ps.map((p,i)=>`<li><span class="pl" style="--p:${COL[i]}">${esc(p.n)}</span><small>${p.host?'صاحب الغرفة':''}${p.on?'':' غايب'}${i===l.me?' (أنت)':''}</small></li>`).join('')}${Array.from({length:l.bots},(_,i)=>`<li><span class="pl" style="--p:${COL[l.ps.length+i]}">بوت</span></li>`).join('')}</ul>
  ${l.host?`<div class="step"><span>عدد البوتات</span><button data-a="bots" data-i="${l.bots-1}" ${l.bots<1?'disabled':''} aria-label="انقص بوت">−</button><b>${l.bots}</b><button data-a="bots" data-i="${l.bots+1}" ${tot>5?'disabled':''} aria-label="زيد بوت">+</button></div>
  <button class="go" data-a="begin" ${tot<2?'disabled':''}>${tot<2?'ننتظر لاعب ثاني':'ابدأ اللعب'}</button>`:`<p>ننتظر ${esc(l.hostName||'صاحب الغرفة')} يبدأ اللعب...</p>`}</div>`;
}
/* أماكن اللاعبين: أنت تحت، بعدك اللي على يمينك ثم فوق ثم اليسار */
const POS=[,[[50,9]],[[18,20],[82,20]],[[13.5,28],[50,9],[86.5,28]],[[13.5,33],[29,9],[71,9],[86.5,33]],[[13.5,33],[18,10],[50,8],[82,10],[86.5,33]]];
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
    ops+=`<${t} class="op ${V.turn===i&&V.phase!=='peek'?'on':''} ${hit||(ph==='jt'&&U.from===i)?'tgt':''} ${x.away?'gone':''}" style="--p:${COL[i]};left:${l}%;top:${p}%" ${hit?`data-a="tgt" data-i="${i}"`:''}>${badge(i)}<strong>${pill(i)}</strong><span class="cs">${x.cards.map(c=>face(c,{z:'h'+i,cls:c.pub?'pub':''})).join('')}</span></${t}>`}
  const pick=ph==='jt'&&U.from>=0,a={peek:me.cards.filter(c=>c.r).length<2?'peek':'',drawn:'swap',jb:'sel',jo:'sel',burn:'burn',q:'look',take:'takeit'}[ph],list=pick?V.p[U.from].cards:me.cards,many=list.length>4,mid=(list.length-1)/2;
  const hand=list.map((c,i)=>`<span${many||pick?'':` style="rotate:${(mid-i)*4}deg;translate:0 ${(mid-i)**2*3}px"`}>${face(pick?{...c,id:0}:c,{z:'h'+v,i,a:pick?'grab':a&&!(ph==='peek'&&c.r)?a:'',cls:(c.r?'':c.pub?'pub ':c.seen?'seen ':'')+(!pick&&U.sel===i?'sel':''),al:pick?`كرت ${i+1} عند ${esc(V.p[U.from].n)}`:`كرتك رقم ${i+1}`})}</span>`).join('');
  const shown=V.show&&V.p.flatMap(x=>x.cards).find(c=>c.id===V.show);
  const now=shown?face({...shown,id:0}):d?face(d,{z:'n'}):'';
  const kk=V.kk?(V.more?'الأول:':'الثاني:'):'سحبت';
  let [ev,todo]=V.ev.includes('|')?V.ev.split('|'):['',V.ev];
  const flat=V.ev.replace('|',' ');
  if(ph==='peek'){ev=R?'معك 30 ثانية':'';todo=a?'اضغط كرتين عشان تشوفهم':'احفظهم زين!'}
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
  const acts=ph==='peek'&&!a?go('memo','حفظتهم','go'):ph==='turn'?go('draw','اسحب','go')+(can.pick?go('pickup','خذ '+V.top.r):'')+(can.burn?go('tryburn','احرق '+can.burn):'')+(can.call?go('call','إنهاء الجولة','fin'):'')
    :ph==='second'?go('second','اسحب الثاني','go'):['burn','jo','jt','q','take'].includes(ph)?go('back','رجوع')
    :ph==='drawn'?(can.k?go('two','اسحب كرتين','go'):'')+(can.look?go('queen','شوف كرت','go'):'')+(can.jack?go('usej','بدّل مع لاعب','go'):'')+go('drop','ارمه'):'';
  return `<div class="ring"><div class="felt"></div>${[[19.5,67,58],[80.5,67,-58]].map(([l,p,r])=>`<svg class="way" viewBox="0 0 24 24" style="left:${l}%;top:${p}%;rotate:${r}deg" aria-hidden="true"><path d="M8 5l8 7-8 7"/></svg>`).join('')}
  <div class="mid"><div class="now" style="--p:${mine?'var(--gold)':COL[V.turn]}">${now}</div>
  <div class="pile">${ph==='turn'||ph==='second'?`<button class="c back stack pick" id="deck" data-a="${ph==='turn'?'draw':'second'}" aria-label="اسحب كرت"></button>`:'<span class="c back stack" id="deck"></span>'}</div>
  <div class="pile">${V.top?face(V.top,{z:'d',a:ph==='turn'&&can.pick?'pickup':''}):'<span class="c slot"></span>'}</div></div>${ops}
  <div class="say" aria-live="polite">${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div></div>
  <section class="me"><div class="mine">${badge(v)}${pill(v)}</div><div class="hand ${many?'many':''}">${hand||'ما عندك كروت، مجموعك 0'}</div>
  <div class="acts">${acts}</div></section>`;
}
function board(){
  if(!V.hist.length)return '<p>ما خلصت ولا جولة لين الحين.</p>';
  const min=Math.min(...V.p.map(x=>x.tot));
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
  create(){if(named())create()},
  join(){const c=$('code').value.replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g,'');wantCode=c;if(!named())return;if(c.length!==5){note='رقم الغرفة 5 أرقام';return render()}room(c)},
  async share(){const url=`${location.origin}/#${L.code}`,text=`تعال العب معي المستور! رقم الغرفة ${L.code}`;
    try{if(navigator.share)return await navigator.share({text,url});await navigator.clipboard.writeText(`${text}\n${url}`);document.querySelector('[data-a=share]').textContent='انتسخت الدعوة'}catch{}},
  bots(n){R.send({a:'bots',n})},begin(){R.send({a:'start'})},lobby(){R.send({a:'lobby'})},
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
$('bQuit').onclick=()=>{if(R&&V&&V.phase!=='end')$('sure').showModal();else quit()};
$('bYes').onclick=()=>{$('sure').close();quit()};$('bNo').onclick=()=>$('sure').close();
const icon=()=>{$('bSnd').setAttribute('aria-pressed',!mute);$('bSnd').setAttribute('aria-label',mute?'شغّل الصوت':'اقفل الصوت');$('waves').setAttribute('d',mute?'M16 9l6 6M22 9l-6 6':'M16 8.5a5 5 0 010 7M19 5.5a9 9 0 010 13')};
$('bSnd').onclick=()=>{mute=!mute;store.set('mst-mute',mute);icon();snd('mine')};icon();
addEventListener('pointerdown',()=>{if(AC&&AC.state!=='running')AC.resume()});
$('bRules').onclick=()=>{$('rules').showModal();$('rules').scrollTop=0};
$('bBoard').onclick=()=>{$('bt').innerHTML=board();$('board').showModal()};
$('bC2').onclick=()=>$('board').close();$('bClose').onclick=()=>$('rules').close();
$('sp').innerHTML=[[{r:'K',s:'s'},'ترميه وتسحب كرتين: تشوف الأول وتبدّله أو ترميه، وبعدها تسحب الثاني. إذا طلع واحد منهم J ما تقدر تستخدمه'],[{r:'Q',s:'h'},'تشوف كرت واحد من كروتك، أي كرت تختاره، حتى لو شفته من قبل'],[{r:'J',s:'s'},'تبدّل كرت من كروتك مع أي كرت عند أي لاعب، بدون ما تشوفه'],[{r:'JK',s:'R'},'تزيد أي لاعب كرت من التوزيعة'],[{r:'JK',s:'B'},'تعطي أي لاعب كرت من كروتك']].map(([c,x])=>`<div class="sp">${face(c)}<div>${x}</div></div>`).join('');
$('vals').innerHTML=[[{r:'10',s:'h'},0],[{r:'10',s:'s'},10],[{r:'A',s:'s'},1],[{r:'J',s:'c'},10],[{r:'Q',s:'d'},10],[{r:'K',s:'s'},10]].map(([c,n])=>`<div>${face(c)}= ${n}</div>`).join('')+'<div>2 إلى 9 = رقمها</div>';

/* يكمل من مكانه إذا انقفلت الصفحة */
const lastRoom=store.get('mst-room'),saved=store.get('mst-g6');
addEventListener('hashchange',()=>{wantCode=(location.hash.match(/^#(\d{5})$/)||[])[1]||wantCode;if(!V&&!L)render()});
if(ONLINE&&lastRoom&&(!wantCode||wantCode===lastRoom))room(lastRoom);
else if(!wantCode&&saved&&saved.phase!=='end'){local();G.S=saved;update(G.view(0));G.resume()}
else render();
