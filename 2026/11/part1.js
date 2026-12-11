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

let instructions = input.split('\n').map(line => {
  const match = /^acc = ([-\w]+) ([+-]) ([-\w]+)(?: if acc ([<>]) ([-\w]+))?$/.exec(line)
  let [_, rawLHS, op, rawRHS, ...rest] = match
  let condOp, comp, rawComp
  if (rest.length > 0) {
    [condOp, rawComp] = rest
    comp = parseInt(rawComp)
  }
  let cond = () => true
  if (condOp === '<') {
    cond = (acc) => acc < comp
  } else if (condOp === '>') {
    cond = (acc) => acc > comp
  }

  let update
  let sign = op === '-' ? -1 : 1
  if (rawLHS === 'acc') {
    let rhs = parseInt(rawRHS)
    update = (acc) => acc + sign * rhs
  } else {
    let lhs = parseInt(rawLHS)
    update = (acc) => lhs + sign * acc
  }

  return (acc) => cond(acc) ? update(acc) : acc
})

let result = instructions.reduce((acc, next) => next(acc), 2026)
console.log(result)
