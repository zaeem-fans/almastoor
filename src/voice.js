/* ---------- المحادثة الصوتية: اتصال مباشر بين الجوالات، والخادم يوصل التعارف بس ---------- */
const VC={me:0,list:[],pc:new Map(),mic:false,stream:null,hush:new Set(),meter:null,busy:false};
const ICE=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
const seatName=s=>(V?V.p[s]?.n:(L||W)?.ps[s]?.n)||VC.list.find(x=>x.s===s)?.n;
const micOf=s=>!!R&&!!VC.list.find(x=>x.s===s)?.mic;
const MIC=on=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11.5" rx="3" ${on?'fill="currentColor"':''}/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7${on?'':'M4 3l16 17'}"/></svg>`;
let toastT=0;
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,5000)}
const sig=(to,d)=>R?.send({a:'v',to,d});
function vdrop(v){const o=VC.pc.get(v);if(!o)return;VC.pc.delete(v);clearTimeout(o.t);o.pc.onconnectionstatechange=null;o.pc.close();o.el.srcObject=null;o.el.remove()}
function vstop(){[...VC.pc.keys()].forEach(vdrop);VC.me=0;VC.list=[];VC.hush.clear();micOff()}
function micOff(){VC.mic=false;VC.stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});VC.stream=null;VC.meter?.src.disconnect();VC.meter=null;VC.pc.forEach(o=>o.tr?.sender.replaceTrack(null).catch(()=>{}))}
function vsync(m){
  if(!m.you)return;
  VC.list=m.vo;
  if(VC.me!==m.you){[...VC.pc.keys()].forEach(vdrop);VC.me=m.you;if(VC.mic)R.send({a:'mic',on:true})}
  const now=new Set(VC.list.map(x=>x.v));[...VC.pc.keys()].forEach(v=>now.has(v)||vdrop(v));
  // صاحب الرقم الأصغر هو اللي يبدأ الاتصال، عشان ما يتصادمون
  VC.list.forEach(x=>{if(x.v>VC.me&&!VC.pc.has(x.v)&&(VC.mic||x.mic)){const o=vpeer(x.v,Math.random().toString(36).slice(2,9));o.tr=o.pc.addTransceiver('audio',{direction:'sendrecv'});vtrack(o);voffer(x.v,o)}});
}
const vtrack=o=>o.tr.sender.replaceTrack(VC.stream?.getAudioTracks()[0]||null).catch(()=>{});
function vpeer(v,x){
  const pc=new RTCPeerConnection({iceServers:ICE}),el=document.createElement('audio');el.autoplay=true;el.playsInline=true;$('ears').append(el);
  const o={pc,el,x,tr:null,wait:[],q:Promise.resolve(),tries:0,bad:false,t:0};VC.pc.set(v,o);
  pc.onicecandidate=e=>{if(e.candidate)sig(v,{x,c:e.candidate.toJSON()})};
  pc.ontrack=e=>{el.srcObject=new MediaStream([e.track]);el.muted=VC.hush.has(vname(v));el.play().catch(()=>{})};
  const fail=()=>{
    if(VC.pc.get(v)!==o||pc.connectionState==='connected')return;
    if(++o.tries<=2){if(VC.me<v)voffer(v,o,true);o.t=setTimeout(fail,12000)}
    else if(!o.bad){o.bad=true;const n=vname(v);if(n&&(VC.mic||VC.list.find(x=>x.v===v)?.mic))toast(`ما وصل الصوت مع ${n}. جرّبوا واي فاي`);marks()}
  };
  o.t=setTimeout(fail,15000);
  pc.onconnectionstatechange=()=>{
    const s=pc.connectionState;
    if(s==='connected'){clearTimeout(o.t);o.tries=0;o.bad=false;marks();try{const p=o.tr.sender.getParameters();if(p.encodings?.[0]){p.encodings[0].maxBitrate=28000;o.tr.sender.setParameters(p).catch(()=>{})}}catch{}}
    else if(s==='failed'){clearTimeout(o.t);fail()}
  };
  return o;
}
const vname=v=>seatName(VC.list.find(x=>x.v===v)?.s);
const voffer=(v,o,re)=>o.q=o.q.then(async()=>{await o.pc.setLocalDescription(await o.pc.createOffer(re?{iceRestart:true}:{}));sig(v,{x:o.x,o:o.pc.localDescription.sdp})}).catch(e=>console.warn('voice',e));
function vsig({from:v,d}){
  if(!d||typeof d!=='object'||!VC.list.some(x=>x.v===v))return;
  let o=VC.pc.get(v);
  if(d.o&&(!o||o.x!==d.x)){vdrop(v);o=vpeer(v,d.x)}
  if(!o||o.x!==d.x)return;
  o.q=o.q.then(async()=>{
    const pc=o.pc;
    if(d.o){
      await pc.setRemoteDescription({type:'offer',sdp:d.o});o.tr=pc.getTransceivers()[0];o.tr.direction='sendrecv';await vtrack(o);
      await pc.setLocalDescription(await pc.createAnswer());sig(v,{x:o.x,n:pc.localDescription.sdp});
    }else if(d.n)await pc.setRemoteDescription({type:'answer',sdp:d.n});
    else if(d.c){if(!pc.remoteDescription)return void o.wait.push(d.c);await pc.addIceCandidate(d.c)}
    if(pc.remoteDescription)for(const c of o.wait.splice(0))await pc.addIceCandidate(c);
  }).catch(e=>console.warn('voice',e));
}
async function micToggle(){
  if(!R||VC.busy)return;
  if(VC.mic){micOff();R.send({a:'mic',on:false});return render()}
  if(!navigator.mediaDevices?.getUserMedia)return toast('متصفحك ما يدعم المايك. افتح اللعبة في سفاري أو كروم');
  VC.busy=true;const r=R;
  try{
    const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(R!==r){s.getTracks().forEach(t=>t.stop());return}
    VC.stream=s;VC.mic=true;s.getAudioTracks()[0].onended=()=>{if(VC.stream===s){micOff();R?.send({a:'mic',on:false});render();toast('انقفل المايك. اضغطه مرة ثانية')}};
    try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();const src=AC.createMediaStreamSource(s),an=AC.createAnalyser();an.fftSize=512;src.connect(an);VC.meter={src,an,b:new Uint8Array(512)}}catch{}
    VC.pc.forEach(o=>o.tr&&vtrack(o));R.send({a:'mic',on:true});toast('المايك مفتوح، وكل اللي في الغرفة يسمعونك');
  }catch(e){toast(e.name==='NotAllowedError'?'المايك مقفول من الجوال. اسمح للموقع يستخدمه من إعدادات المتصفح':'ما قدرنا نفتح المايك. تأكد إن ما في برنامج ثاني يستخدمه')}
  finally{VC.busy=false;render()}
}
function hush(s){const n=seatName(s);if(!n)return;VC.hush.has(n)?VC.hush.delete(n):VC.hush.add(n);VC.pc.forEach((o,v)=>o.el.muted=VC.hush.has(vname(v)));toast(VC.hush.has(n)?`كتمت صوت ${n} عندك`:`رجّعت صوت ${n}`);render()}
// حالة المايك عند كل لاعب، والضغط عليها يكتمه عندك بس
const mark=(s,st='')=>micOf(s)?`<button class="mk ${VC.hush.has(seatName(s))?'off':''}" data-a="hush" data-i="${s}" data-m="${s}" style="${st}" aria-label="${VC.hush.has(seatName(s))?'رجّع':'اكتم'} صوت ${esc(seatName(s))}">${MIC(!VC.hush.has(seatName(s)))}</button>`:'';
const micBtn=(big)=>R?`<button class="mic ${VC.mic?'on':''} ${big||''}" data-a="mic" aria-pressed="${VC.mic}">${MIC(VC.mic)}${VC.mic?(big?'المايك مفتوح':'مفتوح'):big?'افتح المايك':'المايك'}</button>`:'';
function marks(){document.querySelectorAll('[data-m]').forEach(e=>{const v=VC.list.find(x=>x.s===+e.dataset.m)?.v;e.classList.toggle('bad',!!VC.pc.get(v)?.bad)})}
const loud={};
setInterval(()=>{ // منو يتكلم الحين
  if(!R||(!VC.pc.size&&!VC.mic))return;
  const now=Date.now(),lit=(s,on)=>{if(on)loud[s]=now;const l=now-(loud[s]||0)<650;document.querySelectorAll(`[data-s="${s}"]`).forEach(e=>e.classList.toggle('talking',l))};
  VC.list.forEach(x=>{
    if(x.v===VC.me){let on=false;if(VC.mic&&VC.meter){VC.meter.an.getByteTimeDomainData(VC.meter.b);on=Math.max(...VC.meter.b)-128>9}return lit(x.s,on)}
    const o=VC.pc.get(x.v);if(!o||!x.mic||o.el.muted)return lit(x.s,false);
    const r=o.pc.getReceivers()[0],a=r?.getSynchronizationSources?.()[0]?.audioLevel;
    if(a!=null)return lit(x.s,a>.02);
    o.pc.getStats(r?.track).then(st=>{let l=0;st.forEach(q=>{if(q.type==='inbound-rtp'&&q.audioLevel>l)l=q.audioLevel});lit(x.s,l>.02)}).catch(()=>{});
  });
},130);
// المتصفح أحياناً يمنع الصوت لين تلمس الشاشة
addEventListener('pointerdown',()=>VC.pc.forEach(o=>{if(o.el.srcObject&&o.el.paused)o.el.play().catch(()=>{})}));

