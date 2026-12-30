/* ---------- لعبة الخاين: المهام والاجتماع والتصويت ---------- */
const kIcon=(r,c)=>`<svg viewBox="-36 -40 72 80" aria-hidden="true">${r==='x'?`<path d="M-6-34Q14-8 8 14H-4Q4-8-6-34Z" fill="${c}"/><rect x="-14" y="14" width="30" height="7" rx="3" fill="${c}"/><rect x="-3" y="21" width="9" height="16" rx="3" fill="${c}"/>`:r==='d'?`<circle cx="-6" cy="-8" r="23" fill="none" stroke="${c}" stroke-width="7"/><path d="M11 9L29 30" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cx="-6" cy="-8" r="6" fill="${c}"/>`:r==='g'?`<path d="M0-34L28-23Q28 20 0 36Q-28 20-28-23Z" fill="${c}"/>`:r==='0'?`<path d="M-24-24L24 24M24-24L-24 24" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`:`<path d="M0-34L28-23Q28 20 0 36Q-28 20-28-23Z" fill="none" stroke="${c}" stroke-width="6"/><path d="M-12 0L-3 10L14-10" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`}</svg>`;
const kCard=(r,name,cls='')=>`<span class="kc ${r==='x'||r==='0'?'bad':''} ${cls}">${kIcon(r,r==='x'||r==='0'?'#e8364f':'#f3d072')}<b>${name}</b></span>`;
let kSel=-9,kHide=false,kt=null,kStage='';
/* المهام: لكل لاعب مهمة، وتتغير كل جولة */
const KTASK=['صيد اللولو','رتّب الأرقام','احفظ الترتيب','صب القهوة','شب الضو','طلّع المختلف','دوّر الأزواج','تركيب الأسلاك'],KWIRE=['#e8364f','#ffc02e','#4fd8d0','#b9e34f'],KODD=[['🌴','🌵'],['🐪','🐫'],['☕','🍵'],['🌙','⭐'],['⛵','🚤']],KSYM=['🌴','🐪','☕','⛵'];
const kShuf=n=>shuf([...Array(n).keys()]);
function kNew(k){
  const t=V.tasks[k]?V.tasks[k].k:k;kt={k,t,n:0,msg:'',done:false};
  if(t===0)kt.at=rnd(9);
  if(t===1)kt.order=kShuf(8);
  if(t===2){kt.seq=Array.from({length:4},()=>rnd(4));kt.at=Date.now()}
  if(t===3){kt.lo=55+rnd(20);kt.at=Date.now()}
  if(t===5)kOdd();
  if(t===6){kt.cards=shuf([0,0,1,1,2,2,3,3]);kt.open=[];kt.got=[]}
  if(t===7){kt.left=shuf([0,1,2,3]);kt.right=shuf([0,1,2,3]);kt.sel=-1;kt.got=[]}
}
const kOdd=()=>{kt.pair=KODD[rnd(KODD.length)];kt.odd=rnd(16)};
const KPER=1800,kLevel=()=>{const p=(Date.now()-kt.at)%KPER/KPER;return 100*(p<.5?p*2:2-p*2)};
function kTaskHtml(){
  let h='';
  if(kt.t===0)h=`<p>صيد 6 لولوات (${kt.n} من 6)</p><div class="kg c3">${Array.from({length:9},(_,i)=>`<button data-a="ktap" data-i="${i}" aria-label="خانة ${i+1}">${i===kt.at?'<span class="pearl"></span>':''}</button>`).join('')}</div>`;
  if(kt.t===1)h=`<p>اضغط الأرقام بالترتيب من 1 إلى 8</p><div class="kg c4">${kt.order.map(i=>`<button data-a="ktap" data-i="${i}" ${i<kt.n?'class="ok"':''}>${i+1}</button>`).join('')}</div>`;
  if(kt.t===2){const ms=Date.now()-kt.at;h=`<p>${kt.msg||'احفظ الترتيب، وبعدين اضغطه'} (${kt.n} من 4)</p><div class="kseq">${kt.seq.map((s,i)=>`<i>${i<kt.n?KSYM[s]:`<em style="animation-delay:${3000-ms}ms">${KSYM[s]}</em>`}</i>`).join('')}</div><div class="kg c4">${KSYM.map((s,i)=>`<button data-a="ktap" data-i="${i}">${s}</button>`).join('')}</div>`}
  if(kt.t===3)h=`<p>${kt.msg||'وقّف الصب والقهوة عند الخط'}</p><div class="kcup"><u style="bottom:${kt.lo}%;height:16%"></u><s style="animation-delay:-${(Date.now()-kt.at)%KPER}ms"></s></div><button class="go" data-a="ktap" data-i="0">وقّف</button>`;
  if(kt.t===4)h=`<p>اضغط بسرعة لين تشب الضو (${kt.n} من 20)</p><div class="kbar"><s style="width:${kt.n*5}%"></s></div><button class="kfire" data-a="ktap" data-i="0" style="font-size:${34+kt.n*2}px" aria-label="انفخ">🔥</button>`;
  if(kt.t===5)h=`<p>${kt.msg||'اضغط اللي مب مثل الباقي'} (${kt.n} من 3)</p><div class="kg c4 small">${Array.from({length:16},(_,i)=>`<button data-a="ktap" data-i="${i}">${kt.pair[i===kt.odd?1:0]}</button>`).join('')}</div>`;
  if(kt.t===6)h=`<p>افتح كرتين متشابهين (${kt.got.length/2} من 4)</p><div class="kg c4">${kt.cards.map((c,i)=>{const up=kt.got.includes(i)||kt.open.includes(i);return `<button data-a="ktap" data-i="${i}" class="${kt.got.includes(i)?'ok':''}">${up?KSYM[c]:'؟'}</button>`}).join('')}</div>`;
  if(kt.t===7){const y=i=>28+i*56;h=`<p>${kt.msg||'وصّل كل سلك بنفس لونه'} (${kt.got.length} من 4)</p><svg class="kwires" viewBox="0 0 260 224">${kt.got.map(c=>`<path d="M40 ${y(kt.left.indexOf(c))}C130 ${y(kt.left.indexOf(c))} 130 ${y(kt.right.indexOf(c))} 220 ${y(kt.right.indexOf(c))}" stroke="${KWIRE[c]}" stroke-width="10" fill="none"/>`).join('')}${[0,1].map(side=>(side?kt.right:kt.left).map((c,i)=>`<g data-a="ktap" data-i="${side*4+i}" role="button" tabindex="0" aria-label="سلك ${i+1}"><rect x="${side?186:0}" y="${y(i)-27}" width="74" height="54" fill="transparent"/><rect x="${side?220:0}" y="${y(i)-12}" width="40" height="24" rx="5" fill="${KWIRE[c]}"/><circle cx="${side?220:40}" cy="${y(i)}" r="${!side&&kt.sel===i?15:9}" fill="${KWIRE[c]}" stroke="#fff" stroke-width="${!side&&kt.sel===i?4:2}"/></g>`).join('')).join('')}</svg>`}
  return `<div class="ktask"><h3>مهمتك: ${KTASK[kt.t]}</h3>${h}</div>`;
}
function kFinish(){
  kt.done=true;snd('mine');
  if(kt.fix){kSend({a:'fix'})}else{kSend({a:'mv',x:kMe.x,y:kMe.y});kSend({a:'done',k:kt.k})}
  kClosePanel();
}
const kSend=m=>{if(G)G.act(0,m);else R?.send(m)};
/* ---------- الأصوات: كلها مصنوعة هني، بدون ملفات ---------- */
function kTone(f,at,dur,type='sine',vol=.25,to){const t=AC.currentTime+.02+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+.05)}
function kNoise(at,dur,vol,from,to){const t=AC.currentTime+.02+at,b=AC.createBuffer(1,Math.ceil(AC.sampleRate*dur),AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.value=vol;s.connect(f).connect(g).connect(AC.destination);s.start(t)}
function kSnd(k){
  if(mute)return;
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();
    if(k==='report'){kNoise(0,.35,.8,3000,200);for(let i=0;i<8;i++)kTone(i%2?620:930,.1+i*.17,.17,'sawtooth',.22)}
    else if(k==='meet'){for(const a of[0,.45]){kTone(392,a,.38,'sawtooth',.2);kTone(523,a,.38,'square',.12)}}
    else if(k==='kill'){kNoise(0,.18,.9,6000,800);kTone(700,.02,.4,'sawtooth',.25,60)}
    else if(k==='die'){kNoise(0,.3,.9,5000,100);kTone(300,0,1.1,'sawtooth',.3,40);kTone(312,.05,1.1,'square',.15,42)}
    else if(k==='task'){[660,880,1320].forEach((f,i)=>kTone(f,i*.09,.22,'triangle',.25))}
    else if(k==='start'){kTone(55,0,2.2,'sawtooth',.22,110);kTone(82,.2,2,'triangle',.25,165);kNoise(1.7,.5,.3,200,3000);kTone(220,1.9,.8,'square',.1)}
    else if(k==='eject'){kNoise(0,1.1,.6,200,4000);kTone(500,.1,1,'sine',.18,70)}
    else if(k==='dark'){kTone(420,0,.9,'square',.22,45);kNoise(0,.5,.3,1500,80)}
    else if(k==='fix'){kTone(90,0,.7,'sawtooth',.18,700);kTone(880,.65,.25,'triangle',.25)}
    else if(k==='block'){kTone(1200,0,.5,'square',.15);kTone(1807,0,.4,'triangle',.2)}
    else if(k==='alarm'){kTone(520,0,.16,'square',.09);kTone(390,.2,.16,'square',.09)}
    else if(k==='step'){kNoise(0,.07,.22,500,120)}
    else if(k==='win'){[523,659,784,1047,784,1047].forEach((f,i)=>kTone(f,i*.14,.3,'triangle',.25))}
    else if(k==='lose'){[392,370,330,247].forEach((f,i)=>kTone(f,i*.28,.45,'sawtooth',.18))}
  }catch{}
}
let kGame='',kSeen=0,kMine=0;
function kFx(){
  const key=`${R?.code||'bots'}-${V.round}`,fresh=key!==kGame||(V.fxAll?.n||0)<kSeen;if(fresh){kGame=key;kSeen=kMine=0;kMe=null;kOthers={};if(V.phase!=='intro'){kSeen=V.fxAll?.n||0;kMine=V.fxMe?.n||0}}
  const a=V.fxAll,b=V.fxMe;
  if(a&&a.n>kSeen){kSeen=a.n;if(a.k==='end')kSnd((V.p[V.me].role==='x')===(V.winner===1)?'win':'lose');else kSnd(a.k);if(a.k==='report')navigator.vibrate?.([200,80,200]);if(a.k==='dark'&&V.p[V.me].role!=='x')toast('انطفت الأنوار! صلّحها في غرفة الكهرباء')}
  if(b&&b.n>kMine){kMine=b.n;kSnd(b.k);if(b.msg)toast(b.msg);if(b.k==='die')navigator.vibrate?.(500)}
}
/* ---------- الفرسان ---------- */
const kColor=i=>['#d12f49','#2f7fe0','#22a874','#e08a1e','#7c4fc4','#e86fb0','#e7c531','#34c3d0','#6b7a35','#3a3f4c'][i%10];
function kKnight(c){
  const K='#14100e',O=`stroke="${K}" stroke-width="2.5" stroke-linejoin="round"`,st='stroke="#b9c2cc" stroke-width="6" stroke-linecap="round"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -48 64 80" width="128" height="160"><path d="M-10-4Q-30 6-24 24L-6 18Z" fill="#8a1620" ${O}/><path d="M-6 15l-5 10M6 15l4 8" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M-13 18Q-14-4 0-4Q14-4 13 18Z" fill="#b9c2cc" ${O}/><path d="M-9 2h18v9q-9 10-18 0Z" fill="${c}" ${O}/><path d="M-10 4l-9 9M10 4l9 8" ${st}/><path d="M0-33Q4-46 17-43Q10-38 8-31Z" fill="${c}" ${O}/><path d="M-14-7V-20Q-14-34 0-34Q14-34 14-20V-7Z" fill="#b9c2cc" ${O}/><rect x="-10" y="-22" width="21" height="6" rx="3" fill="${K}"/><circle cx="-3" cy="-19" r="1.8" fill="#ffd23f"/><circle cx="5" cy="-19" r="1.8" fill="#ffd23f"/><path d="M0-15v8" stroke="${K}" stroke-width="2"/></svg>`;
}
const kImgs={},kImg=i=>{if(!kImgs[i]){kImgs[i]=new Image();kImgs[i].src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(kKnight(kColor(i)))}return kImgs[i]};
const kAv=i=>`<span class="kav">${kKnight(kColor(i))}</span>`;
/* ---------- الخريطة والحركة ---------- */
let kMe=null,kOthers={},kEl=null,kRaf=0,kLast=0,kSent=0,kStepAt=0,kAlarm=0,kUiAt=0,kUi='',kVec=[0,0],kPtr=null,kKeys=new Set(),kAt=0,kView=null,kPhase='';
function kPos(l,snap){
  if(!V||V.kind!=='t')return;const now=new Set();
  for(const [i,x,y,d] of l){
    now.add(i);
    if(i===V.me){if(!kMe||snap||kDist(kMe.x,kMe.y,x,y)>45)kMe={x,y,dir:kMe?.dir||1,d};else kMe.d=d;continue}
    const o=kOthers[i];if(!o||kDist(o.x,o.y,x,y)>60)kOthers[i]={x,y,tx:x,ty:y,dir:1,d,moving:0};else Object.assign(o,{tx:x,ty:y,d});
  }
  for(const i in kOthers)if(!now.has(+i))delete kOthers[i];
}
const kNearSpot=s=>kDist(kMe.x,kMe.y,...KSPOTS[s])<=KREACH;
const kNearP=()=>Object.entries(kOthers).filter(([,o])=>!o.d&&kDist(kMe.x,kMe.y,o.x,o.y)<=KNEAR-2).map(([i,o])=>[+i,kDist(kMe.x,kMe.y,o.x,o.y)]).filter(([i])=>!(V.p[V.me].role==='x'&&V.p[i].role==='x')).sort((a,b)=>a[1]-b[1])[0]?.[0];
function kButtons(){
  const me=V.p[V.me],r=me.role,dead=me.dead||kMe.d,el=Math.max(0,(Date.now()-kAt)/1000),cool=Math.max(0,Math.ceil(V.cool-el)),sab=Math.max(0,Math.ceil(V.sab-el)),j=kNearP();
  const b=(k,t,on,cls='',sub='')=>`<button class="${cls}" data-k="${k}" ${on?'':'disabled'}>${t}${sub?`<small>${sub}</small>`:''}</button>`;
  let h='';
  if(!dead&&r==='x')h+=b('kill','طلّعه',j!=null&&!cool,'red',cool?cool:'')+b('sab','طفّي',!V.dark&&!sab,'dk',V.dark?'':sab||'');
  if(!dead&&r==='d')h+=b('check','فتّش',j!=null&&!V.used,'dk',V.used?'خلص':'');
  if(!dead&&r==='g')h+=b('guard','احمِ',j!=null&&!V.used,'dk',V.used?'خلص':'');
  const body=!dead&&V.bodies.some(x=>kDist(kMe.x,kMe.y,x.x,x.y)<=KNEAR+6);
  if(!dead)h+=b('report','بلّغ',body,'red big'+(body?' pulse':''));
  if(!dead&&!V.rang&&kDist(kMe.x,kMe.y,...KBELL)<=40)h+=b('bell','اجتماع',true,'gold');
  const t=V.tasks.findIndex(t=>!t.ok&&kNearSpot(t.s));
  if(V.dark&&!dead&&kNearSpot(KELEC))h+=b('fix','صلّح',true,'green big pulse');else h+=b('task',r==='x'?'تمويه':'المهمة',t>=0,'green big');
  return h;
}
function kClosePanel(){const p=kEl?.querySelector('#kpanel');if(p){p.hidden=true;p.innerHTML=''}if(kt)kt.done=true}
const kPanelOpen=()=>kEl&&!kEl.querySelector('#kpanel').hidden;
function kDraw(){
  if(!kt||kt.done||!kEl)return;
  const p=kEl.querySelector('#kpanel');p.hidden=false;p.innerHTML=`<div class="kbox"><button class="kx" data-k="x" aria-label="سكّر">✕</button>${kTaskHtml()}</div>`;
}
function kPress(k){
  if(!V||V.phase!=='roam')return;
  if(k==='x')return kClosePanel();
  if(k==='task'){const i=V.tasks.findIndex(t=>!t.ok&&kNearSpot(t.s));if(i<0)return;kNew(i);kSnd('step');return kDraw()}
  if(k==='fix'){kNew(7);kt.t=7;kt.fix=true;kt.left=shuf([0,1,2,3]);kt.right=shuf([0,1,2,3]);kt.sel=-1;kt.got=[];return kDraw()}
  kSend({a:'mv',x:kMe.x,y:kMe.y});
  if(k==='kill'||k==='check'||k==='guard'){const j=kNearP();if(j!=null)kSend({a:k,j})}else kSend({a:k});
}
function kOpen(){
  if(!kEl){
    kEl=document.createElement('div');kEl.id='kmap';
    kEl.innerHTML=`<canvas></canvas><div class="ktop"><button data-k="quit">خروج</button><div class="kprog"><s></s><span></span></div><button data-k="rules" aria-label="القوانين">؟</button></div><div id="klist"></div><div id="kmic"></div><div id="kjoy" aria-label="عصا التحريك"><i></i></div><div id="kbtns"></div><div id="kpanel" hidden></div>`;
    document.body.append(kEl);
    kEl.addEventListener('click',e=>{
      const g=e.target.closest('[data-a]');if(g){if(!g.disabled)A[g.dataset.a](+g.dataset.i);return}
      const b=e.target.closest('[data-k]');if(!b||b.disabled)return;const k=b.dataset.k;
      if(k==='quit')return $('bQuit').onclick();if(k==='rules')return $('bRules').onclick();kPress(k)});
    kEl.addEventListener('contextmenu',e=>e.preventDefault());
    kEl.addEventListener('pointerdown',e=>{
      if(kPtr!=null||e.target.closest('button,[data-a],#kpanel'))return;
      // العصا تطلع مكان إصبعك
      const j=kEl.querySelector('#kjoy');kPtr={id:e.pointerId,x:e.clientX,y:e.clientY};j.style.left=e.clientX+'px';j.style.top=e.clientY+'px';j.classList.add('on');e.preventDefault()});
    addEventListener('pointermove',e=>{if(!kPtr||e.pointerId!==kPtr.id)return;let dx=e.clientX-kPtr.x,dy=e.clientY-kPtr.y;const d=Math.hypot(dx,dy),m=46;if(d>m){dx*=m/d;dy*=m/d}kVec=d<8?[0,0]:[dx/m,dy/m];kEl.querySelector('#kjoy i').style.translate=`${dx}px ${dy}px`});
    const up=e=>{if(!kPtr||(e.pointerId!=null&&e.pointerId!==kPtr.id))return;kPtr=null;kVec=[0,0];const j=kEl.querySelector('#kjoy');j.classList.remove('on');j.style.left=j.style.top='';j.firstChild.style.translate=''};
    addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',()=>{kKeys.clear();up({})});
    addEventListener('keydown',e=>{if(/^Arrow/.test(e.key)&&!kEl.hidden){kKeys.add(e.key);e.preventDefault()}});addEventListener('keyup',e=>kKeys.delete(e.key));
    kEl.hidden=true;
  }
  if(kEl.hidden){kEl.hidden=false;kUi='';kClosePanel();kLast=0;kRaf=requestAnimationFrame(kFrame)}
}
function kClose(){if(kEl&&!kEl.hidden){kEl.hidden=true;cancelAnimationFrame(kRaf);kClosePanel();kPtr=null;kVec=[0,0];kEl.querySelector('#kjoy').className=''}}
function kFrame(now){
  if(kEl.hidden)return;kRaf=requestAnimationFrame(kFrame);
  if(!V||V.phase!=='roam')return kClose();
  const dt=Math.min(.05,(now-(kLast||now))/1000);kLast=now;if(!kMe)return;
  const dead=!!kMe.d;let [vx,vy]=kVec;
  if(kKeys.size){vx=(kKeys.has('ArrowRight')?1:0)-(kKeys.has('ArrowLeft')?1:0);vy=(kKeys.has('ArrowDown')?1:0)-(kKeys.has('ArrowUp')?1:0);const d=Math.hypot(vx,vy);if(d>1){vx/=d;vy/=d}}
  if(kPanelOpen())vx=vy=0;
  const nx=kMe.x+vx*KSPEED*dt,ny=kMe.y+vy*KSPEED*dt,ok=(x,y)=>dead?x>=0&&x<=KW&&y>=KTOP&&y<=KTOP+KH:kWalk(x,y);let moving=false;
  if(vx&&ok(nx,kMe.y)){kMe.x=nx;moving=true}if(vy&&ok(kMe.x,ny)){kMe.y=ny;moving=true}
  if(vx)kMe.dir=vx<0?-1:1;
  if(moving&&!dead&&now-kStepAt>290){kStepAt=now;kSnd('step')}
  if(now-kSent>130&&(kMe.sx!==kMe.x||kMe.sy!==kMe.y)){kSent=now;kMe.sx=kMe.x;kMe.sy=kMe.y;kSend({a:'mv',x:Math.round(kMe.x*10)/10,y:Math.round(kMe.y*10)/10})}
  if(V.dark&&now-kAlarm>2200){kAlarm=now;kSnd('alarm')}
  for(const o of Object.values(kOthers)){const dx=o.tx-o.x,dy=o.ty-o.y,d=Math.hypot(dx,dy),s=Math.min(d,Math.max(KSPEED*1.15*dt,d*dt*6));o.moving=d>1;if(d>.05){o.x+=dx/d*s;o.y+=dy/d*s}if(Math.abs(dx)>.5)o.dir=dx<0?-1:1}
  kPaint(now,moving);
  if(now-kUiAt>150){kUiAt=now;const h=kButtons();if(h!==kUi){kUi=h;kEl.querySelector('#kbtns').innerHTML=h}}
}
function kPaint(now,moving){
  const cv=kEl.firstChild,w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
  const c=cv.getContext('2d'),s=Math.min(w,620)/200,me=V.p[V.me],dead=!!kMe.d;
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#0b1020';c.fillRect(0,0,w,h);
  c.fillStyle='#ffffff55';for(let i=0;i<60;i++)c.fillRect((i*97-kMe.x*.4)%w<0?(i*97-kMe.x*.4)%w+w:(i*97-kMe.x*.4)%w,(i*173)%h,1.6,1.6);
  c.translate(w/2-kMe.x*s,h/2-kMe.y*s);c.scale(s,s);
  const box=(x,y,wd,ht,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect?c.roundRect(x,y,wd,ht,r):c.rect(x,y,wd,ht);c.fill()};
  for(const [x,y,wd,ht] of KHALLS)box(x-5,y-5,wd+10,ht+10,6,'#8fa3c7');
  for(const [,x,y,wd,ht] of KROOMS)box(x-6,y-6,wd+12,ht+12,16,'#8fa3c7');
  for(const [x,y,wd,ht] of KHALLS)box(x,y,wd,ht,3,'#5d6b85');
  for(const [n,x,y,wd,ht] of KROOMS){box(x,y,wd,ht,11,'#3b475f');c.strokeStyle='#ffffff14';c.lineWidth=.7;c.beginPath();for(let i=24;i<wd;i+=24){c.moveTo(x+i,y);c.lineTo(x+i,y+ht)}for(let i=24;i<ht;i+=24){c.moveTo(x,y+i);c.lineTo(x+wd,y+i)}c.stroke();
    c.fillStyle='#ffffffb0';c.font='700 11px Tahoma,sans-serif';c.textAlign='center';c.fillText(n,x+wd/2,y+17)}
  // زر الاجتماع
  c.fillStyle='#17131a';c.beginPath();c.ellipse(KBELL[0],KBELL[1],17,11,0,0,7);c.fill();c.fillStyle=V.rang?'#666':'#e8364f';c.beginPath();c.ellipse(KBELL[0],KBELL[1]-3,9,6,0,0,7);c.fill();
  const mark=(x,y,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,7,0,7);c.fill();c.fillStyle='#14100e';c.font='900 11px Tahoma';c.textAlign='center';c.fillText('!',x,y+4)};
  KSPOTS.forEach(([x,y],i)=>{box(x-9,y-4,18,13,3,'#1d2333');box(x-6,y-1,12,5,1,i===KELEC&&V.dark?(now%600<300?'#e8364f':'#511'):'#4fd8d0');
    const todo=V.tasks.some(t=>t.s===i&&!t.ok);if(todo)mark(x,y-14+Math.sin(now/220)*2,me.role==='x'?'#c9a7ff':'#ffd23f');if(i===KELEC&&V.dark&&!dead)mark(x,y-14+Math.sin(now/120)*3,'#ff6b7f')});
  const range=dead?900:me.role==='x'?125:V.dark?46:105,seen=(x,y)=>dead||kDist(kMe.x,kMe.y,x,y)<=range+8;
  for(const b of V.bodies)if(seen(b.x,b.y)){const im=kImg(b.i);c.fillStyle='#8a162088';c.beginPath();c.ellipse(b.x,b.y+4,19,8,0,0,7);c.fill();if(im.complete){c.save();c.translate(b.x,b.y);c.rotate(1.57);c.drawImage(im,-13,-19,26,32);c.restore()}}
  const list=Object.entries(kOthers).map(([i,o])=>({i:+i,...o})).filter(o=>seen(o.x,o.y));list.push({i:V.me,x:kMe.x,y:kMe.y,dir:kMe.dir,d:kMe.d,moving});
  for(const o of list.sort((a,b)=>a.y-b.y)){
    const im=kImg(o.i),bob=o.moving?Math.abs(Math.sin(now/90))*3:0;c.globalAlpha=o.d?.45:1;
    c.fillStyle='#0007';c.beginPath();c.ellipse(o.x,o.y+2,10,3.5,0,0,7);c.fill();
    if(im.complete){c.save();c.translate(o.x,o.y-bob);c.scale(o.dir<0?-1:1,1);c.drawImage(im,-14,-31,28,35);c.restore()}
    const p=V.p[o.i],nm=p.n;c.font='700 8.5px Tahoma,sans-serif';c.textAlign='center';c.lineWidth=2.5;c.strokeStyle='#000';c.strokeText(nm,o.x,o.y-35);c.fillStyle=me.role==='x'&&p.role==='x'?'#ff6b7f':V.seen[o.i]===true?'#ff6b7f':V.seen[o.i]===false?'#7dffa8':'#fff';c.fillText(nm,o.x,o.y-35);c.globalAlpha=1;
  }
  if(!dead){const g=c.createRadialGradient(kMe.x,kMe.y-8,range*.55,kMe.x,kMe.y-8,range);g.addColorStop(0,'#00000000');g.addColorStop(1,V.dark&&me.role!=='x'?'#000000fa':'#000000d9');c.fillStyle=g;c.fillRect(kMe.x-w,kMe.y-h,w*2,h*2)}
  // أسهم تدلك على مهامك
  c.setTransform(dpr,0,0,dpr,0,0);
  const go=V.tasks.filter(t=>!t.ok).map(t=>t.s);if(V.dark&&!dead&&me.role!=='x')go.push(-1);
  for(const i of go){const [x,y]=KSPOTS[i<0?KELEC:i],dx=(x-kMe.x)*s,dy=(y-kMe.y)*s;if(Math.abs(dx)<w/2-24&&Math.abs(dy)<h/2-24)continue;const k=Math.min((w/2-18)/Math.abs(dx||1),(h/2-110)/Math.abs(dy||1));
    c.save();c.translate(w/2+dx*k,h/2+dy*k);c.rotate(Math.atan2(dy,dx));c.fillStyle=i<0?'#ff6b7f':me.role==='x'?'#c9a7ff':'#ffd23f';c.beginPath();c.moveTo(10,0);c.lineTo(-6,-7);c.lineTo(-6,7);c.fill();c.restore()}
}
function kHud(){
  const me=V.p[V.me];
  kEl.querySelector('.kprog s').style.width=`${100*V.prog/V.goal}%`;kEl.querySelector('.kprog span').textContent=`المهام ${V.prog} من ${V.goal}`;
  const rooms=V.tasks.filter(t=>!t.ok).map(t=>KROOMS[Math.floor(t.s/2)][0]);
  kEl.querySelector('#klist').innerHTML=`<b class="${me.role==='x'?'bad':''}">${me.dead?'أنت روح: كمّل مهامك':'أنت '+KROLE[me.role]}</b><small>${me.role==='x'?'مهامك تمويه':rooms.length?'باقي لك:':'خلّصت مهامك'}</small>${[...new Set(rooms)].map(r=>`<span>${r}${rooms.filter(x=>x===r).length>1?' ×'+rooms.filter(x=>x===r).length:''}</span>`).join('')}`;
  kEl.querySelector('#kmic').innerHTML=micBtn();
}
const tActs={
  ktap(i){
    if(!kt||kt.done||!V||V.phase!=='roam')return;
    if(kt.t===0){if(i!==kt.at)return;kt.n++;kt.at=(kt.at+1+rnd(8))%9;if(kt.n>=6)return kFinish()}
    else if(kt.t===1){if(i!==kt.n)return;kt.n++;if(kt.n>=8)return kFinish()}
    else if(kt.t===2){if(i===kt.seq[kt.n]){kt.n++;kt.msg='';if(kt.n>=4)return kFinish()}else{kt.n=0;kt.at=Date.now();kt.msg='غلط! شوف مرة ثانية'}}
    else if(kt.t===4){if(++kt.n>=20)return kFinish()}
    else if(kt.t===5){if(i===kt.odd){kt.msg='';if(++kt.n>=3)return kFinish()}else kt.msg='مب هذا! ركّز';kOdd()}
    else if(kt.t===6){
      if(kt.got.includes(i)||kt.open.includes(i))return;if(kt.open.length>1)kt.open=[];kt.open.push(i);
      const [a,b]=kt.open;if(b!=null&&kt.cards[a]===kt.cards[b]){kt.got.push(a,b);kt.open=[];if(kt.got.length>=8)return kFinish()}
    }
    else if(kt.t===7){
      if(i<4){if(kt.got.includes(kt.left[i]))return;kt.sel=i;kt.msg=''}
      else{if(kt.sel<0)return;const c=kt.left[kt.sel];if(kt.right[i-4]===c){kt.got.push(c);kt.msg=''}else kt.msg='مب نفس اللون';kt.sel=-1;if(kt.got.length>=4)return kFinish()}
    }
    else{const l=kLevel();if(l>=kt.lo-2&&l<=kt.lo+18)return kFinish();kt.msg=l<kt.lo?'ناقصة! جرّب مرة ثانية':'كبّيتها! جرّب مرة ثانية';kt.at=Date.now()}
    kDraw();
  },
  kpick(i){kSel=i;render()},
  kgo(v){kSel=-9;kSnd('step');act({a:'kv',v})},
  khide(){kHide=!kHide;render()}
};
function tableT(){
  const me=V.p[V.me],ph=V.phase,stage=`${R?.code||''}-${V.round}-${ph}`;
  if(stage!==kStage){kStage=stage;kSel=-9;kAt=Date.now();if(ph==='roam'){kMe=null;kOthers={}}}
  kFx();
  if(ph==='roam'){kOpen();if(V!==kView){kView=V;kAt=Date.now();kPos(V.pos)}kHud();return ''}
  if(ph==='intro')return `<div class="kh"><div class="kmid"><h2>${me.role==='x'?'أنت الخاين':'أنت '+KROLE[me.role]}</h2>${kAv(V.me)}${kCard(me.role,KROLE[me.role])}<p>${{x:'طلّعهم واحد واحد ولا ينكشف أمرك',d:'سو مهامك، وفتّش اللي تشك فيه',g:'سو مهامك، واحمِ واحد من ربعك',w:'سو مهامك، ولا تأمن لأحد'}[me.role]}</p>${me.role==='x'&&V.p.filter(x=>x.role==='x').length>1?`<p>خويك الخاين: ${V.p.map((x,i)=>x.role==='x'&&i!==V.me?pill(i):'').join('')}</p>`:''}</div></div>`;
  const pick=ph==='meet'&&!me.dead&&V.mine==null,[ev,sub]=V.ev.split('|');
  const who=V.p.map((x,i)=>{const ok=pick&&!x.dead&&i!==V.me,tag=ok?'button':'div',seen=V.seen[i];
    return `<${tag} class="kp ${x.dead?'dead':''} ${x.away?'gone':''} ${kSel===i?'sel':''} ${ok?'pick':''} ${V.out===i?'out':''}" data-s="${i}" style="--p:${COL[i]}" ${ok?`data-a="kpick" data-i="${i}"`:''}>${kAv(i)}${pill(i)}<small>${x.role?KROLE[x.role]:seen===true?'خاين!':seen===false?'بريء':x.dead?'طلع':x.done?'✓ صوّت':i===V.me?'أنت':'&nbsp;'}</small></${tag}>`}).join('');
  let mid=`<h2>${rich(ev)}</h2>${sub?`<p>${rich(sub)}</p>`:''}`,acts='';
  if(ph==='meet'){
    if(pick){mid+=`<p class="do">تناقشوا، واضغط على اللي تشك فيه</p>`;acts=`<button class="go" data-a="kgo" data-i="${kSel}" ${kSel<0?'disabled':''}>${kSel<0?'اختر لاعب':'صوّت على '+esc(V.p[kSel].n)}</button><button data-a="kgo" data-i="-1">تخطّي</button>`}
    else mid+=`<p>${me.dead?'أنت طلعت، تفرّج ولا تتكلم':'صوتك وصل، ننتظر الباقين'}</p>`;
  }
  if(ph==='result'&&V.votes)mid+=`<ul class="kvotes">${Object.entries(V.votes).map(([a,b])=>`<li>${pill(+a)} ← ${b<0?'تخطّى':pill(b)}</li>`).join('')}</ul>`;
  const role=kHide?`<button class="kme hid" data-a="khide"><b>كرتك مخفي، اضغط تشوفه</b></button>`:`<button class="kme ${me.role==='x'?'bad':''}" data-a="khide">${kIcon(me.role,me.role==='x'?'#e8364f':'#f3d072')}<b>أنت ${KROLE[me.role]}</b><small>اضغط للإخفاء</small></button>`;
  return `<div class="kh"><div class="khead"><span>المهام <b>${V.prog}/${V.goal}</b></span><span class="kclk ${V.left<=5?'low':''}"><b id="clk">${V.left}</b><s style="transform:scaleX(${V.left/V.lim})"></s></span></div>
  <div class="kps">${who}</div><div class="kmid" aria-live="polite">${mid}</div><div class="acts">${acts}</div><div class="kfoot">${role}${micBtn()}</div></div>`;
}
function resultsT(){
  const bad=V.winner===1,boss=G||R?.info?.host;kFx();
  return `<h2 class="fin-t">${bad?'الخاين فاز!':'الأوفياء فازوا!'}</h2><p class="fin-s">${V.why}</p>
  <div class="kall">${V.p.map((x,i)=>`<div>${kAv(i)}${kCard(x.role,KROLE[x.role])}${pill(i)}</div>`).join('')}</div>
  ${R?.info?.wait?.length?`<p class="fin-s">يدخل معكم الجولة الجاية: ${R.info.wait.map(esc).join(' و')}</p>`:''}${micBtn('wide-b')}
  <div class="acts" style="margin:0 0 20px">${boss?`<button class="go" data-a="next">قيم جديد</button><button data-a="${G?'quit':'lobby'}">تغيير اللاعبين</button>`:`<p>ننتظر ${esc(R?.info?.hostName||'صاحب الغرفة')} يبدأ قيم جديد...</p>`}</div>`;
}
// ضد البوتات: حركة البوتات من هني
setInterval(()=>{if(G?.step&&V?.kind==='t'&&!document.hidden&&!document.querySelector('dialog[open]')&&G.step()){kPos(G.positions(0),G.snap===0);G.snap=undefined}},100);
RULES.t=`<h2>قوانين الخاين</h2>
<p><b>الأدوار (سرية):</b> خاين واحد (واثنين من 8 لاعبين)، ومحقق، وحارس (من 6 لاعبين)، والباقي أوفياء.</p>
<p><b>الحركة:</b> حط إصبعك على الشاشة واسحب. ما تشوف إلا اللي حواليك.</p>
<p><b>المهام:</b> كل واحد له 6 مهام. روح للعلامة الصفراء واضغط «المهمة».</p>
<p><b>الخاين:</b> يقرّب من واحد ويضغط «طلّعه»، وبعدها ينتظر شوي. ويقدر يطفّي الأنوار لين حد يصلّحها في غرفة الكهرباء.</p>
<p><b>بلّغ:</b> إذا لقيت واحد طالع. و<b>«اجتماع»</b> من زر الكافتيريا، مرة وحدة في القيم.</p>
<p><b>الاجتماع:</b> تناقشوا بالمايك وصوّتوا. اللي له أكثر الأصوات يطلع. وإذا تعادلت أو الأغلب تخطّى، محد يطلع.</p>
<p><b>المحقق</b> يفتّش واحد قريب منه، و<b>الحارس</b> يحمي واحد قريب منه، مرة بين كل اجتماعين.</p>
<p><b>اللي يطلع</b> يصير روح: يكمّل مهامه، وما يتكلم ولا يصوّت.</p>
<p><b>الأوفياء يفوزون</b> إذا خلصت كل المهام أو طلعوا الخاين. <b>الخاين يفوز</b> إذا صار عدد الخونة مثل عدد الباقين.</p>
<p><b>العدد:</b> من 4 إلى 10.</p>`;
