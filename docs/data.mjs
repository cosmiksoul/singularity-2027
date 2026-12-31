// The first quarter covered by every source is Q4 2024.
// Keep gaps at the end. Never impute unreported quarters.
export const quarters = ['IV кв. 2024', 'I кв. 2025', 'II кв. 2025', 'III кв. 2025', 'IV кв. 2025',
  'I кв. 2026', 'II кв. 2026', 'III кв. 2026', 'IV кв. 2026']
export const palette = ['#FFBC84','#8FCFFF','#E3A0FA','#F7DE91','#7CDDCB','#B4B7FF']
export const names = ['ИИ · успех 80%', 'ИИ · успех 50%', 'Затраты Alphabet', 'Отправки кода', 'Часы с ИИ', 'Выпуск за час']

// USD millions, purchases of property and equipment. Alphabet Q3 2025 and Q3 2026 exhibits 99.1.
const capital = [14276,17197,22446,23953,27851,35674,44924,51355]
// Global public pushes. Sum reported economies excluding EU, already counted through member states.
const pushes = [167788463,177693914,209236125,214957089,246758015,319841623,407605336]
// RPSGENAIASSISTWRKHRSALL in percent. Latest survey 22 Dec 2026.
const assisted = [4.1045944546,4.6802119542,4.9122605571,5.7326183220,5.5925535261,5.9681858928,6.2716536770,5.3125175000,4.7070780046]
// OPHNFB, 2017 = 100, seasonally adjusted. Release 8 Dec 2026.
const output = [116.978,116.958,118.160,119.464,119.823,120.243,120.862,122.317]
export const num = (x, decimals=1) => x.toLocaleString('ru-RU',{minimumFractionDigits:decimals, maximumFractionDigits:decimals})
export const duration = minutes => Math.floor(Math.round(minutes)/60)+' ч '+String(Math.round(minutes)%60).padStart(2,'0')+' мин'
export const growth = series => series.at(-1)/series.at(-5)
export const index = series => series.map(n=>n/series[0])
export const forecast = (initial, factor, years, speed=1)=>initial*factor**(years*speed)

export function calculate(records) {
  // Maximum of METR point estimates available by release date, separately at each threshold.
  function best(year,quarter,column){
    const end = year+'-'+String(quarter*3).padStart(2,'0')
    return Math.max(...records.filter(row=>row[0].slice(0,7)<=end).map(row=>row[column]))
  }
  const scores = column => quarters.slice(0,7).map((_,i)=>best(2024+Math.floor((i+3)/4),i%4||4,column))
  const p80 = scores(3), p50 = scores(2)
  const raw = [p80,p50,capital,pushes,assisted,output]
  const relative = raw.map(index)
  const factor = growth(p80)
  const prior = best(2024,2,3)
  const backtest = forecast(p80[2],p80[2]/prior,1)
  const scenarios = [0,.5,1].map(speed=>forecast(p80.at(-1),factor,1.5,speed))
  return {raw,relative,factor,prior,backtest,scenarios}
}
