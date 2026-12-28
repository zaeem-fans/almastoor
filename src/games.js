/* ---------- شاشات الشايب والكذاب ---------- */
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const nWord=n=>n===1?'كرت':n===2?'كرتين':`${n} كروت`;
// كروتي: صفوف متراكبة، أول حرف من كل كرت يظل باين
function fan(list,a,sel,ok,big){
  const n=list.length;if(!n)return {html:'<p class="none">خلصت كروتك!</p>',h:60};
  const W=Math.min(innerWidth,900)-32,w=big?Math.min(84,Math.max(56,innerHeight*.1)):Math.min(58,Math.max(46,innerHeight*.068)),h=w*1.42,rows=n<=7?1:n<=18?2:n<=33?3:Math.ceil(n/13),per=Math.ceil(n/rows),step=Math.min(w+6,(W-w)/Math.max(1,per-1)),dy=rows>1?w*.92:0;
  return {h:h+dy*(rows-1)+16,html:`<div class="fan2" style="height:${h+dy*(rows-1)+12}px;width:${step*(per-1)+w}px">${list.map((c,i)=>{const r=Math.floor(i/per),k=i%per;return `<span style="left:${k*step}px;top:${12+r*dy}px;z-index:${r*20+k}">${face(c,{z:'h'+V.me,a:ok&&!ok.includes(c.id)?'':a,i:c.id,cls:(sel?.has(c.id)?'up ':'')+(ok&&!ok.includes(c.id)?'dim':'')}).replace('class="c','style="--w:'+w+'px" class="c').replace('</b>',`</b><u>${SU[c.s]||''}</u>`)}</span>`}).join('')}</div>`};
}
function seatsHtml(from){
  const v=V.me,k=V.p.length;let o='';
  for(let q=1;q<k;q++){const i=(v+q)%k,x=V.p[i],l=100-POS[k-1][q-1][0],p=POS[k-1][q-1][1];
    o+=`<div class="op few ${V.turn===i?'on':''} ${from===i?'tgt':''} ${x.away?'gone':''} ${x.cnt||HI(V.kind)?'':'free'}" data-s="${i}" style="--p:${COL[i]};left:${l}%;top:${p}%">${badge(i)}<strong>${pill(i)}</strong>${x.pts!=null?`<em class="tg">نقاطه <b>${x.pts}</b></em>`:x.won!=null?`<em class="tg">أكلات <b>${x.won}</b></em>`:x.got!=null?`<em class="tg">كروته <b>${x.got}</b></em>`:x.cnt?`<span class="c back"></span><b class="num">${x.cnt}</b>`:'<em>خلّص</em>'}</div>${mark(i,`left:${l}%;top:${p}%`)}`}
  return o;
}
function frame({from,mid,ev,todo,hand,acts,over}){
  M.style.setProperty('--rest',`${228+hand.h}px`);
  return `<div class="ring ${V.p.length>6?'crowd':''}"><div class="felt"></div>${over||''}<div class="mid2">${mid}</div>${seatsHtml(from)}
  <div class="say" aria-live="polite">${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div></div>
  <section class="me"><div class="mine"><div data-s="${V.me}">${badge(V.me)}${pill(V.me)}</div>${micBtn()}</div>${hand.html}<div class="acts">${acts||''}</div></section>`;
}
const heap=list=>`<div class="heap2">${list.map((c,i)=>`<span style="rotate:${(c.id*37)%70-35}deg;translate:${(c.id*13)%34-17}px ${(c.id*7)%22-11}px">${face(c,{z:'d'})}</span>`).join('')}</div>`;

function tableS(){
  const mine=V.turn===V.me&&!V.auto&&V.phase==='turn',g=V.got;let [ev,todo]=V.ev.split('|');
  const what=g&&(g.r==='K'?'الشايب':label(g));
  if(mine){ev='اختر أي كرت، وعسى ما يكون الشايب';todo=`اسحب من §${V.from}§`}
  else if(V.phase==='bot'||V.phase==='turn'){ev='';todo=`§${V.turn}§ يسحب من §${V.from}§`}
  else if(g&&g.mine){ev=g.r==='K'?'لا تبيّن عليك':todo;todo=`سحبت ${what}`}
  else if(g){ev=todo;todo=`سحب منك ${what}${g.r==='K'?'، ارتحت!':''}`}
  const n=V.p[V.from]?.cnt||0;
  return frame({from:mine?V.from:-1,ev,todo:todo||'',hand:fan(V.p[V.me].cards),
    mid:mine?`<div class="draw" style="--k:${Math.ceil(n/(n>7?2:1))}">${Array.from({length:n},(_,i)=>face({id:0},{a:'pull',i,al:`كرت ${i+1}`})).join('')}</div>`:heap(V.under)});
}
let pickd=new Set();
function tableK(){
  const can=V.can,me=V.p[V.me].cards,l=V.last;pickd=new Set([...pickd].filter(id=>me.some(c=>c.id===id)));if(!can.play)pickd.clear();
  let [ev,todo]=V.ev.split('|'),acts='',hand=fan(me,can.play?'pickc':'',pickd);const n=pickd.size;
  if(can.play&&U.m==='rank'){ev=`بترمي ${nWord(n)}`;todo='وش تقول رقمها؟';hand={h:124,html:`<div class="ranks">${RANKS.map(r=>`<button data-a="rank" data-r="${r}">${r}</button>`).join('')}</div>`};acts='<button data-a="back">رجوع</button>'}
  else if(can.lead){ev=ev&&V.round&&V.ev?V.ev.replace('|',' '):'';todo='اختر من كرت إلى 4 وارمهم';acts=`<button class="go" data-a="ask" ${n?'':'disabled'}>${n?`ارمِ ${nWord(n)}`:'اختر كروتك'}</button>`}
  else if(can.play){ev=V.ev.replace('|',' ');todo=`ارمِ ${V.rank}، أو اكذب، أو باس`;acts=`<button class="go" data-a="throwc" ${n?'':'disabled'}>${n?`ارمِ ${nWord(n)}`:'اختر كروتك'}</button><button data-a="pass">باس</button>`}
  else if(can.doubt){acts=`<button class="liar" data-a="doubt">كذاب!</button><button data-a="trust" ${can.trusted?'disabled':''}>${can.trusted?'صدّقته':'أصدّقه'}</button>`}
  if(!todo){todo=ev;ev=''}
  const mid=V.open?`<div class="open ${V.lie?'lie':'ok'}">${V.open.map(c=>face(c)).join('')}</div>`:V.pileN?`${heap(V.under)}<div class="claim"><small>${V.pileN} في الميدان</small>${l?`<b>${l.n} × ${V.rank}</b>`:''}</div>`:'<div class="empty">الميدان فاضي</div>';
  return frame({from:V.phase==='show'?l.seat:-1,mid,ev,todo,hand,acts});
}
const RULES={
s:`<h2>قوانين الشايب</h2>
<p><b>الهدف:</b> تخلّص من كروتك، ولا يبقى عندك الشايب (K).</p>
<p><b>التوزيع:</b> نشيل 3 شياب من الشدّة ويبقى واحد. تتوزع كل الكروت، والأزواج المتشابهة تنرمي لحالها.</p>
<p><b>دورك:</b> اسحب كرت مقلوب من اللاعب اللي قبلك. إذا طلع لك زوج ينرمي على طول.</p>
<p><b>نهاية الجولة:</b> اللي تخلص كروته يطلع سالم، وآخر واحد يبقى عنده الشايب يخسر الجولة.</p>
<p><b>نهاية القيم:</b> أول واحد يطلع عنده الشايب 3 مرات يخسر القيم.</p>
<p><b>الوقت:</b> 20 ثانية، وإذا خلصت ينسحب لك كرت عشوائي.</p>`,
k:`<h2>قوانين الكذاب</h2>
<p><b>الهدف:</b> أول واحد تخلص كروته يفوز بالجولة.</p>
<p><b>اللي يبدأ:</b> يرمي من كرت إلى 4 مقلوبة ويقول رقمها. ممكن يكون صادق أو يكذب.</p>
<p><b>اللي بعده:</b> يرمي على نفس الرقم (صدق أو كذب)، أو يقول باس.</p>
<p><b>كذاب!</b> بعد كل رمية معكم 5 ثواني تكشفونه. إذا كان يكذب ياخذ كل كروت الميدان، وإذا كان صادق ياخذها اللي شك فيه.</p>
<p><b>اللي يكسب الشك</b> يبدأ برقم جديد. وإذا الكل قال باس، تنشال الكروت ويبدأ آخر واحد رمى.</p>
<p><b>آخر كرت:</b> إذا رميت آخر كروتك، لازم ما أحد يكشفك عشان تفوز.</p>
<p><b>النقاط:</b> كل كرت يبقى عندك بنقطة. إذا وصل لاعب 70 ينتهي القيم، واللي مجموعه أقل واحد يفوز. وإذا تعادلوا على الأول تنلعب جولة حاسمة.</p>
<p><b>العدد:</b> من 3 إلى 10 لاعبين، وإذا زدتوا عن 6 تنلعب بشدّتين.</p>
<p><b>الوقت:</b> 20 ثانية لكل دور.</p>`};

