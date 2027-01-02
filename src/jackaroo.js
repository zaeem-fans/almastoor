/* ---------- شاشة الجاكارو: رقعة الأسود الملكي والذهب ---------- */
const JC=['#c0152f','#1c1c22','#0f8f74','#d9661a'],JNAME=['أحمر','أسود','أخضر','برتقالي'];
const JV=[[170,22],[220,22],[220,120],[318,120],[318,220],[220,220],[220,318],[120,318],[120,220],[22,220],[22,120],[120,120],[120,22],[170,22]];
const JP=(()=>{const L=[0];for(let i=1;i<JV.length;i++)L.push(L[i-1]+Math.hypot(JV[i][0]-JV[i-1][0],JV[i][1]-JV[i-1][1]));const T=L[L.length-1];
  return Array.from({length:72},(_,k)=>{const d=k*T/72;let i=1;while(i<L.length-1&&L[i]<d)i++;const t=(d-L[i-1])/(L[i]-L[i-1]);return[JV[i-1][0]+(JV[i][0]-JV[i-1][0])*t,JV[i-1][1]+(JV[i][1]-JV[i-1][1])*t]})})();
const jHome=o=>{const b=JP[o*18],a=Math.atan2(b[1]-170,b[0]-170)+Math.PI/4;return[170+105*Math.cos(a),170+105*Math.sin(a)]};
const JSPOT=[[-9,-9],[9,-9],[-9,9],[9,9]];
const jSafeXY=(o,k)=>{const b=JP[o*18],t=k*.14;return[b[0]+(170-b[0])*t,b[1]+(170-b[1])*t]};
// اللوحة تلف عشان بيسك تحت دايماً
const jTurn=([x,y],me)=>{const q=(2-me+4)%4;for(let i=0;i<q;i++)[x,y]=[340-y,x];return[x,y]};
const jXY=(id,d,me)=>{const o=id>>2,i=id&3;if(d<0){const h=jHome(o);const p=jTurn(h,me);return[p[0]+JSPOT[i][0],p[1]+JSPOT[i][1]]}return jTurn(d>72?jSafeXY(o,d-72):JP[(o*18+d)%72],me)};
const jc=(p,r,f,s,w=2)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${f}"${s?` stroke="${s}" stroke-width="${w}"`:''}/>`;
let jSeq=-1;
const JMB=[['#ff8a8a','#7a0016'],['#9a9aa8','#0a0a10'],['#62efd0','#03503f'],['#ffbe66','#8a3600']],JRIM=['#c0152f','#c9c9d2','#0f8f74','#d9661a'],JEXITC='#fff6e0';
const JBOX=['#a8122a','#4b4b5c','#0c735e','#b4540d'];
const jDefs='<defs><linearGradient id="jbg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2e2a32"/><stop offset=".33" stop-color="#141117"/><stop offset=".66" stop-color="#221e26"/><stop offset="1" stop-color="#0a090c"/></linearGradient><linearGradient id="jgold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="340" y2="340"><stop stop-color="#fff0b0"/><stop offset=".25" stop-color="#d9a93a"/><stop offset=".5" stop-color="#96681a"/><stop offset=".75" stop-color="#f3d072"/><stop offset="1" stop-color="#84591a"/></linearGradient>'+JMB.map(([a,b],i)=>`<radialGradient id="jm${i}" cx=".35" cy=".3" r=".85"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')+'</defs>';
function jBoard(pickable,sel){
  const me=V.me,line=JV.map(p=>jTurn(p,me).join(',')).join(' ');
  let s=jDefs+'<rect width="340" height="340" rx="22" fill="url(#jbg)"/><rect x="6" y="6" width="328" height="328" rx="18" fill="none" stroke="url(#jgold)" stroke-width="3"/>';
  s+=`<polyline points="${line}" fill="none" stroke="url(#jgold)" stroke-width="19" stroke-linejoin="round"/>`;
  JP.forEach(p=>s+=jc(jTurn(p,me),5,'#050406','#5a5058',1));
  const top=V.under[0];
  s+=jc([170,170],27,'#0a090c','url(#jgold)',2.5)+(top?`<rect x="155" y="149" width="30" height="42" rx="4" fill="#fffdf8"/><text x="170" y="170" text-anchor="middle" font-size="17" font-weight="700" fill="${red(top)?'#c62828':'#17131a'}">${top.r}</text><text x="170" y="186" text-anchor="middle" font-size="15" fill="${red(top)?'#c62828':'#17131a'}">${SU[top.s]}</text>`:'<path d="M170 156l11 14-11 14-11-14z" fill="url(#jgold)"/>');
  for(let o=0;o<4;o++){
    s+=jc(jTurn(JP[o*18+3],me),7.8,JEXITC,'#3a2506',1.6);
    for(let k=1;k<=4;k++)s+=jc(jTurn(jSafeXY(o,k),me),6.4,'#050406',JRIM[o]);
    s+=jc(jTurn(jHome(o),me),23,'#19161d',JRIM[o],V.turn===o?5:2.5);
  }
  for(let o=0;o<4;o++)for(let i=0;i<4;i++){
    const id=o*4+i,p=jXY(id,V.m[o][i],me),can=pickable.has(id),on=sel.has(id),r=on?9:7;
    s+=`<g data-m="${id}" ${can?`data-a="jm" data-i="${id}" role="button" tabindex="0" aria-label="حجر ${JNAME[o]} ${i+1}" style="cursor:pointer"`:''}>${can?jc(p,11.5,'transparent','#5cf2ff',2.6):''}${jc(p,r,`url(#jm${o})`,'#fff',on?3:1.3)}${jc([p[0]-r*.3,p[1]-r*.36],r*.24,'#ffffffd9')}${can?jc(p,13,'transparent'):''}</g>`;
  }
  return `<svg class="jboard" viewBox="0 0 340 340" role="img" aria-label="رقعة الجاكارو">${s}</svg>`;
}
function jGlide(){ // الأحجار اللي تحركت تنزلق من مكانها القديم
  if(V.seq===jSeq)return;const fresh=jSeq>=0&&V.seq===jSeq+1;jSeq=V.seq;
  if(!fresh||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const moved=V.moved,m=V.m,me=V.me;
  setTimeout(()=>moved.forEach(q=>{const g=document.querySelector(`.jboard g[data-m="${q.id}"]`);if(!g?.animate)return;
    const a=jXY(q.id,q.from,me),b=jXY(q.id,m[q.id>>2][q.id&3],me);g.animate([{transform:`translate(${a[0]-b[0]}px,${a[1]-b[1]}px)`},{transform:'none'}],{duration:900,easing:'ease-in-out'})}),0);
}
// الحركات المطابقة للي اختاره اللاعب لين الحين
const jList=()=>(V.can.moves||[]).filter(x=>x.c===U.sel);
function tableJ(){
  const can=V.can,me=V.p[V.me],list=jList(),first=list.filter(x=>U.from<0||x.a===U.from),pickable=new Set(),sel=new Set();
  let acts='',[ev,todo]=V.ev.split('|');if(!todo){todo=ev;ev=''}
  const go=(x,t,cls='go')=>`<button class="${cls}" data-a="jgo" data-i="${list.indexOf(x)}">${t}</button>`;
  if(can.moves){
    ev=V.ev.replace('|',' ');todo='دورك، اختر كرت';
    if(can.moves[0]?.k==='drop'){const one=list.find(x=>x.k==='drop');todo=one?'ما عندك حركة':'ما عندك حركة: اختر ورقة ترميها، أو احرق الكل';acts=(one?go(one,'ارمِ هذي الورقة'):'')+`<button${one?'':' class="go"'} data-a="jdrop">احرق كل ورقك</button>`}
    else if(list.length){
      if(U.n){sel.add(U.from);first.filter(x=>x.k==='split'&&x.n===U.n).forEach(x=>pickable.add(x.b));todo=`اختر الحجر اللي يمشي ${7-U.n}`;acts='<button data-a="jback">رجوع</button>'}
      else if(U.from>=0){
        sel.add(U.from);const sw=first.filter(x=>x.k==='swap');
        if(sw.length){sw.forEach(x=>pickable.add(x.b));todo='اختر الحجر اللي تبدّل معه'}
        else{todo=list[0].c&&first.some(x=>x.k==='split')?'كم خطوة لهذا الحجر؟':'وش تسوي؟';
          const seen=new Set();acts=first.map(x=>{const key=x.k==='out'?'out':x.n;if(seen.has(key))return '';seen.add(key);
            return x.k==='split'?`<button data-a="jn" data-i="${x.n}">${x.n}</button>`:go(x,x.k==='out'?'طلّعه':x.n<0?'4 ورا':`امشِ ${x.n}`)}).join('')}
        acts+='<button data-a="jback">رجوع</button>';
      }else{
        const burn=list.find(x=>x.k==='burn'),mv=list.filter(x=>x!==burn);mv.forEach(x=>pickable.add(x.a));todo='اضغط الحجر المضوّي';
        if(burn){todo=mv.length?'اضغط الحجر أو احرق':'احرق كرت';acts=go(burn,`احرق كرت ${esc(V.p[(V.me+1)%4].n)}`)}
      }
    }
  }else if(V.phase==='bot'||V.phase==='turn'){ev=V.ev.replace('|',' ');todo=`دور §${V.turn}§`}
  if(can.moves&&V.ctrl!==V.me)ev='خلصت أحجارك، تحرّك أحجار فريقك';
  const h=fan(me.cards,can.moves?'jcard':'',new Set([U.sel]),can.moves?can.ids:null,true);
  const chips=[0,1,2,3].map(q=>(V.me+q)%4).map(i=>`<div class="jp c${(i-V.me+4)%4} ${V.turn===i?'on':''} ${V.p[i].away?'gone':''}" data-s="${i}" style="--p:${JRIM[i]};--c:${JBOX[i]}"><b>${esc(V.p[i].n)}</b><small>${i===V.me?'أنت':(i+V.me)%2===0?'فريقك':'خصم'} · ${V.p[i].cnt} كرت</small>${i===V.me?'':mark(i)}</div>`).join('');
  jGlide();
  return `<div class="jk"><div class="jwrap">${jBoard(pickable,sel)}${chips}</div>
  <div class="say2" aria-live="polite">${badge(V.turn)}<div>${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div>${micBtn()}</div>${h.html}<div class="acts">${acts}</div></div>`;
}
const jSend=x=>act({a:'jk',c:x.c,k:x.k,m:x.a,b:x.b,n:x.n});
const jActs={
  jdrop(){jSend(V.can.moves.find(x=>x.k==='dropall'))},
  jcard(i){ui('j',{sel:i})},jback(){ui('j',{sel:U.sel})},
  jn(n){U.n=n;render()},
  jgo(k){const x=jList()[k];if(x)jSend(x)},
  jm(id){
    const list=jList();
    if(U.n){const x=list.find(x=>x.k==='split'&&x.a===U.from&&x.n===U.n&&x.b===id);if(x)jSend(x);return}
    if(U.from>=0){const x=list.find(x=>x.k==='swap'&&x.a===U.from&&x.b===id);if(x)jSend(x);return}
    const mine=list.filter(x=>x.a===id);if(!mine.length)return;
    if(mine.length===1&&mine[0].k!=='swap'&&mine[0].k!=='split')return jSend(mine[0]);
    U.from=id;render();
  }
};
function resultsJ(){
  const t=V.winner,l=[t,t+2].map(i=>pill(i)).join(' و ');
  return [V.me%2===t?'فريقك فاز! 🏆':`فاز فريق ${esc(V.p[t].n)} و ${esc(V.p[t+2].n)}`,`دخّلوا الأحجار الثمانية: ${l}`,''];
}
RULES.j=`<h2>قوانين الجاكارو</h2>
<p><b>اللاعبين:</b> 4، كل اثنين متقابلين فريق. إذا ناقصين تكمّل البوتات.</p>
<p><b>الهدف:</b> فريقك يدخّل أحجاره الثمانية خانات الأمان قبل الفريق الثاني.</p>
<p><b>التوزيع:</b> 5 كروت، بعدها 4، بعدها 4، وبعدها يتخلط الورق من جديد. بدون جوكر.</p>
<p><b>دورك:</b> اختر كرت، وبعدين الحجر. إذا عندك حركة لازم تلعبها، وإذا ما تقدر تحرك بأي كرت لك خيارين: تحرق ورقك كله، أو ترمي ورقة وحدة تختارها وتخلي الباقي.</p>
<p><b>A:</b> تطلّع حجر، أو تمشي 1 أو 11. <b>K:</b> تطلّع حجر، أو تمشي 13.</p>
<p><b>J:</b> تبدّل مكان حجرك مع حجر لاعب ثاني. <b>7:</b> تمشيها لحجر واحد أو تقسمها على حجرين.</p>
<p><b>10:</b> تمشي 10، أو تحرق كرت عشوائي من اللاعب اللي بعدك.</p>
<p><b>5:</b> تمشي 5 بحجرك، أو بأي حجر في الميدان، إلا اللي واقف على نقطة طلوعه.</p>
<p><b>4:</b> ترجع 4 خطوات ورا. <b>Q:</b> 12. <b>الباقي:</b> برقمه.</p>
<p><b>الأكل:</b> إذا وقفت على حجر يرجع بيته. واللي على نقطة طلوعه (الدائرة البيضاء) ما ينأكل ولا ينتخطى ولا يتبدّل.</p>
<p><b>الأمان:</b> تدخله بالعدد المضبوط، وما تنط فوق حجرك فيه.</p>
<p><b>إذا خلصت أحجارك:</b> تحرّك أحجار فريقك. <b>الوقت:</b> 30 ثانية.</p>
<p><b>ممنوع:</b> تقول لخويك وش عندك من ورق، أو تلمّح له بالحركة.</p>`;
