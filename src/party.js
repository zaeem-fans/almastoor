/* ---------- شاشات الحكم والسبعات والذاكرة وطق ---------- */
const floorRow=(l,f)=>`<div class="floor n${l.length>8?2:l.length>3?1:0}">${l.map(f).join('')}</div>`;
const line=()=>{let [ev,todo]=V.ev.split('|');if(!todo){todo=ev;ev=''}return [ev,todo]};
const waitFor=()=>V.phase==='bot'||V.phase==='turn'?[V.ev.replace('|',' '),`دور §${V.turn}§`]:line();
function tableC(){
  const can=V.can,me=V.p[V.me],h=fan(me.cards,can.play?'play':'',null,can.play?can.ids:null);let [ev,todo]=waitFor();
  if(can.play){const l=V.under[0];todo=l&&can.ids.length<me.cards.length?`لازم ترمي ${sName[l.s]}`:'اضغط كرت ترميه'}
  return frame({from:-1,ev,todo,acts:'',mid:V.under.length?floorRow(V.under,c=>`<span class="own ${c.seat===V.best?'win':''}" style="--p:${COL[c.seat]}">${face(c,{z:'d'})}</span>`):`<div class="trump"><b>${sName.s}</b><small>الحكم ثابت</small></div>`,
    hand:{h:h.h+34,html:`${h.html}<div class="sum31">الحكم <b class="k">${sName.s}</b> أكلاتك <b class="k">${me.won}</b></div>`}});
}
function tableN(){
  const can=V.can,h=fan(V.p[V.me].cards,can.play?'play':'',null,can.play?can.ids:null);let [ev,todo]=waitFor();if(can.play)todo='حط كرت من المضيئة';
  return frame({from:-1,ev,todo,acts:'',hand:h,mid:`<div class="runs">${V.runs.map(({s,l})=>`<div>${l.length?l.map(c=>`<span class="${c.id===V.last?'win':''}">${face(c,{z:'d'})}</span>`).join(''):`<span class="c gap7 ${'hd'.includes(s)?'r':''}"><b>7</b><i>${sName[s]}</i></span>`}</div>`).join('')}</div>`});
}
function tableQ(){
  let [ev,todo]=line();if(!todo)todo=V.pileN?`${V.pileN} في الكومة`:'';
  return frame({from:-1,ev,todo,acts:'',mid:V.under.length?`<div class="big2">${heap(V.under)}</div>`:'<div class="empty">الكومة فاضية</div>',
    hand:{h:128,html:`<button class="slap" data-a="tap" ${V.can.tap?'':'disabled'}>${V.locked?'استعجلت!':'طق!'}</button><div class="sum31">كروتك <b class="k">${V.p[V.me].got}</b> باقي <b class="k">${V.deckN}</b></div>`}});
}
function tableD(){
  const can=V.can;let [ev,todo]=waitFor();if(can.open){todo=can.two?'افتح الثاني':'افتح كرت';ev=can.two?'وين اللي مثله؟':ev}
  return `<div class="mem" style="--r:${V.grid.length/6}"><div class="ppl">${V.p.map((x,i)=>`<div class="${V.turn===i?'on':''} ${x.away?'gone':''}" data-s="${i}" style="--p:${COL[i]}">${pill(i)}<b>${x.got}</b>${i===V.me?'':mark(i)}</div>`).join('')}</div>
  <div class="grid6">${V.grid.map((c,i)=>c.by>=0&&!c.up?`<span class="c took" style="--p:${COL[c.by]}">${face(c).replace(/^<span[^>]*>|<\/span>$/g,'')}</span>`:face(c,{a:can.open&&!c.r?'open':'',i,cls:c.up?i===V.top1?'up1 flip':'up1':'',al:`كرت ${i+1}`})).join('')}</div>
  <div class="say2" aria-live="polite">${badge(V.turn)}<div>${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div>${micBtn()}</div></div>`;
}
function tableG(){
  const can=V.can,me=V.p[V.me],pick=can.ask&&U.m==='ask'?me.cards.find(c=>c.id===U.sel):null;
  const h=fan(me.cards,can.ask?'want':'',pick?new Set(me.cards.filter(c=>c.r===pick.r).map(c=>c.id)):null);let [ev,todo]=waitFor();
  if(can.ask){[ev]=line();todo=pick?`من تطلب ${pick.r}؟`:'اضغط الكرت اللي تبي مثله'}
  const who=pick?`<div class="askw">${can.targets.map(i=>`<button data-a="askp" data-i="${i}" style="--p:${COL[i]}">${esc(V.p[i].n)}</button>`).join('')}</div>`:'';
  return frame({from:-1,ev,todo,acts:who,mid:`<div class="pileg">${V.deckN?'<span class="c back stack" id="deck"></span>':''}<small>${V.deckN?`باقي ${V.deckN}`:'الكومة خلصت'}</small></div>`,
    hand:{h:h.h+34+(pick?Math.ceil(can.targets.length/3)*52:0),html:`${h.html}<div class="sum31">مجموعاتك <b class="k">${me.books}</b></div>`}});
}
// الألعاب اللي يفوز فيها الأعلى
const HI=k=>'cdqg'.includes(k);
function resultsH(){
  const n={c:5,d:3,q:3,g:3}[V.kind],o=[...V.p].sort((a,b)=>b.sum-a.sum),mt=Math.max(...V.p.map(x=>x.tot)),best=V.p.filter(x=>x.tot===mt),nm=l=>l.map(x=>esc(x.n)).join(' و'),good=o.filter(x=>x.sum===o[0].sum);
  const w=l=>l.length>1?`تعادل: ${nm(l)}`:nm(l),what={c:'أكلة',d:'زوج',q:'كرت',g:'مجموعة'}[V.kind];
  return [V.over?w(best)+(best.length>1?'':' فاز بالقيم!'):w(good)+(good.length>1?'':` فاز بالجولة ${V.round}`),V.over?`أعلى مجموع: ${mt}`:`الجولة ${V.round} من ${n}، والأعلى في النهاية يفوز`,
    o.map(x=>`<div class="res ${good.includes(x)?'win':''}"><div><strong>${pill(V.p.indexOf(x))}</strong><b class="n">${x.sum} <small>${what}</small></b></div></div>`).join('')];
}
Object.assign(RULES,{
g:`<h2>قوانين عندك؟</h2>
<p><b>الهدف:</b> تجمع أكثر مجموعات، والمجموعة أربع كروت بنفس الرقم.</p>
<p><b>دورك:</b> اضغط كرت من كروتك، واختر لاعب تطلب منه نفس الرقم. إذا عنده يعطيك كل اللي معه منه، وتلعب مرة ثانية.</p>
<p><b>ما عنده؟</b> تسحب كرت من الكومة. إذا طلع نفس الرقم اللي طلبته تلعب مرة ثانية، وإذا لا يروح دورك.</p>
<p><b>احفظ:</b> اسمع طلبات الباقين، وتعرف وين الكروت.</p>
<p><b>العدد:</b> من 2 إلى 10. لين 3 لاعبين لكل واحد 7 كروت، وأكثر 5.</p>
<p><b>القيم:</b> 3 جولات، والأعلى يفوز. <b>الوقت:</b> 20 ثانية لكل دور.</p>`,
c:`<h2>قوانين الحكم</h2>
<p><b>الهدف:</b> تاخذ أكثر عدد من الأكلات.</p>
<p><b>الحكم:</b> السبيت ♠ حكم ثابت في كل الجولات، ويغلب أي شكل ثاني.</p>
<p><b>اللعب:</b> كل واحد يرمي كرت. لازم ترمي نفس شكل أول كرت، وإذا ما عندك ارمِ أي كرت أو ارمِ حكم.</p>
<p><b>من ياخذ الأكلة؟</b> أعلى كرت من شكل أول كرت. وإذا انرمى حكم، أعلى حكم ياخذها. الترتيب: A ثم K ثم Q ثم J ثم 10 ونازل. واللي ياخذها يبدأ اللي بعدها.</p>
<p><b>النقاط:</b> كل أكلة بنقطة. القيم 5 جولات، والأعلى يفوز.</p>
<p><b>العدد:</b> من 2 إلى 10. <b>الوقت:</b> 20 ثانية لكل دور.</p>`,
n:`<h2>قوانين السبعات</h2>
<p><b>الهدف:</b> أول واحد تخلص كروته يفوز بالجولة.</p>
<p><b>البداية:</b> تتوزع كل الكروت، ويبدأ اللي معه 7♥.</p>
<p><b>دورك:</b> حط سبعة تفتح شكل جديد، أو كمّل على شكل مفتوح بالترتيب: طالع 8 ثم 9 لين K، أو نازل 6 ثم 5 لين A.</p>
<p><b>باس:</b> إذا ما عندك شي ينحط يروح دورك بروحه. وإذا عندك لازم تحط.</p>
<p><b>خبث:</b> إذا معك كرت غيرك ينتظره، أخّره على قد ما تقدر!</p>
<p><b>النقاط:</b> كل كرت يبقى عندك بنقطة. إذا وصل لاعب ${KINDS.n.goal} ينتهي القيم، والأقل يفوز.</p>
<p><b>العدد:</b> من 3 إلى 10. <b>الوقت:</b> 20 ثانية لكل دور.</p>`,
d:`<h2>قوانين الذاكرة</h2>
<p><b>الهدف:</b> تجمع أكثر أزواج.</p>
<p><b>دورك:</b> افتح كرتين. إذا كانوا نفس الرقم ونفس اللون تاخذهم وتلعب مرة ثانية. وإذا لا، يتغطون ويروح دورك.</p>
<p><b>احفظ:</b> أي كرت ينفتح يشوفه الكل، فاحفظ مكانه.</p>
<p><b>العدد:</b> من 2 إلى 10. لين 4 لاعبين 24 كرت، وأكثر 36 كرت.</p>
<p><b>القيم:</b> 3 جولات، والأعلى يفوز. <b>الوقت:</b> 20 ثانية.</p>`,
q:`<h2>قوانين طق</h2>
<p><b>الهدف:</b> تجمع أكثر كروت بسرعة إصبعك.</p>
<p><b>اللعب:</b> ما فيها دور. الكروت تنكشف في النص وحدة ورا الثانية.</p>
<p><b>طق!</b> أول ما يتشابه رقم آخر كرتين، اضغط الزر. الأسرع ياخذ الكومة كلها.</p>
<p><b>لا تستعجل:</b> إذا طقيت وهم مو متشابهين يروح عليك كرتين، وتنتظر الكرت اللي بعده.</p>
<p><b>القيم:</b> 3 جولات، والأعلى يفوز. <b>العدد:</b> من 2 إلى 10.</p>`});
