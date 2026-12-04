import { readFileSync } from 'fs'

let rawProgram = (readFileSync('./input.txt') + '').trim()

let ring = 'roygbv'
let program = rawProgram.split('').map(char => ring.indexOf(char))

let ringSize = ring.length
let dist = 0
let currentState = 0
for (const next of program) {
  if (next <= currentState) {
    dist += ringSize - currentState + next
  } else {
    dist += next - currentState
  }
  currentState = next
}
console.log(dist)
