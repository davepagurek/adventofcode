import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()
/*input = `###################
#@#...#@....#@....#
#.#.#.#.###.#.#####
#...#.#.#.#.#.#...#
#.#####.#.#.#.#.#.#
#....S#...#S#...#S#
###################`*/

let regions = input.split('\n\n').map(region => region.split('\n').map(line => line.split('')))
let k = (x, y) => `${x},${y}`

function steps(region) {
  let get = (x, y) => region[y]?.[x]
  let w = region[0].length
  let h = region.length

  const starts = []
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (get(x,y) === '@') {
        starts.push({ x, y })
      }
    }
  }

  let totalSteps = 0
  for (const start of starts) {
    let next = { x: start.x, y: start.y, steps: 0 }
    let queue = [next]
    let seen = new Set()
    loop: while (true) {
      next = queue.shift()
      if (get(next.x, next.y) === 'S') break
      for (const [xoff, yoff] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nextX = next.x + xoff
        let nextY = next.y + yoff
        let cell = get(nextX, nextY)
        if (!cell) continue
        if (cell === 'S') {
          next = { x: nextX, y: nextY, steps: next.steps + 1 }
          break loop
        } else if (cell === '.') {
          if (seen.has(k(nextX, nextY))) continue
          seen.add(k(nextX, nextY))
          queue.push({ x: nextX, y: nextY, steps: next.steps + 1 })
        }
      }
    }
    totalSteps += next.steps
  }
  return totalSteps
}

console.log(regions.map(steps).reduce((acc, next) => acc*next, 1))
