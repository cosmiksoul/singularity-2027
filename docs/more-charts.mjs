import {palette, num} from './data.mjs'

const [peach,blue,purple,gold,mint,violet]=palette
const tau=2*Math.PI

export function evidenceCharts(ctx,data) {
  const {W,H,font:f,c,text,path,dot,opacity,series,label,smooth,mix,ink,muted,grid}=ctx
  const compact=H<190
  const small=f*.92
  const bottom=H-f*2.1
  const foot=H-f*.6
  const guide=(x0,y,x1)=>path([[x0,y],[x1,y]],grid,1,[3,5])

  function pulse(t) {
    const n=data.observed.length-1, g=smooth(t/6.5)
    const start=f*2.4, end=W-f*1.6, top=3.45*f
    const x=i=>mix(start,end,i/n), y=v=>mix(bottom,top,(v-100)/60)
    const now=Math.round(n*g)
    label(0,f,peach,'Singularity Index',f*1.05)
    text(num(data.observed[now],2),W-1,1.22*f,peach,2.1*f,'right',550)
    for (const step of [100,120,140,160]){
      guide(start,y(step),W)
      text(String(step),0,y(step),muted,small)
    }
    const launch=x(274)
    path([[launch,top],[launch,bottom]],'#fffb',1,[2,5])
    text('ChatGPT',launch-f*.55,top+f*.42,muted,small,'right')
    for (const yr of [2000,2007,2014,2021,2026]){
      text(String(yr),x(yr===2026?n:(yr-2000)*12),foot,muted,small,'center')
    }
    c.save()
    c.beginPath()
    c.rect(start,top-3,x(now)-start,bottom-top+6)
    c.clip()
    // The thin paths each have their own vertical range. Only the index uses points.
    for(const segment of data.trails){
      path(segment.map(([i,v])=>[x(i),mix(bottom,top,v)]),'#abccfb48',1.25)
    }
    c.restore()
    const main=data.observed.map((v,i)=>[x(i),y(v)])
    series(main,peach,g,{base:bottom,width:3})
    if(now>274)dot(...main[274],peach,3.8)
  }

  function basket(t){
    label(0,f,peach,'Исходный индекс')
    label(W*.52,f,blue,'Постоянные 19')
    const unit=W/4,bar=unit*.32
    const y=v=>mix(bottom,3.9*f,v/.205)
    path([[0,bottom],[W,bottom]],grid)
    for(let i=0;i<4;i++){
      const center=unit*(i+.5)
      text(String(2023+i),center,foot,muted,f,'center')
      for(let j=0;j<2;j++){
        const color=j?blue:peach
        const v=(j?data.panel:data.rates)[i]
        const scale=smooth((t-.58*i-2.9*j)/1.45)
        const xx=center+(j?1:-1)*unit*.207
        const yy=y(v*scale)
        const fill=c.createLinearGradient(0,yy,0,bottom)
        fill.addColorStop(0,color+'c4')
        fill.addColorStop(1,color+'24')
        c.fillStyle=fill
        c.fillRect(xx-bar/2,yy,bar,bottom-yy)
        if(scale>0)path([[xx-bar/2,yy],[xx+bar/2,yy]],color,2)
        opacity((scale-.76)*5,()=>text(num(100*v)+'%',xx,yy-f,color,f*1.08,'center',580,unit*.39))
      }
    }
  }

  function compute(t){
    // Each layer has the height of one million H100 equivalents.
    const base=bottom-f*.48, unit=W/4, rx=Math.min(unit*.393,H*.135)
    const ry=Math.min(rx*.325,H*.041)
    const dy=(base-ry*2-f*3.86)/40
    const diamond=(cx,cy)=>[[cx-rx,cy],[cx,cy-ry],[cx+rx,cy],[cx,cy+ry],[cx-rx,cy]]
    label(0,f,peach,'Млн H100',f)
    path([[W*.55,f],[W*.55+f*1.6,f]],blue,1.6,[3,3])
    text('План на 2027-й',W*.55+f*2.1,f,blue,f)
    for(let i=0;i<4;i++){
      const cx=(i+.5)*unit, v=data.capacity[7+i*4].millions
      const k=smooth((t-i*1.2)/2.4)
      const height=v*k
      const lit=Math.min(data.capacity[15].millions,height)
      const color=i===3?blue:peach
      const plateY=a=>base-ry-dy*a
      const face=diamond(cx,plateY(0))
      path(face,'#ffffff45',1)
      if(lit>0){
        c.beginPath()
        for(const [x,y] of [face[0],face[3],face[2],...diamond(cx,plateY(lit)).slice(2)])c.lineTo(x,y)
        const fill=c.createLinearGradient(0,base,0,plateY(lit))
        fill.addColorStop(0,'#ff934122');fill.addColorStop(1,'#ffad7755')
        c.fillStyle=fill;c.fill()
        for(let z=0;z<lit;z++){
          path(diamond(cx,plateY(z)).slice(2),'#ffb681aa',Math.min(1.4,dy*.5))
        }
        const lid=diamond(cx,plateY(lit))
        path(lid,peach,1.5)
        c.fillStyle='#ffae7250';c.fill()
        for(const a of [0,2,3])path([face[a],lid[a]],'#ffb680a0',1)
      }
      if(height>lit){
        const roof=diamond(cx,plateY(height))
        for(let z=lit+1;z<height;z+=2)path(diamond(cx,plateY(z)).slice(2),'#97ccff51',1,[3,4])
        path(roof,blue,1.5,[4,3])
        for(const a of [0,2,3])path([diamond(cx,plateY(lit))[a],roof[a]],blue,1,[3,4])
      }
      text(num(height),cx,plateY(height)-ry-f*1.03,color,f*1.4,'center',570)
      text(String(2024+i),cx,foot,muted,f,'center')
    }
  }

  function math(t){
    const split=smooth(t/1.35)
    const size=Math.min(W*mix(.4,.25,split),(H-4.3*f)*.91)
    const mid=H*.49
    const k=smooth((t-1.15)/2.05)
    const spin=mix(Math.PI/2,Math.PI/3,k)
    for(const j of [0,1]){
      if(j&&split===0)continue
      c.save()
      if(j)c.globalAlpha=split
      const phi=j?spin:Math.PI/2, color=j?peach:blue
      const cx=W*mix(.5,j?.724:.234,split), dx=size*Math.cos(phi)/2, dy=size*Math.sin(phi)/2
      const pts=[[-size/2-dx,dy],[size/2-dx,dy],[size/2+dx,-dy],[-size/2+dx,-dy]].map(([x,y])=>[x+cx,y+mid])
      c.save()
      c.beginPath();c.rect(j?W*.49:0,f*1.9,W*(j?.51:1-.51*split),H-f*4);c.clip()
      // Compass arcs through the neighbours of each point.
      for (const [px,py] of pts){
        c.beginPath();c.arc(px,py,size,0,tau)
        c.setLineDash([2,4]);c.strokeStyle=color+'47';c.lineWidth=1;c.stroke();c.setLineDash([])
      }
      const glow=c.createRadialGradient(cx,mid,0,cx,mid,size*.82)
      glow.addColorStop(0,color+'30');glow.addColorStop(1,color+'00')
      c.fillStyle=glow;c.fillRect(cx-size,mid-size,size*2,size*2)
      c.restore()
      series([...pts,pts[0]],color,1,{end:false,width:2})
      if(j){
        if(k>0&&k<1)path([pts[1],pts[3]],'#eeeb',1,[4,5])
        if(k>=1)series([pts[1],pts[3]],gold,smooth((t-3.2)/.7),{end:false,width:2.5})
      }
      for(const pt of pts)dot(...pt,color,Math.max(3.2,f*.38))
      if(!j||k>0)text(j?'Ромб':'Квадрат',cx,f,muted,f,'center')
      const five=j&&k>=1
      text(five?'5 пар':'4 пары',cx,H-1.07*f,color,1.55*f,'center',550)
      c.restore()
    }
  }

  function errors(t){
    const span=W/3, base=bottom
    const width=span*.18, scale=(base-5.3*f)/500
    const colors=[violet,blue,peach]
    text('Судебные решения по кварталам',0,f,ink,f,'left',470,W-1)
    for(let i=0;i<3;i++){
      const group=data.rulings.slice(3+i*4,7+i*4).map(p=>p[1])
      const total=group.reduce((a,b)=>a+b)
      const mid=(i+.5)*span
      const color=colors[i]
      const max=Math.max(...group)
      for(let j=0;j<4;j++){
        const left=mid+(j-1.5)*width*1.14-width/2
        const rise=smooth((t-1.1*i-.3*j)/1.5)
        const height=scale*group[j]*rise
        if(i===2 && j===3){
          if(height>0)path([[left,base],[left,base-height],[left+width,base-height],[left+width,base]],color,1.4,[3,3])
        }else{
          c.fillStyle=color+'73';c.fillRect(left,base-height,width,height)
        }
        if(rise>0)path([[left,base-height],[left+width,base-height]],color,2)
      }
      opacity((t-1.1*i-1.7)*1.6,()=>text(num(total,0)+(i===2?'*':''),mid,base-max*scale-1.4*f,color,f*1.62,'center',550))
      text(String(i+2024),mid,foot,muted,f,'center')
    }
    path([[0,base],[W,base]],grid)
    if(!compact){
      text('* IV квартал 2026 года ещё неполный',0,f*2.7,muted,small)
    }
  }

  function breach(t){
    const rise=smooth(t/2.5), size=Math.min(H*.195,W*.15)
    const headline=H*.118
    text('+'+Math.round(89*rise)+'%',0,headline,peach,size,'left',540)
    text('Активность групп с ИИ',W*.435,headline-f*.72,ink,f*1.12,'left',490,W*.56)
    text('2025 год к 2024-му',W*.435,headline+f*.79,muted,f)
    const rows=[
      ['Сен 2025','Кампания с Claude Code','Около 30 целей'],
      ['Июл 2026','Испытания OpenAI','Пострадала Hugging Face'],
      ['Окт 2026','Атаки с языковой моделью','Три взлома за шесть дней']
    ]
    const x0=W*.256, y0=H*.385, step=H*.233
    path([[x0,y0],[x0,y0+2*step]],grid)
    path([[x0,y0],[x0,y0+2*step*smooth((t-2)/4)]],blue,1.3)
    const font=Math.min(f,H*.066)
    rows.forEach(([date,title,what],i)=>{
      const y=y0+step*i
      opacity(.25+.75*smooth((t-1.8-2*i)/.8),()=>{
        dot(x0,y,blue,4.2)
        text(date,0,y,muted,font,'left',450,x0-f)
        text(title,x0+1.3*f,y-font*.75,ink,font*1.13,'left',540,W-x0-1.4*f)
        text(what,x0+1.3*f,y+font*.78,blue,font,'left',450,W-x0-1.4*f)
      })
    })
  }

  function limit(t) {
    const start=f*2.55, end=W-1.6*f, top=3.1*f
    const x=v=>mix(start,end,v/2),y=v=>mix(bottom,top,v/16)
    label(0,f,blue,'Экспонента')
    label(W*.5,f,peach,'Гипербола')
    for(const v of [0,4,8,12,16]){
      guide(start,y(v),end)
      text(v+'×',0,y(v),muted,small)
    }
    for(const [a,caption] of [[0,'Старт'],[1,'Год'],[1.5,'1,5'],[2,'2 года']]){
      text(caption,x(a),foot,muted,small,'center')
    }
    path([[end,top],[end,bottom]],peach,1.1,[3,4])
    const exp=Array.from({length:101},(_,i)=>[x(i/50),y(2**(i/50))])
    const hyp=Array.from({length:121},(_,i)=>[x(i/64),y(2/(2-i/64))])
    series(exp,blue,smooth(t/3.3),{end:t<3.3})
    if(t>3.5){
      const k=smooth((t-3.5)/4.3)
      series(hyp,peach,k)
      for(let m=0;m<5;m++){
        const a=2-2/2**m
        if(a<=k*1.875)dot(x(a),y(2**m),peach,3.8)
      }
      opacity((k-.94)*20,()=>text('→ ∞',x(1.82),top+f*.1,peach,f*1.5,'right',570))
    }
    opacity(t-2.7,()=>text('4×',end-f*.55,y(4)-f,blue,f*1.15,'right',550))
  }

  function forecast(t){
    const x0=f*2.6,x1=W-f*2.95,top=f*2.8
    const x=i=>mix(x0,x1,i/60),y=v=>mix(bottom,top,(v-110)/85)
    const colors=[blue,peach,mint]
    label(0,f,peach,'Singularity Index  ·  ноябрь каждого года',f*.96)
    for (const v of [120,140,160,180]){
      guide(x0,y(v),x1)
      text(String(v),0,y(v),muted,small)
    }
    for(let i=0;i<=5;i++)text(String(2022+i),x(12*i),foot,muted,small,'center')
    path([[x(48),top],[x(48),bottom]],'#ffffff64',1,[4,5])
    const past=data.observed.slice(-49).map((v,i)=>[x(i),y(v)])
    series(past,peach,smooth(t/2.6),{base:bottom})
    opacity((t-2)*1.9,()=>text('158',x(48)-.78*f,y(data.observed.at(-1))-.8*f,ink,f,'right',560))
    data.paths.forEach((vals,j)=>{
      const k=smooth((t-2.7-.41*j)/2)
      if(!k)return
      const pts=vals.map((val,i)=>[x(48+i),y(val)])
      series(pts,colors[j],k,{dash:true,width:j===1?2.8:1.75})
      opacity((k-.85)*7,()=>text(num(vals.at(-1),0),W-1,pts.at(-1)[1],colors[j],Math.min(f*1.2,(bottom-top)*.094),'right',600))
    })
    if(H>=180){
      ['Темп 2026-го','Темп 19 рядов','Темп 2025-го'].forEach((caption,i)=>{
        const yy=top+i*f*1.48
        opacity((t-3.2-.35*(2-i))*1.6,()=>label(x0+f,yy,colors[2-i],caption,small))
      })
    }
  }

  return {pulse,basket,compute,math,errors,breach,limit,forecast}
}
