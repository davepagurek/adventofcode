import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()
/*input = `
acc = acc + 48 if acc < 460
acc = 1538 - acc
acc = 2109 - acc if acc > 1055
acc = acc + 513
acc = acc + -8 if acc > 1554
acc = 3937 - acc
acc = 4773 - acc if acc > 2385
acc = acc + 1 if acc > 2380
acc = 4765 - acc if acc < 2382
acc = acc + -1 if acc < 2384
acc = 4769 - acc if acc < 2385
acc = acc + -359
`.trim()*/

const merge = (intervals) => {
  intervals.sort((a, b) => a[0] - b[0])
  const out = []
  for (const [lo, hi] of intervals) {
    const last = out[out.length - 1]
    if (last && lo <= last[1] + 1) last[1] = Math.max(last[1], hi)
    else out.push([lo, hi])
  }
  return out
}

const clip = (intervals, lo, hi) => intervals
  .map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)])
  .filter(([a, b]) => a <= b)

let total = 0
let queue = []
let instructions = input.split('\n').reverse().map(line => {
  const match = /^acc = ([-\w]+) ([+-]) ([-\w]+)(?: if acc ([<>]) ([-\w]+))?$/.exec(line)
  let [_, rawLHS, op, rawRHS, ...rest] = match
  let condOp, comp, rawComp
  if (rest.length > 0) {
    [condOp, rawComp] = rest
    comp = parseInt(rawComp)
  }
  let cond
  let trueRange = [-Infinity, Infinity]
  let falseRange = [Infinity, -Infinity]
  if (condOp === '<') {
    cond = (acc) => acc < comp
    trueRange[1] = comp - 1
    falseRange = [comp, Infinity]
  } else if (condOp === '>') {
    cond = (acc) => acc > comp
    trueRange[0] = comp + 1
    falseRange = [-Infinity, comp]
  }

  //   acc < k  → true: [-Inf, k-1], false: [k, Inf]
  //   acc > k  → true: [k+1, Inf],  false: [-Inf, k]
  // no cond   → true: [-Inf, Inf], false: empty

  let reverseUpdate, update
  let sign = op === '-' ? -1 : 1
  if (rawLHS === 'acc') {
    let rhs = parseInt(rawRHS)
    reverseUpdate = (acc) => acc - sign * rhs
    update = (acc) => acc + sign * rhs
  } else {
    let lhs = parseInt(rawLHS)
    reverseUpdate = (acc) => (lhs - acc) / (sign * -1)
    update = (acc) => lhs + sign * acc
  }

  const reverseStepInterval = ([lo, hi]) => {
    let bound1 = reverseUpdate(lo)
    let bound2 = reverseUpdate(hi)
    return [Math.min(bound1, bound2), Math.max(bound1, bound2)]
  }


  const fwd = (acc) => (cond?.(acc) ?? true) ? update(acc) : acc
  // const rev = (accs) => accs.flatMap(acc => {
    // let prev = reverseUpdate(acc)
    // return [acc, prev].filter(input => fwd(input) === acc)
  // })
  const rev = (intervals) => merge([
    ...clip(intervals, ...falseRange),
    ...clip(intervals.map(reverseStepInterval), ...trueRange),
  ])

  return {
    fwd,
    rev
  }
})

/*queue.push({ acc: 2026, at: 0 })
while (queue.length > 0) {
  let { acc, at } = queue.pop()
  if (at === instructions.length) {
    console.log(`Found: ${acc}`)
    total++
    continue
  }
  const next = instructions[at].rev([acc])
  for (const val of next) {
    queue.push({ acc: val, at: at + 1 })
  }
}
console.log(total)*/

// let results = instructions
  // .reduce((accs, next) => [...new Set(next.rev(accs))], [2026])
// console.log(results.length)

let results = instructions
  .reduce((accs, next) => next.rev(accs), [[2026, 2026]])
// console.log(results)
console.log(results.reduce((acc, [lo, hi]) => acc + hi - lo + 1, 0))
