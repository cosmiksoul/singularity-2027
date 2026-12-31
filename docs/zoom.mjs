import {palette, names, num, duration, forecast} from './data.mjs'

// A single clock drives the six paths, their shared scale and the pullback.
// Each frame is independent so replay, resize and reduced motion agree.
export function drawZoom(t, data, {W,H,font,text,path,series,dot,opacity,smooth,mix,ink,muted,grid}){
  const [peach,blue]=palette
  const merge=smooth((t-2.9)/2.4)
  const pause=smooth((t-8.1)/.7)*(1-smooth((t-11.9)/.65))
  const pull=smooth((t-12.5)/3.9)
  const columns=W>=720?3:2
  const cw=W/columns, ch=H/(6/columns)
  const f=Math.min(font,cw*.084,H*.061)
  const x0=3.1*f, x1=W-f*1.35, base=H-f*1.85, top=f*3.25
  const x=i=>mix(x0,x1,i/mix(8,12,pull))
  const ceiling=30*(430/30)**pull
  const y=v=>base-(base-top)*v/ceiling
  const history=data.raw[0], start=history[0], last=history.at(-1), peak=last/start
  const period=Math.round(start)+' мин → '+duration(last)
  const measure='×'+num(peak,0)
  const projected=forecast(last,data.factor,1.5)

  opacity(merge,()=>{
    // Keep tick values legible while the scale expands.
    for(const tick of [0,10,20,30,50,100,150,200,300,400]){
      if(tick>ceiling)continue
      const step=tick%100===0?100:tick%50===0?50:10
      const rise=tick<=30?1:smooth((ceiling-tick)*4/step)
      const alpha=tick===0?1:rise*(1-smooth((ceiling/step-4)/2))
      opacity(alpha,()=>{
        path([[x0,y(tick)],[x1,y(tick)]],grid,1,tick?[3,6]:[])
        text(tick+'×',0,y(tick),muted,f*.88)
      })
    }
    for(const i of [0,4,8,12]){
      opacity(i===12?smooth((pull-.7)/.3):1,()=>text(String(2024+i/4),x(i),H-f*.6,muted,f*.92,'center'))
    }
    dot(5,f,peach,4)
    text('ИИ · 80% успеха',17,f,ink,f)
    const keyX=Math.max(W*.52,10*f)
    opacity(1-smooth(pull*3),()=>{
      dot(keyX,f,blue,4)
      text('ИИ · 50% успеха',keyX+12,f,ink,f)
    })
    opacity(smooth((pull-.33)*3),()=>{
      path([[keyX-5,f],[keyX+f*1.6,f]],peach,2.4,[4,5])
      text('Сценарий',keyX+f*2.15,f,ink,f)
    })
  })

  for(let j=5;j>=0;j--){
    const row=data.relative[j], color=palette[j]
    const left=(j%columns)*cw+f*.52, bottom=(Math.floor(j/columns)+1)*ch-f
    const max=Math.max(...row)
    const flow=.66+.34*smooth((t-j*.12)/1.9)
    const points=row.map((v,i)=>[
      mix(left+(cw-2.1*f)*i/8,x(i),merge),
      mix(bottom-(ch-3.85*f)*v/max,y(v),merge)
    ])
    opacity(1-merge,()=>{
      text(names[j],left,bottom-ch+2*f,color,f,'left',520,cw-1.1*f)
      path([[left,bottom],[left+cw-2.1*f,bottom]],grid)
    })
    opacity(j===0?1:1-.38*merge,()=>{
      const width=j===0?Math.max(2.6,.18*f):Math.max(2,.13*f)
      series(points,color,flow,{width,end:j===0||merge<.9})
    })
  }
  if(pull>0){
    // Extend only the 80% series, from Q2 2026 through Q4 2027.
    const n=96
    const line=Array.from({length:n+1},(_,i)=>[
      x(6+6*i/n),y(forecast(last,data.factor,1.5*i/n)/start)
    ])
    series(line,peach,pull,{dash:true,base,width:Math.max(2.5,f*.17)})
  }

  const room=base-top, left=x0+(x1-x0)*.055
  const large=Math.min(W*.139,room*.245), small=Math.min((x1-x0)*.056,room*.084)
  const center=top+room*.215
  opacity(smooth((t-5.15)/.55)*(1-smooth((t-7.75)/.55)),()=>{
    text(measure,left,center,peach,large,'left',560)
    text(period,left,center+large*.84,ink,small,'left',510)
    text('работы человека',left,center+large*.84+small*1.26,muted,small*.82)
  })
  opacity(pause,()=>{
    const size=Math.min((x1-x0)*.054,room*.095)
    text('Впечатляет?',left,center,ink,size*1.24,'left',540)
    text('А теперь добавим',left,center+size*1.48,ink,size)
    text('всего полтора года.',left,center+size*2.7,peach,size,'left',540)
  })
  opacity(smooth((pull-.65)/.35),()=>{
    text('≈ '+num(projected/60,0)+' ч',left,center,peach,large*.84,'left',560)
    text('работы человека',left,center+large*.79,ink,small,'left',510)
    text('к концу 2027 года',left,center+large*.79+small*1.26,muted,small*.82)
    const px=x(6),py=y(peak)
    const gap=Math.min(f*3,room*.14)
    path([[px,py-9],[px,py-gap]],peach+'aa')
    text(period,px,py-gap-f,ink,f,'center',450,(x1-x0)*.4)
    text(measure,px,py-gap-f*2.5,peach,f*1.3,'center',570)
  })
}
