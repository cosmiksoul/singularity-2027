import { strict as assert } from 'node:assert'
import { readFileSync, statSync } from 'node:fs'
import { calculate, forecast, growth, index, duration } from '../docs/data.mjs'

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
assert.equal((html.match(/<section /g)||[]).length,8)
for(const [,path] of html.matchAll(/(?:src|href)="((?:assets\/|site\.|story\.)[^"]+)"/g)){
  assert.ok(statSync(new URL('../docs/'+path,import.meta.url)).size>100,path)
}
assert.ok(!html.includes('.mp4'))
assert.ok(html.includes('https://cosmiksoul.github.io/singularity-2027/assets/share.jpg'))
console.log('Verified observations, year-over-year comparisons, backtest, three scenarios, chart scale and local assets.')
