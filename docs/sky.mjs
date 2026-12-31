// Project bright knots in the disc, with orbital speeds proportional to r^(-3/2).
// The screen mapping approximates light bending near a Schwarzschild black hole.
export function makeSky(){
  const stars=document.querySelector('#stars'), orbit=document.querySelector('#orbit')
  const s=stars.getContext('2d'), ctx=orbit.getContext('2d')
  let seed=21771, last=-1000
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const sparks=Array.from({length:1250},()=>({
    theta:random()*Math.PI*2,r:6+random()**1.4*25,height:(random()-.5)**3*1.1,
    size:.28+.84*random()**4,opacity:.08+random()**2*.88
  }))
  function resize(){
    const w=stars.clientWidth,h=stars.clientHeight,d=Math.min(devicePixelRatio,2)
    stars.width=Math.round(w*d);stars.height=Math.round(h*d)
    s.scale(d,d)
    seed=612777
    const count=Math.floor(w*h/690)
    for(let i=0;i<count;i++){
      const x=w*random(), y=h*random(), r=.18+random()**6*.84
      s.fillStyle=random()>.66?'#ffcdab':'#c6d9fc'
      s.globalAlpha=.16+random()**3*.72
      s.beginPath();s.arc(x,y,r,0,Math.PI*2);s.fill()
      if(r>.94){
        s.globalAlpha*=.25
        s.fillRect(x-2.7,y-.25,5.4,.5);s.fillRect(x-.25,y-2.7,.5,5.4)
      }
    }
    const scale=Math.min(d,2100/orbit.clientWidth)
    orbit.width=Math.round(orbit.clientWidth*scale);orbit.height=Math.round(orbit.clientHeight*scale)
    ctx.translate(orbit.width/2,orbit.height/2)
    ctx.scale(scale,scale);ctx.rotate(-.32)
    last=-1000
  }
  function draw(time){
    if(time-last<.039)return
    last=time
    const unit=orbit.clientWidth/12
    ctx.clearRect(-8*unit,-8*unit,16*unit,16*unit)
    ctx.lineCap='round'
    for(const p of sparks){
      const theta=p.theta+(time*.36)*(9/p.r)**1.5
      const x=Math.cos(theta),y=Math.sin(theta),cosine=y*.994
      const dy=-.111*y+p.height
      const f=unit*p.r*Math.sqrt((1-cosine)*(1+cosine+2/p.r*(1-cosine))/(x*x+dy*dy)/27)
      const u=x*f,v=dy*f
      if(Math.abs(u)>unit*4.8||Math.abs(v)>unit*3.1)continue
      const a=p.opacity*Math.min(1,Math.max(0,4.8-Math.abs(u)/unit))*(.72+.28*Math.sin(time*1.8+p.r*6))
      ctx.globalAlpha=a
      ctx.fillStyle=p.r>12?'#ffa062':'#fff0d6'
      ctx.beginPath();ctx.arc(u,-v,p.size,0,Math.PI*2);ctx.fill()
      if(p.size>.88){
        ctx.globalAlpha=a*.2
        ctx.beginPath();ctx.arc(u,-v,p.size*2.7,0,Math.PI*2);ctx.fill()
      }
    }
    const spot=ctx.createRadialGradient(-unit*1.1,unit*.12,0,-unit*1.1,unit*.12,unit*.95)
    spot.addColorStop(0,'#ffb879');spot.addColorStop(.24,'#ff875549');spot.addColorStop(1,'#ff744000')
    ctx.globalAlpha=.64+Math.sin(time*1.7)*.18
    ctx.fillStyle=spot;ctx.fillRect(-2.1*unit,-unit,2*unit,2.1*unit)
  }
  resize()
  return {resize,draw}
}
