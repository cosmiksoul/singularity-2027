import {palette, names, num, duration, growth, forecast, quarters} from './data.mjs'
import {evidenceCharts} from './more-charts.mjs'

const clamp = t=>Math.max(0,Math.min(1,t))
const smooth = t=>clamp(t)**2*(3-2*clamp(t))
const mix = (a,b,t)=>a+(b-a)*t
const tau=2*Math.PI
const [peach,blue,purple,gold,mint,violet]=palette
const ink='#fff9f3', muted='#b0b0bd',grid='#ffffff28'

export function chart(canvas, data) {
  const c=canvas.getContext('2d')
  const [p80,p50,money,git,hours,out]=data.raw
  let W,H,font,extra
  function resize(){
    W=canvas.clientWidth;H=canvas.clientHeight
    const ratio=Math.min(2.5,devicePixelRatio)
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
    c.scale(ratio,ratio)
    font=Math.max(W<300||H<205?11:12.5,Math.min(21, W*.026, H*.055))
    c.lineCap=c.lineJoin='round'
    extra=evidenceCharts({W,H,font,c,text,path,dot,opacity,series,label,smooth,mix,ink,muted,grid},data)
  }
  function text(str,x,y,color=muted,size=font,align='left',weight=450,limit=W){
    c.fillStyle=color;c.font=weight+' '+size+'px Onest, sans-serif'
    c.textAlign=align;c.textBaseline='middle'
    c.fillText(str,x,y,limit)
  }
  function path(points,color,width=1,dash=[]){
    if(points.length<2)return
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([])
  }
  function dot(x,y,color,size=4){
    c.beginPath();c.arc(x,y,size,0,tau)
    c.fillStyle=color;c.shadowColor=color;c.shadowBlur=size*3;c.fill()
    c.shadowBlur=0
    if(size>=3){
      c.beginPath();c.arc(x,y,size*.48,0,tau);c.fillStyle='#fffcf6';c.fill()
    }
  }
  function opacity(a,fn){
    const old=c.globalAlpha
    c.globalAlpha=clamp(a)*old
    if(c.globalAlpha>.001)fn()
    c.globalAlpha=old
  }
  // Animate between observations without inventing intermediate readings.
  function series(points,color,progress=1,{width=2.6,base,dash=false,nodes=false,end=true}={}){
    const q=clamp(progress)*(points.length-1)
    const n=Math.floor(q), a=points[n], b=points[n+1]||a
    const tip=[mix(a[0],b[0],q-n),mix(a[1],b[1],q-n)]
    const pts=points.slice(0,n+1)
    if(q>n)pts.push(tip)
    if(base!==undefined && q>0){
      const top=Math.min(...pts.map(p=>p[1]))
      if(base>top+.1){
        const fill=c.createLinearGradient(0,top,0,base)
        fill.addColorStop(0,color+'36');fill.addColorStop(1,color+'00')
        c.beginPath();c.moveTo(pts[0][0],base)
        pts.forEach(p=>c.lineTo(...p));c.lineTo(tip[0],base)
        c.fillStyle=fill;c.fill()
      }
    }
    c.shadowColor=color+'79';c.shadowBlur=width*3.5
    path(pts,color,width,dash?[width*2.7,width*2.7]:[])
    c.shadowBlur=0
    if(nodes)for(let i=0;i<n;i++)dot(...points[i],color,2)
    if(end)dot(...tip,color,width*1.72)
  }
  function label(x,y,color,name,size=font){
    dot(x+4,y,color,3.8);text(name,x+15,y,ink,size)
  }
  function horizon(t){
    const top=Math.max(H*.21,font*3.35),base=H-font*2.25,x0=font*2.55,x1=W-font*2.55
    const y=v=>base-(base-top)*v/18, x=i=>mix(x0,x1,i/6)
    label(0,font,blue,'Успех в 50% случаев')
    label(W*.51,font,peach,'Успех в 80% случаев')
    for(let i=0;i<=16;i+=4){
      path([[x0,y(i)],[W-4,y(i)]],grid,1,i?[3,5]:[])
      text(i+' ч',0,y(i),muted,font*.9)
    }
    for(const i of [0,2,4,6])text(quarters[i],x(i),H-font*.65,muted,font*.88,'center')
    for(const [track,color,delay] of [[p50,blue,0],[p80,peach,2.1]]){
      const pts=track.map((v,i)=>[x(i),y(v/60)])
      const k=smooth((t-delay)/2.9)
      if(t<delay)continue
      series(pts,color,k,{base,nodes:true})
      const labelX=track===p80 && W<350 ? W-4 : x1-9
      opacity((k-.79)*5,()=>text(duration(track.at(-1)),labelX,pts.at(-1)[1]-font*1.13,color,font*1.23,'right',570))
    }
  }
  function paired(t,pair) {
    const gap=Math.min(H*.12,font*4)
    const rows=pair===2?
      [[money,purple,'Вложения Alphabet',v=>num(v/1000)+' млрд $'],
       [git,gold,'Отправки кода на GitHub',v=>num(v/1e6,0)+' млн']]:
      [[hours,mint,'Доля часов с ИИ в США',v=>num(v)+'%'],
       [out,violet,'Выпуск за час в США, индекс',v=>num(v)]]
    rows.forEach(([values,color,title,format],j)=>{
      const height=(H-gap)*.5,top=j*(height+gap),base=top+height-font*1.78
      const start=top+font*2.9,first=values.length-5,last=values.length-1
      const left=font*.52,right=W-font*.52
      const x=i=>mix(left,right,i/last)
      const min=0, max=Math.max(...values)*1.12
      const y=v=>base-(base-start)*(v-min)/(max-min)
      const pts=values.map((v,i)=>[x(i),y(v)])
      const delta=growth(values)-1
      const caption=j===0&&pair===3?'−'+num(hours.at(-5)-hours.at(-1))+' п. п.':'+'+num(delta*100,pair===2?0:1)+'%'
      label(0,top+font,color,title,font*1.03)
      text(caption,W-2,top+font*1.05,color,font*1.46,'right',550)
      path([[left,base],[right,base]],grid)
      path([[x(first),start],[x(first),base]],grid,1,[3,4])
      text(quarters[0],0,top+height-font*.48,muted,font*.86)
      text(quarters[first],x(first),top+height-font*.48,muted,font*.86,'center')
      text(quarters[last],W-1,top+height-font*.48,muted,font*.86,'right')
      const progress=smooth((t-j*1.85)/2.65)
      if(progress>0)series(pts,color,progress,{base,nodes:true,width:2.35})
      for(const i of [first,last]){
        const end=i===last
        opacity((progress-i/last+.16)*6.25,()=>{
          text(format(values[i]),x(i),Math.max(top+2.55*font,pts[i][1]-font*1.24),ink,font,end?'right':'center',520)
        })
      }
    })
  }
  function feedback(t){
    const scale=Math.min(H,W)*.35, cx=W/2,cy=H/2
    const point=(a,r)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)]
    const halo=c.createRadialGradient(cx,cy,scale*.46,cx,cy,scale*1.5)
    halo.addColorStop(0,'#ffb48100');halo.addColorStop(.46,'#ffac7921');halo.addColorStop(1,'#ffb48100')
    c.fillStyle=halo;c.fillRect(0,0,W,H)
    for(let i=0;i<2;i++){
      const color=i?blue:peach
      const length=smooth(t/1.9)*(Math.PI-.51)
      const start=i*Math.PI-Math.PI/2+.24
      let end
      for(let j=0;j<20;j++){
        const points=[]
        for(let k=0;k<=96;k++){
          const a=start+length*k/96
          const v=1+.1*Math.sin(a*3+2.3+t*.64+j*.07)+.006*(j-10)+.04*Math.sin(j*.24+a*2-t*.7)
          points.push(point(a,scale*v))
        }
        if(j===10)end=points.at(-1)
        opacity(.08+.48*(1-Math.abs(j-10)/10)**4,()=>path(points,color,1))
        const f=(t*.24+j*.086)%1
        if(j%3===1)dot(...points[Math.floor(f*96)],color,1.3+(j%4)*.43)
      }
      if(length>2.5){
        const sign=i?-1:1
        path([[end[0]+sign*9,end[1]-7],[end[0],end[1]],[end[0]+sign*9,end[1]+7]],color,2.6)
      }
    }
    text('Новая модель',cx,font*1.15,peach,font*1.13,'center',540)
    text('Исследования',cx,H-font*1.15,blue,font*1.13,'center',540)
    text('×'+num(1+1.17*smooth(t/2.5),2),cx,cy-scale*.09,ink,scale*.46,'center',530)
    const sub=Math.max(10,scale*.104)
    text('темп улучшения',cx,cy+scale*.31,muted,sub,'center')
    text('на тестах Anthropic',cx,cy+scale*.31+1.36*sub,muted,sub,'center')
  }
  function check(t){
    const x0=font*2.6,x1=W-font*2.6,base=H-font*2.35,top=font*4.25
    const y=v=>base-(base-top)*v/600, x=i=>mix(x0,x1,i/8)
    const real=[data.prior,p80[2],p80[6]].map((v,i)=>[x(4*i),y(v)])
    const imagined=Array.from({length:41},(_,i)=>[x(4+i/10),y(forecast(p80[2],p80[2]/data.prior,i/40))])
    label(0,font,peach,'Измерения METR')
    path([[W*.5,font],[W*.5+22,font]],blue,2.5,[4,5])
    text('По прежнему темпу',W*.5+30,font,ink,font)
    for(const m of [0,3,6,9]){
      path([[x0,y(m*60)],[x1,y(m*60)]],grid,1,m?[3,5]:[])
      text(m+' ч',0,y(m*60),muted,font*.92)
    }
    for(const i of [0,4,8])text('II кв. '+(2024+i/4),x(i),H-font*.6,muted,font*.91,'center')
    path([[x(4),top],[x(4),base]],grid,1,[4,6])
    series(real.slice(0,2),peach,smooth(t/1.5),{nodes:true})
    if(t>1.5){
      series(imagined,blue,smooth((t-1.5)/2.3),{dash:true})
      opacity((t-3.4)*2,()=>text(duration(data.backtest),x1-6,y(data.backtest)-font*1.42,blue,font*1.25,'right',540))
    }
    if(t>4.25){
      series(real.slice(1),peach,smooth((t-4.25)/1.9),{nodes:true})
      opacity((t-5.8)*2,()=>text(duration(p80.at(-1)),x(6.32),y(p80.at(-1))-font*1.35,peach,font*1.2,'right',540))
    }
  }
  function combined(t,stage,speed=1) {
    const end=stage==='future'
    const a=end?1:smooth((t-4.5)/2)
    const b=end?1:smooth((t-12.5)/4)
    const gridH=H/3,gridW=W/2
    const x0=font*(end?2.45:3.1), x1=W-font*1.45
    const base=H-font*1.95,top=font*(end ? .93 : 3.55)
    const maxX=mix(8,12,b)
    const latest=p80.at(-1), origin=p80[0]
    const endValue=forecast(latest,data.factor,1.5,speed)
    // Keep an identical hours axis when switching the three presets.
    const ceiling=end?52:30*(430/30)**b
    const x=i=>mix(x0,x1,i/maxX)
    const y=v=>base-(base-top)*(end?v*origin/60:v)/ceiling
    if(a>.01)opacity(a,()=>{
      const ticks=end?[0,16,32,48]:[0,1,2,3].map(i=>i*ceiling/3)
      ticks.forEach((v,i)=>{
        const yy=base-(base-top)*v/ceiling
        path([[x0,yy],[x1,yy]],grid,1,i?[3,6]:[])
        text(num(v,0)+(end?' ч':'×'),0,yy,muted,font*.86)
      })
      for(let i=0;i<=12;i+=4){
        if(i>maxX)continue
        opacity(i===12?b:1,()=>text(String(2024+i/4),x(i),H-font*.62,muted,font*.96,'center'))
      }
      if(!end){
        opacity(1-b,()=>{
          label(0,font,peach,'Задачи при 80% успеха',font*.94)
          label(W*.54,font,blue,'При 50% успеха',font*.94)
        })
        opacity(b,()=>{
          label(0,font,peach,'Наблюдения')
          path([[W*.46,font],[W*.46+22,font]],peach,2.5,[4,4])
          text('Сценарий · 80%',W*.46+30,font,ink)
        })
      }
    })
    for(let j=5;j>=0;j--){
      if(end&&j!==0)continue
      const color=palette[j], row=data.relative[j]
      const tinyX=(j%2)*gridW+font*.42, tinyY=Math.floor(j/2)*gridH
      const tinyBase=tinyY+gridH-font, tinyTop=tinyY+font*2.5
      const maxV=Math.max(...row)*1.08
      const p=end?1:smooth((t-.18*j)/1.8)
      const points=row.map((v,i)=>[
        mix(tinyX+(gridW-font*1.8)*i/8,x(i),a),
        mix(tinyBase-(tinyBase-tinyTop)*v/maxV,y(v),a)
      ])
      opacity(1-a,()=>{
        text(names[j],tinyX,tinyY+font,color,font*1.02,'left',520)
        path([[tinyX,tinyBase],[tinyX+gridW-font*1.8,tinyBase]],grid)
      })
      if(p>0)series(points,color,p,{width:j===0?2.65:2.05,end:j===0||b<.9,nodes:end})
    }
    if(b>.005){
      const n=96
      const future=Array.from({length:n+1},(_,i)=>[x(6+6*i/n),y(forecast(latest,data.factor,1.5*i/n,speed)/origin)])
      c.save()
      c.beginPath();c.rect(x0,top-5,x1-x0+10,base-top+10);c.clip()
      // Reveal only as much of the projection as the expanding scale can hold.
      series(future,peach,b,{dash:true,base,width:2.4})
      c.restore()
      if(!end)opacity((b-.85)/.15,()=>text('≈ '+num(endValue/60,0)+' ч',x1-13,top+font*1.14,peach,font*1.4,'right',570))
      if(end){
        const border=y(16*60/origin)
        c.fillStyle='#ffffff06';c.fillRect(x0,top,x1-x0,border-top)
        if(H>158)text('Предел теста',x0+5,border-font*.82,muted,font*.9)
      }
    }
  }
  function draw(stage,t,speed) {
    if(canvas.clientWidth!==W||canvas.clientHeight!==H)resize()
    if(!W||!H)return
    c.clearRect(0,0,W,H)
    if(stage==='task')horizon(t)
    else if(stage==='scale'||stage==='work')paired(t,stage==='scale'?2:3)
    else if(stage==='loop')feedback(t)
    else if(stage==='check')check(t)
    else if(extra[stage])extra[stage](t)
    else combined(t,stage,speed)
  }
  resize()
  return {resize,draw}
}
