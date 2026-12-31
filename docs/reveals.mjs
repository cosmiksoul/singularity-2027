// Scene times follow the chart clock (two units per second). A capped
// duration leaves the canvas still without a second timer or render loop.
export function wireReveals(charts,wake){
  const figure=document.querySelector('#math figure')
  const math=charts.get(figure)
  const solve=document.querySelector('#solveMath')
  const hint=document.querySelector('#mathHint')
  const solution=math.canvas.getAttribute('aria-label')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  // Seven seconds to read the question. At time zero the square starts moving.
  const square=-14, turn=0, rhombus=4
  const prompt=solve.textContent

  function showSolution(open){
    hint.hidden=open
    solve.setAttribute('aria-expanded',String(open))
    solve.textContent=open?(reduce.matches?'Вернуть квадрат':'Повторить'):prompt
    math.canvas.setAttribute('aria-label',open?solution:
      'Вершины квадрата образуют четыре пары точек на расстоянии одного сантиметра. Можно ли получить пятую пару?')
  }
  function runMath(start,end){
    math.time=start
    math.duration=end
    math.dirty=true
    showSolution(start>=turn)
    wake()
  }
  math.onFrame=()=>{
    if(!hint.hidden&&math.time>=turn)showSolution(true)
  }
  math.time=math.duration=square
  showSolution(false)
  solve.hidden=false
  solve.addEventListener('click',()=>{
    if(hint.hidden)runMath(square,reduce.matches?square:rhombus)
    else runMath(reduce.matches?rhombus:turn,rhombus)
  })

  // Give readers time to think only once the puzzle is in view. Readers
  // who scroll past it can read the solution immediately, at their own pace.
  let seen=false
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting)seen=true
      if(seen&&entry.boundingClientRect.bottom<=0){
        if(math.time<rhombus)runMath(rhombus,rhombus)
      }else if(entry.intersectionRatio>=.65&&math.duration===square&&!reduce.matches){
        runMath(square,rhombus)
      }
    }
  },{threshold:[0,.65]})
  observer.observe(figure)

  const check=charts.get(document.querySelector('#check figure'))
  const reveal=document.querySelector('#showActual')
  const actual=document.querySelector('#actual')
  const label=reveal.textContent
  const forecast=4.25, measured=6.4
  check.duration=forecast
  actual.hidden=true
  reveal.hidden=false
  reveal.addEventListener('click',()=>{
    const open=actual.hidden
    actual.hidden=!open
    reveal.setAttribute('aria-expanded',String(open))
    reveal.textContent=open?'Скрыть реальные данные':label
    if(open)check.canvas.setAttribute('aria-describedby',actual.id)
    else check.canvas.removeAttribute('aria-describedby')
    check.time=forecast
    check.duration=open?measured:forecast
    check.dirty=true
    wake()
  })
}
