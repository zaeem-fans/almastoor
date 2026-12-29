/* ---------- شاشات الحكم والذاكرة ---------- */
const floorRow=(l,f)=>`<div class="floor n${l.length>8?2:l.length>3?1:0}">${l.map(f).join('')}</div>`;
const line=()=>{let [ev,todo]=V.ev.split('|');if(!todo){todo=ev;ev=''}return [ev,todo]};
const waitFor=()=>V.phase==='bot'||V.phase==='turn'?[V.ev.replace('|',' '),`دور §${V.turn}§`]:line();
function tableC(){
  const can=V.can,me=V.p[V.me],h=fan(me.cards,can.play?'play':'',null,can.play?can.ids:null);let [ev,todo]=waitFor();
  if(can.play){const l=V.under[0];todo=l&&can.ids.length<me.cards.length?`لازم ترمي ${sName[l.s]}`:'اضغط كرت ترميه'}
  return frame({from:-1,ev,todo,acts:'',mid:V.under.length?floorRow(V.under,c=>`<span class="own ${c.seat===V.best?'win':''}" style="--p:${COL[c.seat]}">${face(c,{z:'d'})}</span>`):`<div class="trump"><b>${sName.s}</b><small>الحكم ثابت</small></div>`,
    hand:{h:h.h+34,html:`${h.html}<div class="sum31">الحكم <b class="k">${sName.s}</b> أكلاتك <b class="k">${me.won}</b></div>`}});
}
function tableD(){
  const can=V.can;let [ev,todo]=waitFor();if(can.open){todo=can.two?'افتح الثاني':'افتح كرت';ev=can.two?'وين اللي مثله؟':ev}
  return `<div class="mem" style="--r:${V.grid.length/6}"><div class="ppl">${V.p.map((x,i)=>`<div class="${V.turn===i?'on':''} ${x.away?'gone':''}" data-s="${i}" style="--p:${COL[i]}">${pill(i)}<b>${x.got}</b>${i===V.me?'':mark(i)}</div>`).join('')}</div>
  <div class="grid6">${V.grid.map((c,i)=>c.by>=0&&!c.up?`<span class="c took" style="--p:${COL[c.by]}">${face(c).replace(/^<span[^>]*>|<\/span>$/g,'')}</span>`:face(c,{a:can.open&&!c.r?'open':'',i,cls:c.up?i===V.top1?'up1 flip':'up1':'',al:`كرت ${i+1}`})).join('')}</div>
  <div class="say2" aria-live="polite">${badge(V.turn)}<div>${ev?`<small>${rich(ev)}</small>`:''}<b>${rich(todo)}</b></div>${micBtn()}</div></div>`;
}
// الألعاب اللي يفوز فيها الأعلى
const HI=k=>'cdj'.includes(k);
function resultsH(){
  const n=7,o=[...V.p].sort((a,b)=>b.sum-a.sum),mt=Math.max(...V.p.map(x=>x.tot)),best=V.p.filter(x=>x.tot===mt),nm=l=>l.map(x=>esc(x.n)).join(' و'),good=o.filter(x=>x.sum===o[0].sum);
  const w=l=>l.length>1?`تعادل: ${nm(l)}`:nm(l),what={c:'أكلة',d:'زوج'}[V.kind];
  return [V.over?w(best)+(best.length>1?'':' فاز بالقيم!'):w(good)+(good.length>1?'':` فاز بالجولة ${V.round}`),V.over?`أعلى مجموع: ${mt}`:V.round>n?'الجولة الحاسمة':`الجولة ${V.round} من ${n}، والأعلى في النهاية يفوز`,
    o.map(x=>`<div class="res ${good.includes(x)?'win':''}"><div><strong>${pill(V.p.indexOf(x))}</strong><b class="n">${x.sum} <small>${what}</small></b></div></div>`).join('')];
}
Object.assign(RULES,{
c:`<h2>قوانين الحكم</h2>
<p><b>الهدف:</b> تاخذ أكثر عدد من الأكلات.</p>
<p><b>الحكم:</b> السبيت ♠ حكم ثابت في كل الجولات، ويغلب أي شكل ثاني.</p>
<p><b>اللعب:</b> كل واحد يرمي كرت. لازم ترمي نفس شكل أول كرت، وإذا ما عندك ارمِ أي كرت أو ارمِ حكم.</p>
<p><b>من ياخذ الأكلة؟</b> أعلى كرت من شكل أول كرت. وإذا انرمى حكم، أعلى حكم ياخذها. الترتيب: A ثم K ثم Q ثم J ثم 10 ونازل. واللي ياخذها يبدأ اللي بعدها.</p>
<p><b>النقاط:</b> كل أكلة بنقطة. القيم 7 جولات، والأعلى يفوز. وإذا تعادلوا على الأول تنلعب جولة حاسمة.</p>
<p><b>العدد:</b> من 2 إلى 10. <b>الوقت:</b> 20 ثانية لكل دور.</p>`,
d:`<h2>قوانين الذاكرة</h2>
<p><b>الهدف:</b> تجمع أكثر أزواج.</p>
<p><b>دورك:</b> افتح كرتين. إذا كانوا نفس الرقم ونفس اللون تاخذهم وتلعب مرة ثانية. وإذا لا، يتغطون ويروح دورك.</p>
<p><b>احفظ:</b> أي كرت ينفتح يشوفه الكل، فاحفظ مكانه.</p>
<p><b>العدد:</b> من 2 إلى 10. لين 4 لاعبين 24 كرت، وأكثر 36 كرت.</p>
<p><b>القيم:</b> 7 جولات، والأعلى يفوز، وإذا تعادلوا على الأول تنلعب جولة حاسمة. <b>الوقت:</b> 20 ثانية.</p>`});
