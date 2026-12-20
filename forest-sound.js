/* 林子卡片里的音（2026-12-20）：碰一下那个音的字，就响那一个音。声音的做法照《十谷》《八泉》：像二胡一弓，隔着水听。
   iPhone 静音键开着时 Web Audio 不响，所以写成 WAV，用 <audio> 放（同《十谷》）。 */
(function(){
const SR=44100;
function bow(buf,notes,gain){let ph=0;const n=buf.length,H=[1,.42,.22,.12,.06,.03],ease=u=>u<=0?0:u>=1?1:.5-.5*Math.cos(Math.PI*u);
  for(let j=0;j<n;j++){const t=j/SR;let k=-1;for(let q=0;q<notes.length;q++)if(t>=notes[q].at)k=q;if(k<0)continue;
    const N=notes[k],dt=t-N.at,stop=N.at+N.dur;if(t>stop)continue;
    const A=N.a||{g:1,br:1,vib:1,gl:.24,acc:0,sw:0},prev=k>0?notes[k-1].f:N.f*.985,base=prev+(N.f-prev)*ease(dt/A.gl);
    const f=base*(1+ease((dt-.5)/.8)*.0045*A.vib/Math.sqrt(Math.max(1,N.f/220))*Math.sin(6.2832*5.2*t));ph+=6.2832*f/SR;
    const u=Math.min(1,dt/Math.max(.4,N.dur));const swell=(k===0||N.solo?ease(dt/(.5+A.sw)):1)*(1+A.acc*Math.exp(-dt/.22))*(.82+.18*Math.sin(Math.PI*Math.min(1,u*1.1)));
    const tail=(k===notes.length-1||N.solo)?Math.min(1,(stop-t)/(N.solo?.6:2.2)):1;
    const r=Math.max(1,N.f/220),soft=Math.pow(r,-.6);let v=0;for(let h=0;h<H.length;h++)v+=H[h]*Math.pow(A.br,h)*Math.pow(r,-1.6*h)*Math.sin(ph*(h+1));
    const g0=k>0&&!N.solo?((notes[k-1].a||{g:1}).g):A.g,gNow=g0+(A.g-g0)*ease(dt/.6);buf[j]+=v*gain*gNow*swell*tail*soft}}
/* 隔着水听：声音先变远（高音被水面和空气吃掉一点），再在湖面上散开，左右两边各自回响，尾巴拖得很长 */
function lp(x,fc){const a=1-Math.exp(-6.2832*fc/SR);let y=0;const o=new Float32Array(x.length);for(let i=0;i<x.length;i++){y+=a*(x[i]-y);o[i]=y}return o}
function hall(x,sp){const o=new Float32Array(x.length),pre=Math.floor(.05*SR),C=[1116,1188,1277,1356,1422,1491,1557,1617],A=[556,441,341,225];
  C.forEach(c=>{const n=c+sp,b=new Float32Array(n);let k=0,z=0;for(let i=0;i<x.length;i++){const y=b[k];z=y*.45+z*.55;b[k]=(i>=pre?x[i-pre]:0)*.015+z*.76;o[i]+=y;k=(k+1)%n}});
  A.forEach(a=>{const n=a+sp,b=new Float32Array(n);let k=0;for(let i=0;i<o.length;i++){const bv=b[k];b[k]=o[i]+bv*.5;o[i]=bv-o[i];k=(k+1)%n}});
  return o}
function far(x){const d=lp(lp(x,2000),2000),L=hall(d,0),R=hall(d,23);
  const l=new Float32Array(x.length),r=new Float32Array(x.length);for(let i=0;i<x.length;i++){l[i]=d[i]*.6+L[i]*.8;r[i]=d[i]*.6+R[i]*.8}
  let m=0;for(let i=0;i<x.length;i++)m=Math.max(m,Math.abs(l[i]),Math.abs(r[i]));const k=m>0?.8/m:1;for(let i=0;i<x.length;i++){l[i]*=k;r[i]*=k}return[l,r]}
function wav([L,R]){const n=L.length,b=new ArrayBuffer(44+n*4),d=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)d.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');d.setUint32(4,36+n*4,true);w(8,'WAVE');w(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,2,true);
  d.setUint32(24,SR,true);d.setUint32(28,SR*4,true);d.setUint16(32,4,true);d.setUint16(34,16,true);w(36,'data');d.setUint32(40,n*4,true);
  for(let i=0;i<n;i++){d.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32000,true);d.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32000,true)}
  return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}

const TF={'宮':196,'商':220,'角':246.94,'徵':293.66,'羽':164.81},SND={};
window.forestNote=function(t){const fs=(t||'').split(/[、\s]+/).map(x=>TF[x]).filter(Boolean);if(!fs.length)return 0;
  let a=SND[t];if(!a){const b=new Float32Array(Math.ceil(6*SR));fs.forEach(f=>bow(b,[{at:0,dur:2.9,f,solo:1}],.07/Math.sqrt(fs.length)));a=SND[t]=new Audio(wav(far(b)))}
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  try{a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}return 1};
})();
