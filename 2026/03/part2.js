import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()
let data = input.split('\n')

function checkSquare(grid, top, left, angle, r) {
  return (
    grid[top][left + angle] === '#' &&
    grid[top+r - angle][left] === '#' &&
    grid[top + angle][left+r] === '#' &&
    grid[top+r][left+r - angle] === '#'
  )
}

let count = 0
let maxR = data.length - 1
for (let r = 1; r <= maxR; r++) {
  let maxOff = maxR - r
  for (let top = 0; top <= maxOff; top++) {
    for (let left = 0; left <= maxOff; left++) {
      for (let angle = 0; angle < r; angle++) {
        if (checkSquare(data, top, left, angle, r)) {
          count++
        }
      }
    }
  }
}
console.log(count)
