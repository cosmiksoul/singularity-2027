import { strict as assert } from 'node:assert'
import { readFileSync, statSync } from 'node:fs'
import { calculate, forecast, growth, index, duration } from '../docs/data.mjs'
import { analyze, rebuild, selectedGrowth, annual } from '../docs/evidence.mjs'
import {writeMethods} from '../docs/methods.mjs'

const read = path => readFileSync(new URL('../docs/'+path,import.meta.url), 'utf8')
const models = JSON.parse(read('horizons.json'))
assert.equal(models.length,26)
const result = calculate(models)
const {raw,relative,scenarios,prior,backtest,factor} = result
assert.deepEqual(raw.map(s=>s.length),[7,7,8,7,9,8])
assert.ok(relative.every(s=>s[0]===1&&s.every(Number.isFinite)))
assert.deepEqual(index([10,20,5]),[1,2,.5])
assert.equal(prior,1.671757)
assert.equal(raw[0][5],89.801503)
assert.equal(raw[1][5],718.80683)
assert.equal(duration(raw[1].at(-1)),'17 ч 25 мин')
assert.equal(duration(raw[0].at(-1)),'3 ч 06 мин')
assert.equal(duration(backtest),'8 ч 58 мин')
assert.equal((backtest/raw[0].at(-1)).toFixed(2),'2.89')
assert.equal(factor.toFixed(2),'6.20')
assert.deepEqual(scenarios.map(duration),['3 ч 06 мин','12 ч 11 мин','47 ч 51 мин'])
assert.equal(forecast(4,4,1,.5),8)
assert.equal(forecast(4,4,1,0),4)
assert.equal(+(growth(raw[2])*100-100).toFixed(0),114)
assert.equal(+(growth(raw[3])*100-100).toFixed(0),95)
assert.equal(+(raw[4].at(-1)-raw[4].at(-5)).toFixed(1),-.9)
// Conversions in the story and in the two forecasts use an eight-hour workday.
const minutesPerDay=share=>Math.round(8*60*share/100)
assert.deepEqual([raw[4].at(-5),raw[4].at(-1),10].map(minutesPerDay),[27,23,48])
assert.equal(Math.round((500e6/raw[3].at(-1)-1)*100),23)
assert.equal(Math.round(scenarios[2]/(8*60)),6)
assert.equal(+(growth(raw[5])*100-100).toFixed(1),2.4)
assert.ok(Math.max(...relative.flat())/430<.07)
assert.ok(scenarios[2]/raw[0][0]<430)
const html=read('index.html')
assert.equal((html.match(/<section /g)||[]).length,16)
for(const [,path] of html.matchAll(/(?:src|href)="((?:assets\/|site\.|story\.)[^"]+)"/g)){
  assert.ok(statSync(new URL('../docs/'+path,import.meta.url)).size>100,path)
}
assert.ok(!html.includes('.mp4'))
assert.ok(html.includes('https://cosmiksoul.github.io/singularity-2027/assets/share.jpg'))
const source=JSON.parse(read('evidence.json'))
const stats=analyze(source)
const {inputs, observed, counts, panel, kept, rates, faster, groups, paths, capacity, rulings}=stats
assert.equal(inputs.length,40)
assert.equal(observed.length,323)
assert.equal(counts.length,323)
assert.equal(inputs.filter(row=>row.trace).length,20)
assert.equal(kept.length,19)
assert.equal(faster,15)
const computed=rebuild(inputs)
computed.forEach((value,i)=>{
  assert.ok(Math.abs(value-observed[i])<1e-5,'Mismatch in month '+i)
  assert.equal(counts[i],inputs.filter(row=>row.rates[i]!==null).length)
  if(i>=12)assert.ok(value<2*computed[i-12])
})
assert.deepEqual([counts[0],counts.at(-49),counts.at(-1)],[13,23,32])
const percent=arr=>arr.map(n=>+(100*n).toFixed(1))
assert.deepEqual(percent(panel),[1.6,5,8,13.7])
assert.deepEqual(percent(rates),[1.6,3.7,8.1,19.9])
assert.equal(+stats.originalWeights.toFixed(3),.063)
assert.equal(groups.length,6)
assert.equal(groups[0].group,'AI capabilities')
assert.equal(+(100*groups[0].value/Math.log1p(annual(computed))).toFixed(1),32.2)
for(let mask=0;mask<64;mask++){
  const active=groups.filter((_,i)=>mask&(1<<i))
  const cols=inputs.filter(row=>active.some(g=>g.group===row.group))
  const expected=cols.length ? annual(rebuild(cols,40)) : 0
  assert.ok(Math.abs(selectedGrowth(active)-expected)<1e-12)
}
assert.equal(+(observed.at(-13)*(1+rates[2])).toFixed(2),142.43)
assert.deepEqual(paths.map(row=>Math.round(row.at(-1))),[171,180,189])
assert.deepEqual(capacity.filter(row=>row.date.endsWith('-12-31')).map(r=>+r.millions.toFixed(2)),[.18,1.21,6.21,19.7,39.18])
assert.equal(capacity[15].active,88)
assert.equal(Math.round(capacity[15].millions/capacity[7].millions),16)
assert.equal(Math.round(capacity[15].itGW/capacity[7].itGW),9)
assert.equal(Math.round((30-capacity[15].millions)/(capacity[19].millions-capacity[15].millions)*100),53)
assert.deepEqual([2024,2025,2026].map(yr=>rulings.filter(([date])=>date.startsWith(String(yr))&&!date.endsWith('-10')).reduce((a,r)=>a+r[1],0)),[38,467,1325])
const template={}
writeMethods(template,{...result,...stats})
const content=html+template.innerHTML
assert.ok(!/undefined|NaN/.test(content))
const ids=[...content.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size,ids.length)
for(const [,target] of html.matchAll(/(?:aria-labelledby|data-method|aria-controls)="([^"]+)"/g)){
  if(target!=='top') assert.ok(ids.includes(target),target)
}
assert.equal(html.match(/<h3 id="bet-/g).length,5)
console.log('Verified all 323 monthly values, panel, 64 group combinations, capacity, rulings, METR, forecasts, scene links and assets.')
