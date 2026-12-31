import {calculate,num} from './data.mjs'
import {makeSky} from './sky.mjs'
import {analyze} from './evidence.mjs'
import {chart} from './charts.mjs?v=4'
import {wireReveals} from './reveals.mjs'
import {writeMethods} from './methods.mjs'
import {wireBreakdown} from './notes.mjs'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const link=$('link[rel=canonical]').href
const [records,snapshot]=await Promise.all(['horizons','evidence'].map(name=>
  fetch('./'+name+'.json').then(r=>r.json())))
const data={...calculate(records), ...analyze(snapshot)}
writeMethods($('#details'),data)
wireBreakdown($('#mix'),data.groups)
const sky=makeSky()

const contents=$('#contents')
const jumps=[]
function addJump(target){
  const a=document.createElement('a')
  a.className='jump'
  a.href='#'+target.id
  const n=document.createElement('small')
  n.textContent=String(jumps.length+1).padStart(2,'0')
  a.append(n, target.querySelector('h2,h3').textContent)
  contents.append(a)
  jumps.push({target,a})
}
for(const chapter of all('.chapter')){
  const heading=document.createElement('h3')
  heading.textContent=chapter.dataset.part
  contents.append(heading)
  if(chapter.id==='year')addJump(chapter)
  for(const item of chapter.querySelectorAll('.passage,.prose'))addJump(item)
}
addJump($('#answer'))
$('#chapters').addEventListener('click',()=>{
  let selected=jumps[0]
  for(const row of jumps){
    if(row.target.getBoundingClientRect().top<=innerHeight*.38)selected=row
    row.a.removeAttribute('aria-current')
    row.a.classList.remove('chosen')
  }
  selected.a.setAttribute('aria-current','location')
  selected.a.classList.add('chosen')
  $('#ledger').showModal()
  contents.scrollTop=selected.a.offsetTop-contents.offsetTop-contents.clientHeight*.38
})
for(const a of all('dialog a[href^="#"]')){
  a.addEventListener('click',()=>a.closest('dialog').close())
}
$('.noteref').addEventListener('click',()=>{
  $('#erdos').showModal()
  $('#erdos article').scrollTop=0
})

const header=$('header'), progress=$('#reading i')
function updateProgress(){
  const length=document.documentElement.scrollHeight-innerHeight
  const ratio=Math.max(0,Math.min(1,scrollY/Math.max(1,length)))
  progress.style.transform='scaleX('+ratio+')'
  header.classList.toggle('scrolled',scrollY>35)
}
window.addEventListener('scroll',updateProgress,{passive:true})
updateProgress()

// Let the reader control the page. Only the figures have a clock.
let frame=0,last,ambient=0,speed=1,toSpeed=1,fromSpeed=1,sliderTime=1
const charts=new Map()
const visible=new Set()
const zoomFigure=$('#zoom figure')
const zoomStart=.72
for(const figure of all('.passage figure')){
  const id=figure.parentElement.id
  charts.set(figure,{id,time:0,duration:id==='zoom'?17:9,dirty:true,
    graph:null,canvas:figure.querySelector('canvas')})
}
const zoom=charts.get(zoomFigure)
const zoomSection=$('#zoom')
zoomSection.classList.toggle('waiting',!reduce.matches)
zoom.onFrame=()=>{
  if(zoom.time>=zoom.duration)zoomSection.classList.remove('waiting')
}
function wake(){
  if(!frame&&!document.hidden&&!$('dialog[open]'))frame=requestAnimationFrame(tick)
}
function tick(timestamp){
  frame=0
  if(document.hidden||$('dialog[open]'))return
  const dt=last===undefined?0:Math.min(.15,(timestamp-last)/1000)
  let playing=false
  for(const node of visible){
    if(node.id==='cover'){
      ambient+=dt
      sky.draw(reduce.matches?0:ambient)
      if(!reduce.matches)playing=true
      continue
    }
    const row=charts.get(node)
    if(!row.graph)row.graph=chart(row.canvas,data)
    if((reduce.matches&&!row.replay)||row.id==='future')row.time=row.duration
    if(row.id==='future'&&sliderTime<1){
      sliderTime=reduce.matches?1:Math.min(1,sliderTime+dt/.6)
      speed=fromSpeed+(toSpeed-fromSpeed)*(sliderTime**2*(3-2*sliderTime))
      row.dirty=true
      if(sliderTime<1)playing=true
    }
    // Draw the six small charts as soon as they enter the viewport.
    // Wait for the full scene to come into view before merging them.
    const advance=row.time<row.duration&&(row!==zoom||row.started)
    if(!row.dirty&&!advance)continue
    if(advance)row.time=Math.min(row.duration,row.time+dt*(row===zoom?1.5:2))
    if(row.dirty||row.time>=0){
      row.onFrame?.()
      row.graph.draw(row.id,row.time,speed)
    }
    row.dirty=false
    if(advance&&row.time<row.duration)playing=true
  }
  last=playing?timestamp:undefined
  if(playing)wake()
}
const watching=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting,intersectionRatio,boundingClientRect} of entries){
    if(target===zoomFigure){
      if(intersectionRatio>=zoomStart||boundingClientRect.height*zoomStart>innerHeight)zoom.started=true
      // Skipping ahead never makes the reader wait for the reveal.
      if(boundingClientRect.top<0&&intersectionRatio<zoomStart)zoomSection.classList.remove('waiting')
    }
    if(isIntersecting && (target.id==='cover'||intersectionRatio>=.12)){
      visible.add(target)
      if(charts.has(target))charts.get(target).dirty=true
    }else visible.delete(target)
  }
  wake()
},{threshold:[0,.12,zoomStart]})
wireReveals(charts,wake)
watching.observe($('#cover'))
for(const figure of charts.keys())watching.observe(figure)
$('.replay').addEventListener('click',()=>{
  const box=zoomFigure.getBoundingClientRect()
  if(box.top<header.offsetHeight||box.bottom>innerHeight)zoomFigure.scrollIntoView({block:'center'})
  zoom.time=0; zoom.replay=true; zoom.started=true; zoom.dirty=true
  zoomSection.classList.add('waiting')
  wake()
})
function resize(){
  sky.resize()
  for(const row of charts.values())row.dirty=true
  updateProgress()
  wake()
}
document.addEventListener('visibilitychange',()=>{last=undefined;wake()})
window.addEventListener('resize',resize)
reduce.addEventListener('change',resize)
resize()
document.fonts.ready.then(resize)
function setPreset(which,animate=true){
  fromSpeed=speed;toSpeed=which/2
  sliderTime=animate&&!reduce.matches?0:1
  if(sliderTime===1)speed=toSpeed
  charts.get($('#future figure')).dirty=true
  last=undefined
  $('#result').textContent='≈ '+num(data.scenarios[which]/60,0)+' ч'
  $('#caution').textContent=[
    'Конец 2027-го. ИИ решает задачи той же сложности, что и весной 2026-го.',
    'К концу 2027-го — полтора рабочих дня. Темп роста вдвое ниже прежнего.',
    'К концу 2027-го — шесть рабочих дней. Выше 16 часов тест уже ненадёжен.'
  ][which]
  all('#options button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===which)))
  wake()
}
all('#options button').forEach((el,i)=>el.addEventListener('click',()=>setPreset(i)))
setPreset(2,false)
function updateBuild(){
  const start=data.capacity[15].millions
  const gain=data.capacity[19].millions-start
  const value=$('#build').valueAsNumber
  $('#complete').textContent=value+'%'
  $('#capacity').textContent=num(start+gain*value/100,1)
}
$('#build').addEventListener('input',updateBuild)
updateBuild()
all('[data-method]').forEach(button=>button.addEventListener('click',()=>{
  const article=$('#details'),anchor=button.dataset.method
  $('#method').showModal()
  article.scrollTop=anchor==='top'?0:$('#'+anchor).offsetTop-article.offsetTop-20
}))
all('dialog').forEach(el=>{
  el.querySelector('.close').addEventListener('click',()=>el.close())
  el.addEventListener('click',e=>{
    if(e.target!==el)return
    const box=el.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)el.close()
  })
  el.addEventListener('close',()=>{last=undefined;wake()})
})
$('#telegram').href='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(document.title)
$('.share').addEventListener('click',async()=>{
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){
    try{await navigator.share({title:document.title,url:link});return}
    catch(e){if(e.name==='AbortError')return}
  }
  $('#url').hidden=true
  $('#copyLink span').textContent='Скопировать ссылку'
  $('#sharing').showModal()
})
$('#copyLink').addEventListener('click',async()=>{
  try{
    await navigator.clipboard.writeText(link)
    $('#copyLink span').textContent='Ссылка скопирована'
  }catch{
    $('#url').value=link;$('#url').hidden=false;$('#url').select()
    $('#copyLink span').textContent='Скопируйте ссылку ниже'
  }
})
