import { readFileSync } from 'fs'

let rawProgram = (readFileSync('./input.txt') + '').trim()

let ring = 'roygbv'
let program = rawProgram.split('').map(char => ring.indexOf(char))

let ringSize = ring.length

function stateDist(prev, next) {
  if (next <= prev) {
    return ringSize - prev + next
  } else {
    return next - prev
  }
}

const included = new Set(program)
let last = 0
let order = []
while (included.size > 0) {
  const curr = [...included]
  const dists = curr.map(s => stateDist(last, s))
  let max = Math.max(...dists)
  let maxState = curr[dists.indexOf(max)]
  order.push(maxState)
  included.delete(maxState)
}

// console.log(order.map(s => ring[s]))
program.sort((a, b) => order.indexOf(a) - order.indexOf(b))

// console.log(program.map(idx => ring[idx]).join(''))

let dist = 0
let currentState = 0
for (const next of program) {
  dist += stateDist(currentState, next)
  currentState = next
}
console.log(dist)
