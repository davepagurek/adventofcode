import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

const match = /Seed: ([^\n]+)\nPassword start: (\d+)\nPassword length: (\d+)/.exec(input)
let offset = 100000000000000
let seed = match[1]
let finalStart = parseInt(match[2]) - 1 + offset
let finalEnd = finalStart + parseInt(match[3])

function getCharAtIndex(idx) {
  while (idx >= seed.length) {
    let x = idx - seed.length
    let n = Math.floor((Math.sqrt(2 * x + 0.25) - 0.5)) + 1
    let prev = ((n-1) * n) / 2
    let d = x - prev
    idx = (2 * n - 2) - d
  }
  return seed[idx]
}

let out = ''
for (let i = finalStart; i < finalEnd; i++) {
  out += getCharAtIndex(i)
}
console.log(out)
