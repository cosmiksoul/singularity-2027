// Render a background plate in linear light. Node + ffmpeg, no input imagery.
// Units are GM/c², with the critical impact parameter rendered at one screen radius.
import {spawnSync} from "node:child_process";
const {abs, sqrt, cos, sin, atan2, PI, log, exp, pow, max, min, floor, hypot} = Math;
const R = Number(process.argv[2] || 240), W = R*12, H = R*8;
const destination = process.argv[3] || 'docs/assets/disk.webp';
const clamp = t=>max(0,min(1,t));
const mix = (a,b,f) => a+(b-a)*f;
const smooth = a => a*a*(3-2*a);
const ramp = (a,b,x)=>smooth(clamp((x-a)/(b-a)));
const sq = x=>x*x;
let seed=83171;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const tex=Float32Array.from({length:1024*1024},rand);
function noise(x,y) {
  let i=floor(x), j=floor(y);
  let u=smooth(x-i),v=smooth(y-j);
  let a=(j&1023)*1024, b=((j+1)&1023)*1024;
  let p=i&1023,q=(i+1)&1023;
  return mix(mix(tex[a+p],tex[a+q],u),mix(tex[b+p],tex[b+q],u),v);
}
function turb(x,y,layers=6) {
  let k=1,f=0,w=0;
  for(let t=0;t<layers;t++){
    f+=k*noise(x,y);
    w+=k; k*=.68;
    let a=x*1.93+y*.73+38.5; y=y*1.93-x*.73; x=a;
  }
  return f/w;
}
// Precompute null geodesics on a polar grid. u = 1/r,
// d²u/dφ² = 3u² - u. Stop on escape or at the event horizon.
const N=400, steps=3*N+3,stride=3500;
const table = new Float32Array((8*stride+2)*steps);
for(let i=1;i<=8*stride+1;i++){
  const h=PI/N;
  let du=h*stride/(i*sqrt(27)),u=0;
  for(let j=1;j<steps;j++){
    u+=du;
    if(u<0 || u>.5) break;
    table[i*steps+j]=u;
    du+=h*h*(3*u*u-u);
  }
}
function inverseRadius(b,phi){
  let i=floor(b),j=floor(phi),a=i*steps+j;
  return mix(mix(table[a],table[a+1],phi-j),mix(table[a+steps],table[a+steps+1],phi-j),b-i)
}
const angle=.32, inc=.111, ca=cos(angle),sa=sin(angle),ci=cos(inc),si=sin(inc);
const raw=new Float32Array(W*H),heat=new Float32Array(W*H),cloud=new Float32Array(W*H);
for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
  let px=(i+.5-W/2)/R,py=(H/2-j-.5)/R, x=px*ca+py*sa, y=py*ca-px*sa;
  const b=hypot(x,y), dx=x/b, dy=y/b;
  const phi=atan2(si,-dy*ci),theta=atan2(cos(phi),dx*sin(phi));
  let light=0, hot=0, opacity=1;
  for(let t=0;t<3;t++){
    let u=inverseRadius(b*stride,(phi/PI+t)*N);
    if(u<.009 || u>.235) continue;
    const r=1/u, a=theta+t*PI, logR=log(r);
    const bend=.039*(turb(r*.81,3.8*a)-.5);
    const l=logR+bend;
    const knots=turb(l*8,a*2-l*6);
    const waves=turb(l*37+knots*2.7,a*3.1-l*49,5);
    const streaks=turb(l*131+waves*1.4,a*5-l*95,4);
    const fine=turb(l*450+knots*7,a*24-l*211,3);
    const rings=noise(l*71+5*knots,a*1.2);
    const grain=(rand()-.5)*.24;
    const matter=exp((knots-.5)*2+(waves-.5)*3+(streaks-.5)*2.65+(fine-.5)*1.85+1.2*(rings-.5)+grain);
    const doppler=1/(1+.87*ci*x*sqrt(27*u*u*u));
    const edge=ramp(4.35,5.65,r)*ramp(78,29,r);
    const energy=edge*pow(5.8*u,3.02)*pow(doppler,1.87);
    const intensity=energy*matter*(t?1.12:1)*opacity;
    hot+=intensity*min(1.6,doppler*pow(7*u,.7));
    light+=intensity;
    opacity*=1-.88*edge;
  }
  const h=abs(b-.997);
  light+=.55*exp(-h*90)+3*exp(-h*445)+.022*exp(-h*12);
  const clouds=turb(px*.97+26.2,py*1.86+22.17,8);
  const mist=turb(x*1.4+5,y*4+clouds*3,8);
  const gas=pow(max(0,(clouds*.65+mist*.35)-.24),3)*exp(-abs(y)*1.1-b*.23);
  cloud[k]=gas*ramp(.96,1.9,b);
  raw[k]=light;
  heat[k]=hot/(light+.001);
}
function blur(arr,rad){
  const out=new Float32Array(W*H);
  let line=new Float32Array(W*H);
  const div=1/(rad*2+1);
  for(let j=0;j<H;j++){
    const offset=j*W;
    let sum=0;
    for(let i=-rad;i<W;i++){
      if(i+rad<W)sum+=arr[offset+i+rad];
      if(i>rad)sum-=arr[offset+i-rad-1];
      if(i>=0)line[offset+i]=sum*div;
    }
  }
  for(let i=0;i<W;i++){
    let sum=0;
    for(let j=-rad;j<H;j++){
      if(j+rad<H)sum+=line[(j+rad)*W+i];
      if(j>rad)sum-=line[(j-rad-1)*W+i];
      if(j>=0)out[j*W+i]=sum*div;
    }
  }
  return out;
}
const bloom=new Float32Array(W*H);
let prev=raw;
for(let [sigma,amount] of [[.008,.2],[.032,.22],[.1,.24],[.24,.19],[.48,.14],[.95,.11],[1.65,.07]]){
  const radius=max(1,Math.round(sigma*R));
  prev=blur(blur(prev,radius),radius);
  for(let i=0;i<W*H;i++)bloom[i]+=prev[i]*amount;
}
const picture=Buffer.alloc(W*H*3);
for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
  let px=(i+.5-W/2)/R,py=(H/2-j-.5)/R, x=px*ca+py*sa, y=py*ca-px*sa;
  const b=hypot(x,y), l=raw[k], gl=bloom[k]*.56*(.025+.975*ramp(.76,1.05,b)), fog=cloud[k];
  const hot=heat[k];
  const grain=(rand()+rand()-1)*(2.4+min(11,gl*60));
  const mask=ramp(6,4.4,abs(px))*ramp(4,3,abs(py));
  function color(light){return Math.round(mask*max(0,min(255,255*pow(1-exp(-light),.69)+grain)))}
  picture[k*3]=color(2.76*l+3.65*gl+1.2*fog);
  picture[k*3+1]=color((.64+.47*hot)*l+.99*gl+.62*fog);
  picture[k*3+2]=color((.22+.46*hot)*l+.49*gl+.6*fog);
}
const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',W+'x'+H,'-i','pipe:0','-frames:v','1','-quality','94',destination],{input:picture});
if(result.status!==0)throw new Error(result.stderr?.toString()||String(result.error));
console.log(destination,W,H);
