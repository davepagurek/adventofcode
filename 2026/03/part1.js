import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

let data = input.split('\n')

function checkSquare(grid, top, left, r) {
  return (
    grid[top][left] === '#' &&
    grid[top+r][left] === '#' &&
    grid[top][left+r] === '#' &&
    grid[top+r][left+r] === '#'
  )
}

let count = 0
let maxR = data.length - 1
for (let r = 1; r <= maxR; r++) {
  let maxOff = maxR - r
  for (let top = 0; top <= maxOff; top++) {
    for (let left = 0; left <= maxOff; left++) {
      if (checkSquare(data, top, left, r)) {
        count++
      }
    }
  }
}
console.log(count)
