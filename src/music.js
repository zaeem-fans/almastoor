/* ---------- الموسيقى: لحن أصلي هادي بإيقاع سوينغ بطيء (جلسة ورق)، يتولد في الجوال بدون ملفات ---------- */
const CH=[[50,[62,65,69,72]],[43,[62,65,67,71]],[48,[64,67,71,74]],[45,[61,64,67,72]]], // لكل مازورة: نوتة الباس والكورد
  MEL=[[0,0,0,0,69,0,72,0],[71,0,67,0,0,0,0,0],[0,0,76,0,74,0,71,0],[72,0,0,0,69,0,0,0],
       [0,0,0,0,0,0,0,0],[0,0,74,71,0,0,67,0],[76,0,0,74,72,0,0,0],[0,0,73,0,69,0,0,0]];
const hz=n=>440*2**((n-69)/12);
function tone(ac,out,f,t,vol,len,att=.02){
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(out);o.start(t);o.stop(t+len+.05);
}
let NZ=null;
function brush(ac,out,t,vol,len){ // فرشاة ناعمة على الطبل
  if(!NZ||NZ.sampleRate!==ac.sampleRate){NZ=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate);const d=NZ.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=NZ;f.type='bandpass';f.frequency.value=3500;f.Q.value=.7;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+len*.3);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+len+.02);
}
function beat(ac,out,i,t,table){ // خانة وحدة (نص نبضة)
  const bar=Math.floor(i/8),s=i%8,[root,ch]=CH[bar%4],n=MEL[bar%8][s];
  if(s===0)for(const x of ch)tone(ac,out,hz(x),t,.045,2.8,.25);
  if(n){tone(ac,out,hz(n),t,.13,1.1);tone(ac,out,hz(n+12),t,.018,.5)} // مثل البيانو الكهربائي
  if(s%2===0)tone(ac,out,hz(root+[0,7,12,7][s/2]-12),t,s%4?.12:.2,.65);
  if(!table)return;
  if(s%2===0)brush(ac,out,t,s%4?.11:.045,.28);
  else if(s===3||s===7)brush(ac,out,t,.05,.1);
}
