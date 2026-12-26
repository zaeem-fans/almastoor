/* ---------- شاشات توقّع والباصرة ---------- */
const eatN=n=>n===0?'ولا أكلة':n===1?'أكلة':n===2?'أكلتين':`${n} أكلات`;
const floorRow=(l,f)=>`<div class="floor n${l.length>10?3:l.length>8?2:l.length>3?1:0}">${l.map(f).join('')}</div>`;
function tableH(){
  const can=V.can,me=V.p[V.me],t=V.trump,ok=can.play?can.ids:null;let [ev,todo]=V.ev.split('|'),acts='';
  const mine=`<div class="sum31 ${'hd'.includes(t.s)?'r':''}">الحكم <b>${sName[t.s]}</b>${me.bid>=0?` توقعك <b class="k">${me.bid}</b> معك <b class="k">${me.won}</b>`:''}</div>`;
  const h=fan(me.cards,can.play?'play':'',null,ok);
  if(can.bid){ev=`الحكم ${sName[t.s]}. قدامك ${eatN(V.size)}`;todo='كم أكلة بتاخذ؟';acts=`<div class="bids">${Array.from({length:V.size+1},(_,i)=>`<button data-a="bid" data-i="${i}">${i}</button>`).join('')}</div>`}
  else if(can.play){ev=V.ev.replace('|',' ');const l=V.under[0];todo=l&&V.can.ids.length<me.cards.length?`لازم ترمي ${sName[l.s]}`:'اضغط كرت ترميه'}
  else if(V.phase==='bot'||V.phase==='turn'){ev=V.ev.replace('|',' ');todo=V.bidding?`§${V.turn}§ يفكر كم ياخذ`:`دور §${V.turn}§`}
  if(!todo){todo=ev;ev=''}
  const mid=V.under.length?floorRow(V.under,c=>`<span class="own ${c.seat===V.best?'win':''}" style="--p:${COL[c.seat]}">${face(c,{z:'d'})}</span>`):`<div class="trump"><small>الحكم</small>${face({...t,id:0})}</div>`;
  return frame({from:-1,ev,todo,acts,mid,hand:{h:h.h+34,html:h.html+mine}});
}
function tableB(){
  const can=V.can,me=V.p[V.me],h=fan(me.cards,can.play?'play':'',can.play?new Set(can.hit):null,null,true);let [ev,todo]=V.ev.split('|');
  if(can.play){ev=V.ev.replace('|',' ');todo=can.hit.length?'اضغط كرت، والمرفوع ياخذ':'ما شي ينأخذ، ارمِ كرت'}
  else if(V.phase==='bot'||V.phase==='turn'){ev=V.ev.replace('|',' ');todo=`دور §${V.turn}§`}
  if(!todo){todo=ev;ev=''}
  return frame({from:-1,ev,todo,acts:'',mid:V.under.length?floorRow(V.under,c=>`<span class="own ${V.take.includes(c.id)?'win':''}" style="--p:transparent">${face(c,{z:'d'})}</span>`):'<div class="empty">الأرض فاضية</div>',
    hand:{h:h.h+34,html:`${h.html}<div class="sum31">أخذت <b class="k">${me.got}</b> كرت${me.bas?` باصرة <b class="k">${me.bas}</b>`:''}</div>`}});
}
// اللعبتين اللي يفوز فيها الأعلى
function resultsH(){
  const h=V.kind==='h',o=[...V.p].sort((a,b)=>b.sum-a.sum),mt=Math.max(...V.p.map(x=>x.tot)),best=V.p.filter(x=>x.tot===mt),nm=l=>l.map(x=>esc(x.n)).join(' و');
  const good=h?V.p.filter(x=>x.bid===x.won):o.filter(x=>x.sum===o[0].sum);
  return [V.over?(best.length>1?`تعادل: ${nm(best)}`:`${nm(best)} فاز بالقيم!`):h?(good.length?`${nm(good)} ${good.length>1?'صابوا':'صاب'} التوقع`:'ما أحد صاب التوقع'):good.length>1?`تعادل: ${nm(good)}`:`${nm(good)} فاز بالجولة ${V.round}`,
    V.over?`أعلى مجموع: ${mt}`:h?`الجولة ${V.round} من 5. الأعلى في النهاية يفوز`:`أول واحد يوصل ${KINDS.b.goal} يفوز بالقيم`,
    o.map(x=>`<div class="res ${good.includes(x)?'win':''}"><div><strong>${pill(V.p.indexOf(x))}</strong><b class="n">${x.sum}</b></div><p>${h?`توقّع ${eatN(x.bid)}، وأخذ ${eatN(x.won)}`:[`${x.got} كرت${x.most?' (الأكثر: 30)':''}`,x.bas?`باصرة × ${x.bas} (${x.bas*10})`:'',x.pts?`كروت النقاط: ${x.pts}`:''].filter(Boolean).join('، ')}</p></div>`).join('')];
}
const HI=k=>k==='h'||k==='b';
Object.assign(RULES,{
h:`<h2>قوانين توقّع</h2>
<p><b>الهدف:</b> تقول قبل اللعب كم أكلة بتاخذ، وتصيب الرقم بالضبط.</p>
<p><b>الحكم:</b> ينكشف كرت أول الجولة، وشكله هو الحكم. الحكم يغلب أي شكل ثاني.</p>
<p><b>التوقع:</b> كل واحد يشوف كروته ويقول كم أكلة بياخذ، من صفر وطالع.</p>
<p><b>اللعب:</b> كل واحد يرمي كرت. لازم ترمي نفس شكل أول كرت، وإذا ما عندك ارمِ اللي تبيه.</p>
<p><b>من ياخذ الأكلة؟</b> أعلى كرت من شكل أول كرت، إلا إذا انرمى حكم فأعلى حكم ياخذها. الترتيب من الأعلى: A ثم K ثم Q ثم J ثم 10 ونازل. واللي ياخذها يبدأ اللي بعدها.</p>
<p><b>النقاط:</b> إذا صبت التوقع تاخذ 10 زائد توقعك. مثلاً توقعت 2 وأخذت 2، لك 12. وإذا ما صبت، صفر.</p>
<p><b>القيم:</b> 5 جولات، وكل جولة يزيد كرت. أعلى مجموع يفوز.</p>
<p><b>العدد:</b> من 2 إلى 10. <b>الوقت:</b> 20 ثانية لكل دور.</p>`,
b:`<h2>قوانين الباصرة</h2>
<p><b>الهدف:</b> تاخذ أكثر كروت من الأرض وتجمع نقاط.</p>
<p><b>دورك:</b> ارمِ كرت من كروتك. إذا كان ياخذ شي من الأرض تاخذه، وإذا لا يبقى على الأرض. الكروت المرفوعة عندك هي اللي تاخذ.</p>
<p><b>وش ياخذ؟</b> نفس الرقم، أو كروت مجموعها يساوي كرتك. مثلاً 9 تاخذ 9، وتاخذ 4 و5. والـA بواحد. الـK والـQ ياخذون مثلهم بس.</p>
<p><b>J و 7♦:</b> ياخذون كل اللي على الأرض.</p>
<p><b>باصرة!</b> إذا أخذت كل اللي على الأرض بكرت عادي، لك 10 نقاط.</p>
<p><b>التوزيع:</b> 4 كروت لكل لاعب، وإذا خلصت توزّع 4 ثانية لين تخلص الشدّة. اللي يبقى على الأرض لآخر واحد أخذ.</p>
<p><b>النقاط:</b> الأكثر كروت 30 (إذا تعادلوا ما أحد ياخذها)، وكل A أو J نقطة، و2♣ نقطتين، و10♦ ثلاث.</p>
<p><b>نهاية القيم:</b> إذا وصل أحد ${KINDS.b.goal}، والأعلى يفوز.</p>
<p><b>العدد:</b> من 2 إلى 10، وإذا زدتوا عن 4 تنلعب بشدّتين. <b>الوقت:</b> 20 ثانية لكل دور.</p>`});
