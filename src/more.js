/* ---------- شاشات الثمانية وواحد وثلاثين ---------- */
const sName={h:'♥\uFE0E',d:'♦\uFE0E',s:'♠\uFE0E',c:'♣\uFE0E'};
const mid3=(deck,top,extra)=>`<div class="two">${deck?`<button class="c back stack pick" id="deck" data-a="draw" aria-label="اسحب كرت"></button>`:'<span class="c back stack" id="deck"></span>'}${heap(V.top?[...V.under,V.top]:V.under)}</div>${extra||''}`;
function tableE(){
  const can=V.can,me=V.p[V.me].cards;let [ev,todo]=V.ev.split('|'),acts='',hand=fan(me,can.play?'put':'',null,can.play?can.ids:null);
  if(can.play&&U.m==='suit'){ev='رميت 8';todo='وش الشكل اللي تبيه؟';hand={h:110,html:`<div class="suits">${[...'hdsc'].map(s=>`<button class="${'hd'.includes(s)?'r':''}" data-a="suit" data-s="${s}" aria-label="${{h:'قلب أحمر',d:'معين أحمر',s:'سبيت أسود',c:'ورقة سوداء'}[s]}">${sName[s]}</button>`).join('')}</div>`};acts='<button data-a="back">رجوع</button>'}
  else if(can.play){ev=V.ev.replace('|',' ');const s=`${V.top.r==='8'?'':'\u2066'+V.top.r+'\u2069 أو '}${sName[V.suit]}`;
    todo=can.skip?'ارمه، أو باس':can.ids.length?`ارمِ ${s}`:'ما عندك شي، اسحب كرت';acts=can.draw?`<button class="${can.ids.length?'':'go'}" data-a="draw">اسحب كرت</button>`:'<button data-a="skip">باس</button>'}
  else if(V.phase==='bot'||V.phase==='turn'){ev=V.ev.replace('|',' ');todo=`دور §${V.turn}§`}
  if(!todo){todo=ev;ev=''}
  return frame({from:-1,ev,todo,hand,acts,over:[[19.5,67,58],[80.5,67,-58]].map(([l,p,r])=>`<svg class="way" viewBox="0 0 24 24" style="left:${l}%;top:${p}%;rotate:${r+(V.dir<0?180:0)}deg" aria-hidden="true"><path d="M8 5l8 7-8 7"/></svg>`).join(''),mid:mid3(can.draw,1,V.top?.r==='8'?`<div class="ask8 ${'hd'.includes(V.suit)?'r':''}"><small>المطلوب</small><b>${sName[V.suit]}</b></div>`:'')});
}
function tableT(){
  const can=V.can,me=V.p[V.me].cards,[v,s]=V.sum31;let [ev,todo]=V.ev.split('|'),acts='';
  if(can.turn){ev=V.ev.replace('|',' ');todo=`اسحب، أو خذ \u2066${V.top.r}${sName[V.top.s]}\u2069`;acts=`<button class="go" data-a="draw">اسحب</button><button data-a="pickup">خذ \u2066${V.top.r}${sName[V.top.s]}\u2069</button>${can.call?'<button data-a="call">إنهاء الجولة</button>':''}`}
  else if(can.toss){ev='معك 4 كروت';todo='اضغط كرت ترميه'}
  else if(V.phase==='bot'||V.phase==='turn'||V.phase==='drawn'){ev=V.ev.replace('|',' ');todo=`دور §${V.turn}§`}
  if(!todo){todo=ev;ev=''}
  const h=fan(me,can.toss?'toss':'',can.toss?new Set([V.got]):null,can.toss?me.filter(c=>c.id!==V.shut).map(c=>c.id):null,true);
  return frame({from:-1,ev,todo,acts,mid:mid3(can.turn),hand:{h:h.h+34,html:`${h.html}<div class="sum31 ${'hd'.includes(s)&&s?'r':''}">مجموعك <b>${v}${s?' '+sName[s]:''}</b></div>`}});
}
function resultsT(boss){
  const o=[...V.p].sort((a,b)=>b.val-a.val),bad=V.p.filter(x=>x.sum),out=V.p.filter(x=>x.tot>=KINDS.t.goal),nm=l=>l.map(x=>esc(x.n)).join(' و');
  return [V.over?`${nm(out)} ${out.length>1?'خسروا':'خسر'} القيم!`:V.hit>=0?`${nm(V.p.filter(x=>x.val===31))} جاب 31!`:bad.length?`${nm(bad)} ${bad.length>1?'خسروا':'خسر'} الجولة`:'تعادل، ما أحد خسر',
    V.over?'وصل 3 خسارات':V.hit>=0?'الباقين كلهم انحسبت عليهم خسارة':V.p[V.caller]?.sum===2?'أنهى الجولة وهو الأقل، فانحسبت عليه خسارتين':'أول واحد يوصل 3 خسارات يخسر القيم',
    o.map(x=>`<div class="res ${x.sum?'bad':x===o[0]?'win':''}"><div><strong>${pill(V.p.indexOf(x))}${V.p[V.caller]===x?' (أنهى الجولة)':''}</strong><b class="n">${x.val}</b></div><p>${x.cards.map(c=>face({...c,id:0})).join('')}</p></div>`).join('')];
}
Object.assign(RULES,{
e:`<h2>قوانين الثمانية</h2>
<p><b>الهدف:</b> أول واحد تخلص كروته يفوز بالجولة.</p>
<p><b>دورك:</b> ارمِ كرت نفس رقم الكرت اللي في الميدان أو نفس شكله (♥ ♦ ♠ ♣).</p>
<p><b>ما عندك؟</b> اسحب كرت واحد. إذا ينفع تقدر ترميه، وإذا ما ينفع يروح دورك.</p>
<h2 style="font-size:26px;margin-top:18px">الكروت الخاصة</h2>
<p><b>8:</b> ينرمي على أي كرت، وتختار الشكل اللي تبيه.</p>
<p><b>2:</b> اللي بعدك يسحب كرتين ويروح دوره.</p>
<p><b>J:</b> يتخطى اللي بعدك.</p>
<p><b>Q:</b> يعكس اتجاه الدور. إذا كنتوا اثنين تلعب مرة ثانية.</p>
<p><b>النقاط:</b> كل كرت يبقى عندك بنقطة. إذا وصل لاعب ${KINDS.e.goal} ينتهي القيم، واللي مجموعه أقل واحد يفوز.</p>
<p><b>العدد:</b> من 2 إلى 10. لكل لاعب 7 كروت، و5 إذا زدتوا عن 6.</p>
<p><b>الوقت:</b> 20 ثانية، وإذا خلصت ينسحب لك كرت ويروح دورك.</p>`,
t:`<h2>قوانين واحد وثلاثين</h2>
<p><b>الهدف:</b> معك 3 كروت، اجمع أعلى مجموع من نفس الشكل، وأعلى شي 31.</p>
<p><b>قيمة الكروت:</b> A = 11، و K و Q و J = 10، والباقي بأرقامها. بس الكروت اللي من نفس الشكل تنجمع.</p>
<p><b>ثلاث متشابهات</b> (مثل 7 7 7) تنحسب 30.</p>
<p><b>دورك:</b> اسحب من الكومة أو خذ الكرت المكشوف، وبعدها ارمِ كرت. الكرت اللي تاخذه من الميدان ما ترميه في نفس الدور.</p>
<p><b>إنهاء الجولة:</b> بعد ما يلعب كل واحد دور، تقدر تنهي الجولة بدل ما تسحب. لكل واحد من الباقين دور أخير، وبعدها تنكشف الكروت.</p>
<p><b>الخسارة:</b> أقل مجموع تنحسب عليه خسارة. وإذا كان هو اللي أنهى الجولة، تنحسب عليه خسارتين.</p>
<p><b>31:</b> أول ما يجيبها أحد تنتهي الجولة، والباقين كلهم تنحسب عليهم خسارة.</p>
<p><b>نهاية القيم:</b> أول واحد يوصل 3 خسارات يخسر القيم.</p>
<p><b>العدد:</b> من 2 إلى 10. <b>الوقت:</b> 20 ثانية لكل دور.</p>`});
