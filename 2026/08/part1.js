import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

const match = /Seed: ([^\n]+)\nPassword start: (\d+)\nPassword length: (\d+)/.exec(input)
let str = match[1]
const finalStart = parseInt(match[2]) - 1
const finalEnd = finalStart + parseInt(match[3])

for (let n = 1; str.length < finalEnd; n++) {
  str += str.slice(n-1, n+n-1).split('').reverse().join('')
}
let out = str.slice(finalStart, finalEnd)
console.log(out)
