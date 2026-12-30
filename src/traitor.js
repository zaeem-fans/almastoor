/* ---------- لعبة الخاين: المهام والاجتماع والتصويت ---------- */
const kIcon=(r,c)=>`<svg viewBox="-36 -40 72 80" aria-hidden="true">${r==='x'?`<path d="M-6-34Q14-8 8 14H-4Q4-8-6-34Z" fill="${c}"/><rect x="-14" y="14" width="30" height="7" rx="3" fill="${c}"/><rect x="-3" y="21" width="9" height="16" rx="3" fill="${c}"/>`:r==='d'?`<circle cx="-6" cy="-8" r="23" fill="none" stroke="${c}" stroke-width="7"/><path d="M11 9L29 30" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cx="-6" cy="-8" r="6" fill="${c}"/>`:r==='g'?`<path d="M0-34L28-23Q28 20 0 36Q-28 20-28-23Z" fill="${c}"/>`:r==='0'?`<path d="M-24-24L24 24M24-24L-24 24" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`:`<path d="M0-34L28-23Q28 20 0 36Q-28 20-28-23Z" fill="none" stroke="${c}" stroke-width="6"/><path d="M-12 0L-3 10L14-10" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`}</svg>`;
const kCard=(r,name,cls='')=>`<span class="kc ${r==='x'||r==='0'?'bad':''} ${cls}">${kIcon(r,r==='x'||r==='0'?'#e8364f':'#f3d072')}<b>${name}</b></span>`;
let kSel=-9,kHide=false,kt=null,kStage='';
/* المهام: لكل لاعب مهمة، وتتغير كل جولة */
const KTASK=['صيد اللولو','رتّب الأرقام','احفظ الترتيب','صب القهوة','شب الضو','طلّع المختلف','دوّر الأزواج','تركيب الأسلاك'],KWIRE=['#e8364f','#ffc02e','#4fd8d0','#b9e34f'],KODD=[['🌴','🌵'],['🐪','🐫'],['☕','🍵'],['🌙','⭐'],['⛵','🚤']],KSYM=['🌴','🐪','☕','⛵'];
const kShuf=n=>shuf([...Array(n).keys()]);
function kNew(key){
  const t=(V.night+V.me)%KTASK.length;kt={key,t,n:0,msg:'',done:false};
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
  if(V.can.fail)return render();
  act({a:'kp',v:1});
}
const tActs={
  ktap(i){
    if(!kt||kt.done||V.phase!=='mission')return;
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
    render();
  },
  kpick(i){kSel=i;render()},
  kgo(v){kSel=-9;act({a:'kp',v})},
  khide(){kHide=!kHide;render()}
};
function tableT(){
  const me=V.p[V.me],ph=V.phase,can=V.can,stage=`${R?.code||''}-${V.round}-${V.night}-${ph}`;
  if(stage!==kStage){kStage=stage;kSel=-9;if(ph==='mission')kNew(stage);else snd('turn')}
  if(ph==='mission'&&(!kt||kt.key!==stage))kNew(stage);
  const pick=can.pick&&ph!=='mission',[ev,sub]=V.ev.split('|');
  const who=V.p.map((x,i)=>{const ok=pick&&can.ids.includes(i),tag=ok?'button':'div',seen=V.seen[i];
    return `<${tag} class="kp ${x.dead?'dead':''} ${x.away?'gone':''} ${kSel===i?'sel':''} ${ok?'pick':''} ${V.out===i?'out':''}" data-s="${i}" style="--p:${COL[i]}" ${ok?`data-a="kpick" data-i="${i}"`:''}>${pill(i)}<small>${x.role?KROLE[x.role]:seen===true?'خاين!':seen===false?'بريء':x.dead?'طلع':x.done?'✓ خلّص':i===V.me?'أنت':'&nbsp;'}</small></${tag}>`}).join('');
  let mid=`<h2>${rich(ev)}</h2>${sub?`<p>${rich(sub)}</p>`:''}`,acts='';
  if(ph==='night'){
    if(pick){const what={x:'اختر مين تطلّعه الليلة',d:'اختر مين تشيك عليه',g:'اختر مين تحميه الليلة'}[me.role];mid+=`<p class="do">${what}</p>`;acts=`<button class="go" data-a="kgo" data-i="${kSel}" ${kSel<0?'disabled':''}>${kSel<0?'اختر لاعب':'أكّد على '+esc(V.p[kSel].n)}</button>`}
    else mid+=`<p>${me.dead?'أنت طلعت، تفرّج ولا تتكلم':me.role==='d'&&V.mine!=null?`نتيجة الفحص: ${esc(V.p[V.mine].n)} ${V.seen[V.mine]?'هو الخاين!':'بريء'}`:'ننتظر اللي عندهم دور بالليل...'}</p>`;
  }
  if(ph==='mission'){
    if(can.pick&&!kt.done)mid=kTaskHtml();
    else if(can.pick&&can.fail){mid=`<h2>خلّصت المهمة</h2><p class="do">وش تحط عليها؟ محد بيعرف إنه منك</p>`;acts=`<button class="go" data-a="kgo" data-i="1">شغل ✓</button><button class="liar" data-a="kgo" data-i="0">تخريب ✖</button>`}
    else mid=`<h2>${me.dead?'أنت طلعت من القيم':'ننتظر الباقين يخلصون مهامهم'}</h2>${V.mine!=null&&me.role==='x'&&!can.fail?'<p>خلصت مهمتك</p>':''}`;
  }
  if(ph==='reveal'&&V.cards)mid+=`<div class="kcards">${V.cards.map(c=>kCard(c?'w':'0',c?'شغل':'تخريب')).join('')}</div>`;
  if(ph==='vote'){
    if(pick){mid+=`<p class="do">اضغط على اللي تشك فيه، وأكّد</p>`;acts=`<button class="go" data-a="kgo" data-i="${kSel}" ${kSel<0?'disabled':''}>${kSel<0?'اختر لاعب':'صوّت على '+esc(V.p[kSel].n)}</button><button data-a="kgo" data-i="-1">تخطّي</button>`}
    else mid+=`<p>${me.dead?'أنت طلعت، تفرّج ولا تتكلم':'صوتك وصل، ننتظر الباقين'}</p>`;
  }
  if(ph==='result'&&V.votes)mid+=`<ul class="kvotes">${Object.entries(V.votes).map(([a,b])=>`<li>${pill(+a)} ← ${b<0?'تخطّى':pill(b)}</li>`).join('')}</ul>`;
  const role=kHide?`<button class="kme hid" data-a="khide"><b>كرتك مخفي، اضغط تشوفه</b></button>`:`<button class="kme ${me.role==='x'?'bad':''}" data-a="khide">${kIcon(me.role,me.role==='x'?'#e8364f':'#f3d072')}<b>أنت ${KROLE[me.role]}</b><small>اضغط للإخفاء</small></button>`;
  return `<div class="kh"><div class="khead"><span>مهام ناجحة <b>${V.clean}/${V.win}</b></span><span class="kclk ${V.left<=5?'low':''}"><b id="clk">${V.left}</b><s style="transform:scaleX(${V.left/V.lim})"></s></span><span class="bad">تخريب <b>${V.fail}/${V.lose}</b></span></div>
  <div class="kps">${who}</div><div class="kmid" aria-live="polite">${mid}</div><div class="acts">${acts}</div><div class="kfoot">${role}${micBtn()}</div></div>`;
}
function resultsT(){
  const bad=V.winner===1,boss=G||R?.info?.host;
  return `<h2 class="fin-t">${bad?'الخاين فاز!':'الأوفياء فازوا!'}</h2><p class="fin-s">${V.why}</p>
  <div class="kall">${V.p.map((x,i)=>`<div>${kCard(x.role,KROLE[x.role])}${pill(i)}</div>`).join('')}</div>
  ${R?.info?.wait?.length?`<p class="fin-s">يدخل معكم الجولة الجاية: ${R.info.wait.map(esc).join(' و')}</p>`:''}${micBtn('wide-b')}
  <div class="acts" style="margin:0 0 20px">${boss?`<button class="go" data-a="next">قيم جديد</button><button data-a="${G?'quit':'lobby'}">تغيير اللاعبين</button>`:`<p>ننتظر ${esc(R?.info?.hostName||'صاحب الغرفة')} يبدأ قيم جديد...</p>`}</div>`;
}
RULES.t=`<h2>قوانين الخاين</h2>
<p><b>الأدوار (سرية):</b> خاين واحد (واثنين من 8 لاعبين)، ومحقق، وحارس (من 6 لاعبين)، والباقي أوفياء.</p>
<p><b>الليل:</b> الخاين يختار مين يطلع، والمحقق يشيك على واحد، والحارس يحمي واحد (وما يحمي نفس الشخص مرتين ورا بعض). أول ليلة ما حد يطلع فيها.</p>
<p><b>المهمة:</b> كل واحد يخلّص مهمته: صيد اللولو، ترتيب الأرقام، حفظ الترتيب، صب القهوة، شب الضو، طلّع المختلف، دوّر الأزواج، أو تركيب الأسلاك. بعدها الخاين يقدر يحط «تخريب»، بس مب جولتين ورا بعض. كرت تخريب واحد يخرّب المهمة.</p>
<p><b>الاجتماع:</b> تناقشوا بالمايك وصوّتوا. اللي له أكثر الأصوات يطلع وينكشف كرته. وإذا تعادلت أو الأغلب تخطّى، محد يطلع.</p>
<p><b>اللي يطلع</b> ما يتكلم ولا يصوّت.</p>
<p><b>الأوفياء يفوزون</b> إذا طلعوا الخاين، أو نجحت 5 مهام (4 من 8 لاعبين). <b>الخاين يفوز</b> إذا تخرّبت 3 مهام (4 من 8 لاعبين)، أو صار عدد الخونة مثل عدد الباقين.</p>
<p><b>العدد:</b> من 4 إلى 10.</p>`;
