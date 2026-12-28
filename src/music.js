/* ---------- الموسيقى: لحن أصلي يتولد في الجوال (بدون ملفات)، هادي في القوائم ومع إيقاع خفيف على الطاولة ---------- */
const MEL=[ // مقام حجاز على ري. كل سطر ثمان خانات، و0 سكتة (أرقام ميدي)
  [62,0,63,66,67,0,66,63],[62,0,0,57,62,0,0,0],[66,0,67,69,70,0,69,67],[69,0,66,0,67,0,0,0],
  [74,0,72,70,69,0,70,69],[67,0,66,67,69,0,0,0],[70,69,67,66,63,0,66,63],[62,0,0,0,62,0,0,0]],
  BASS=[38,38,43,38,46,43,39,38];
const hz=n=>440*2**((n-69)/12);
function tone(ac,out,type,f,t,vol,len){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(out);o.start(t);o.stop(t+len+.05);return o;
}
function beat(ac,out,i,t,table){ // خانة وحدة (نص نبضة)
  const bar=Math.floor(i/8)%MEL.length,s=i%8,n=MEL[bar][s];
  if(n){tone(ac,out,'triangle',hz(n),t,.22,.6);tone(ac,out,'sine',hz(n+12),t,.05,.3)}
  if(s===0||s===4)tone(ac,out,'sine',hz(BASS[bar]+(s?7:0)),t,.2,1.1);
  if(!table)return;
  if(s===0||s===4){const o=tone(ac,out,'sine',130,t,.3,.2);o.frequency.exponentialRampToValueAtTime(55,t+.15)} // دُم
  if(s===2||s===3||s===6)tone(ac,out,'square',s===3?900:1150,t,.022,.05); // تَك
}
