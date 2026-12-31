import {calculate,num} from './data.mjs'
import {makeSky} from './sky.mjs'
import {analyze} from './evidence.mjs'
import {chart} from './charts.mjs'
import {writeMethods} from './methods.mjs'
import {wireBreakdown} from './notes.mjs'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const parts = [
  ['Гипотеза',[
    ['cover','Мы уже в точке сингулярности?', 'Начало'],
    ['pulse','Мир после ChatGPT', '+26 пунктов'],
    ['basket','Что осталось после пересчёта', '+13,7%']
  ]],
  ['Цена гонки',[
    ['compute','Сколько нужно чипов', '19,7 млн H100'],
    ['scale','Счёт Alphabet и правки на GitHub', '51 млрд $']
  ]],
  ['Что получили',[
    ['task','С чем ИИ справляется сам', '3 ч при 80%'],
    ['math','Гипотеза Эрдёша', '80 лет']
  ]],
  ['Чем рискуем',[
    ['errors','Выдуманные дела в суде', '1 325 решений'],
    ['breach','Когда ИИ выходит за рамки задания', 'Июль 2026']
  ]],
  ['Проверка',[
    ['work','ИИ в рабочем дне', '23 минуты'],
    ['loop','ИИ создаёт следующий ИИ', '×1,9'],
    ['limit','Два вида роста', 'Модель роста'],
    ['check','Прогноз задним числом', 'Промах в 2,9 раза']
  ]],
  ['Прогноз',[
    ['forecast','Куда придёт индекс', '≈ 180 пунктов'],
    ['zoom','Шесть кривых на одной шкале', '2024–2027'],
    ['future','Так мы уже там?', 'Три сценария']
  ]]
]
const menu=parts.flatMap(([,items])=>items)
const scenes=menu.map(([id])=>document.getElementById(id))
const lengths=[0,16,17,17,15,15,18,16,16,14,17,18,13,18,21,0]
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const link=$('link[rel=canonical]').href
const [records,snapshot]=await Promise.all(['horizons','evidence'].map(name=>
  fetch('./'+name+'.json').then(r=>r.json())))
const data={...calculate(records), ...analyze(snapshot)}
writeMethods($('#details'),data)
wireBreakdown($('#mix'),data.groups)
const sky=makeSky()
const buttons=[], jumps=[]
for(const [part,items] of parts){
  const block=document.createElement('div')
  block.className='part'
  block.style.flex=items.length+' 1 0'
  const name=document.createElement('span')
  name.textContent=part
  block.append(name)
  $('#track').append(block)
  const title=document.createElement('h3')
  title.textContent=part
  $('#contents').append(title)
  for(const [id,title,value] of items){
    const i=buttons.length
    const el=document.createElement('button')
    el.type='button';el.className='tick';el.setAttribute('aria-label',(i+1)+'. '+title)
    el.title=title
    el.innerHTML='<i></i>'
    el.addEventListener('click',()=>go(i))
    block.append(el)
    buttons.push(el)
    const jump=document.createElement('button')
    jump.className='jump'
    jump.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><span>'+title+'</span><b>'+value+'</b>'
    jump.addEventListener('click',()=>{$('#ledger').close();go(i)})
    jumps.push(jump)
    $('#contents').append(jump)
  }
}
$('#chapters').addEventListener('click',()=>{
  $('#ledger').showModal()
  const pane=$('#contents')
  pane.scrollTop=jumps[chapter].offsetTop-pane.offsetTop-pane.clientHeight*.38
})
$('#total').textContent=scenes.length
let chapter=0,elapsed=0,auto=false,still=false,graph=null,frame=0,last,ambient=0
let zoomStep=-1,preset=2,speed=1,toSpeed=1,fromSpeed=1,sliderTime=0
const toggle=$('#toggle'), end=scenes.length-1
const runTime=lengths.reduce((x,y)=>x+y)
$('#length').textContent=String(Math.floor(runTime/60)).padStart(2,'0')+':'+String(runTime%60).padStart(2,'0')
function action(button,icon,title){
  button.querySelector('use').setAttribute('href','#'+icon)
  button.setAttribute('aria-label',title);button.title=title
}
function updateButtons(){
  toggle.hidden=chapter===0
  $('#prev').disabled=chapter===0
  action(toggle,auto?'pause':'play',auto?'Пауза':chapter===end?'Смотреть сначала':'Продолжить показ')
  action($('#next'),chapter===end?'repeat':'right',chapter===end?'В начало':'Далее')
  $('#number').textContent=String(chapter+1).padStart(2,'0')
  $('#position').textContent=$('#number').textContent+' / '+scenes.length
  buttons.forEach((b,i)=>{
    jumps[i].classList.toggle('chosen',i===chapter)
    if(i===chapter)jumps[i].setAttribute('aria-current','step')
    else jumps[i].removeAttribute('aria-current')
    b.classList.toggle('now',i===chapter)
    b.classList.toggle('past',i<chapter)
    if(i===chapter)b.setAttribute('aria-current','step')
    else b.removeAttribute('aria-current')
    b.style.setProperty('--part',i<=chapter?1:0)
  })
  all('.part').forEach(part=>part.classList.toggle('current',!!part.querySelector('.now')))
}
function go(i,play=false){
  if(i<0||i>end)return
  const wasFocused=scenes[chapter].contains(document.activeElement)
  chapter=i
  auto=play&&chapter>0&&chapter<end
  still=false;elapsed=0;last=undefined;zoomStep=-1
  scenes.forEach((el,k)=>el.hidden=i!==k)
  document.body.dataset.chapter=i
  $('#announcement').textContent=(i+1)+' из '+scenes.length+'. '+menu[i][1]
  if(location.hash || chapter) {
    const hash=chapter?'#'+scenes[i].id:''
    if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash)
  }
  graph=chapter?chart(scenes[chapter].querySelector('canvas'),data):null
  updateButtons()
  if(chapter===end)setPreset(preset,false)
  if(wasFocused) (chapter?toggle:$('#start')).focus({preventScroll:true})
  render(0)
  wake()
}
function play(){
  if(!chapter||chapter===end)return go(1,true)
  auto=!auto;still=!auto
  if(auto&&elapsed>=lengths[chapter]-.4)elapsed=0
  last=undefined
  updateButtons();wake()
}
const zoomText=[
 ['Как сравнить часы и доллары?','Примем уровень конца 2024 года за единицу. Если линия дошла до двух, показатель удвоился.','Сейчас у каждого графика своя шкала. Сведём их вместе.'],
 ['От семи минут до трёх часов','За полтора года ИИ перешёл к задачам, на которые человеку нужно в 26 раз больше времени. За тот же срок код на GitHub стали публиковать в 2,4 раза чаще.','Оранжевая линия — задачи, с которыми ИИ справляется в четырёх случаях из пяти.'],
 ['А если мы ещё в самом начале?','Продлим оранжевую линию до конца 2027 года. При прежнем темпе получится задача на шесть рабочих дней. Посмотрите, как близко к нулю оказалась сегодняшняя вершина.','Пунктир — сценарий, в котором сложность задач растёт в 6,2 раза за год.']
]
function zoomTextAt(t){
  const step=t<5.8?0:t<13?1:2
  if(zoomStep!==step){
    $('#zoomTitle').textContent=zoomText[step][0]
    $('#zoomBody').textContent=zoomText[step][1]
    $('#zoomNote').textContent=zoomText[step][2]
    zoomStep=step
  }
  $('#zoom .copy').classList.toggle('changing',!reduce.matches&&((t>5.45&&t<5.83)||(t>12.65&&t<13.03)))
}
function render(dt){
  if(chapter===0){
    ambient+=dt
    sky.draw(reduce.matches?0:ambient)
    return
  }
  if(chapter===end){
    sliderTime=Math.min(1,sliderTime+dt/.6)
    speed=fromSpeed+(toSpeed-fromSpeed)*(sliderTime**2*(3-2*sliderTime))
  }
  const time=reduce.matches?lengths[chapter]:elapsed
  if(scenes[chapter].id==='zoom')zoomTextAt(time)
  graph.draw(scenes[chapter].id,time,speed)
  if(auto||still)buttons[chapter].style.setProperty('--part',Math.max(.035,elapsed/lengths[chapter]))
}
function wake(){
  if(!frame&&!document.hidden&&!$('dialog[open]'))frame=requestAnimationFrame(tick)
}
function tick(timestamp){
  frame=0
  if(document.hidden||$('dialog[open]'))return
  const dt=last===undefined?0:Math.min(.2,(timestamp-last)/1000)
  last=timestamp
  if(!still)elapsed=Math.min(elapsed+dt,lengths[chapter])
  if(auto&&elapsed>=lengths[chapter])return go(chapter+1,true)
  render(dt)
  if(auto||(!reduce.matches&&!still&&(chapter===0||elapsed<lengths[chapter]||sliderTime<1&&chapter===end)))wake()
}
function setPreset(which,animate=true){
  preset=which;fromSpeed=speed;toSpeed=which/2
  sliderTime=animate&&!reduce.matches?0:1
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
$('#start').addEventListener('click',play)
toggle.addEventListener('click',play)
$('#prev').addEventListener('click',()=>go(chapter-1))
$('#next').addEventListener('click',()=>go((chapter+1)%scenes.length))
$('.brand').addEventListener('click',e=>{e.preventDefault();go(0)})
document.addEventListener('keydown',e=>{
  if($('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return
  if(e.code==='Space'&&!e.target.closest('button:not(#toggle):not(#start),a,input')){e.preventDefault();play()}
  else if(['ArrowRight','ArrowDown','PageDown'].includes(e.key)){e.preventDefault();go(chapter+1)}
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();go(chapter-1)}
  else if(e.key==='Home'){e.preventDefault();go(0)}
  else if(e.key==='End'){e.preventDefault();go(end)}
})
let startTouch=null,wheelTime=-1000,total=0
$('#film').addEventListener('touchstart',e=>{
  startTouch=e.touches.length===1&&!e.target.closest('button,a')?e.touches[0]:null
},{passive:true})
$('#film').addEventListener('touchend',e=>{
  if(!startTouch||e.touches.length)return
  const dx=startTouch.clientX-e.changedTouches[0].clientX, dy=startTouch.clientY-e.changedTouches[0].clientY
  const delta=Math.abs(dx)>Math.abs(dy)?dx:dy
  if(Math.abs(delta)>58 && (delta===dx||document.documentElement.scrollHeight<=innerHeight+1))go(chapter+Math.sign(delta))
  startTouch=null
},{passive:true})
window.addEventListener('wheel',e=>{
  if(e.ctrlKey||$('dialog[open]')||document.documentElement.scrollHeight>innerHeight+1)return
  const now=performance.now()
  if(now-wheelTime>220)total=0
  const previous=wheelTime
  wheelTime=now
  if(total===Infinity&&now-previous<220)return
  total+=e.deltaY*(e.deltaMode===1?18:1)
  if(Math.abs(total)>43){go(chapter+Math.sign(total));total=Infinity}
},{passive:true})
document.addEventListener('visibilitychange',()=>{last=undefined;wake()})
function resize(){
  sky.resize();graph?.resize();render(0);wake()
}
window.addEventListener('resize',resize)
reduce.addEventListener('change',resize)
document.fonts.ready.then(resize)
function showPredictions(){
  $('#predictions').showModal()
  $('#predictions article').scrollTop=0
}
all('[aria-controls="predictions"]').forEach(button=>button.addEventListener('click',showPredictions))
all('#bets a').forEach(a=>a.addEventListener('click',event=>{
  event.preventDefault()
  const heading=$(a.hash)
  heading.tabIndex=-1
  heading.focus({preventScroll:true})
  heading.scrollIntoView({block:'start'})
}))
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
function openChapter(){
  if(location.hash==='#predictions'){
    go(end)
    showPredictions()
    return
  }
  const index=scenes.findIndex(scene=>scene.id===location.hash.slice(1))
  go(index<0?0:index)
}
window.addEventListener('hashchange',openChapter)
openChapter()
