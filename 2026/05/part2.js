import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

let buttons = input.split(/\s+/).map((txt) => {
  let inner = txt.slice(1, -1)
  if (inner[0] === '*') {
    let n = parseInt(inner.slice(1))
    return (prev) => prev * n
  } else if (inner[0] === '/') {
    let n = parseInt(inner.slice(1))
    return (prev) => Math.floor(prev / n)
  } else if (inner.includes('->')) {
    let [a, b] = inner.split('->')
    return (prev) => parseInt(`${prev}`.replace(new RegExp(a, 'g'), b))
  } else if (inner === 'oct') {
    return (prev) => parseInt(prev.toString(8))
  } else if (inner === 'bksp') {
    return (prev) => Math.floor(prev / 10)
  } else {
    let n = parseInt(inner)
    return (prev) => prev * 10 + n
  }
})

let vals = new Set([0])
while (true) {
  let next = new Set()
  for (const val of vals) {
    for (const button of buttons) {
      let res = button(val)
      if (`${res}`.length > 4) {
        next.add(val)
      } else {
        next.add(res)
      }
    }
  }

  if (vals.size === next.size && [...vals].every(v => next.has(v))) {
    break
  } else {
    vals = next
  }
}

let sum = 0
for (const val of vals) {
  sum += val
}
console.log(sum)
