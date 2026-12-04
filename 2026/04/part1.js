import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()
let codes = input.split('\n')

function numInstructions(code) {
  for (let seqLen = 1; seqLen < code.length; seqLen++) {
    let ok = true
    for (let i = 0; i < seqLen; i++) {
      let val = '?'
      for (let idx = i; idx < code.length; idx += seqLen) {
        let nextVal = code[idx]
        if (val !== nextVal && val !== '?' && nextVal !== '?') {
          ok = false
          break
        }
        if (val === '?') {
          val = nextVal
        }
      }
      if (!ok) break
    }
    if (ok) return seqLen
  }
  return code.length
}

let sum = 0
for (const code of codes) {
  sum += numInstructions(code)
}
console.log(sum)
