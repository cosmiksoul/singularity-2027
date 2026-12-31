// Observations are monthly, Jan 2000 through Nov 2026. A null is an
// unavailable annual comparison. A zero is an observed absence of change.
const limit = Math.log(2)
const memory = 2 ** (-1/2)
const cap = rate => limit * Math.tanh(rate / limit)

export function rebuild(inputs, divisor = inputs.length) {
  let smooth = 0, level = 100
  return inputs[0].rates.map((_, i) => {
    const total = inputs.reduce((sum, row) => sum + cap(row.rates[i] ?? 0), 0) / divisor
    smooth = i === 0 ? total : memory * smooth + (1 - memory) * total
    if (i) level *= Math.exp(smooth / 12)
    return level
  })
}
export const annual = (row, end = -1) => row.at(end)/row.at(end - 12) - 1
export const yearRates = row => [-37, -25, -13, -1].map(end => annual(row, end))

// Log growth is additive. At a fixed divisor each group can be switched
// off independently without affecting contributions from the other groups.
export function contributions(inputs){
  return Array.from(new Set(inputs.map(row=>row.group)),group=>{
    const members=inputs.filter(row=>row.group===group)
    const value=Math.log1p(annual(rebuild(members,inputs.length)))
    return {group,value}
  }).sort((a,b)=>b.value-a.value)
}
export const selectedGrowth=groups=>Math.expm1(groups.reduce((sum,row)=>sum+row.value,0))

export function analyze({index, capacity, rulings}) {
  const {inputs, observed, counts} = index
  const kept = inputs.filter(({rates}) => rates.slice(-49).every(v => v !== null))
  // Keep the entire earlier history to initialize the same two-month smoothing.
  const fixed = rebuild(kept)
  const rates = yearRates(observed)
  const panel = yearRates(fixed)
  const originalWeights = annual(rebuild(kept, inputs.length))
  const faster = kept.filter(row => {
    const contribution = rebuild([row], 40)
    return annual(contribution) > annual(contribution,-13)
  }).length
  const paths = [rates[2], panel[3], rates[3]].map(rate =>
    Array.from({length:13}, (_, i) => observed.at(-1)*(1 + rate)**(i/12)))
  return {observed, counts, inputs, kept, rates, panel, originalWeights, faster, groups:contributions(inputs),
    paths, trails:inputs.flatMap(row=>row.trace || []), capacity, rulings}
}
