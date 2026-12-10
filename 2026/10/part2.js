import { readFileSync } from 'fs'
import { PriorityQueue } from '@datastructures-js/priority-queue'

let input = (readFileSync('./input.txt') + '').trim()
/*input = `###################
#@#...#@....#@....#
#.#.#.#.###.#.#####
#...#.#.#.#.#.#...#
#.#####.#.#.#.#.#.#
#....S#...#S#...#S#
###################`*/

let regions = input.split('\n\n').map(region => region.split('\n').map(line => line.split('')))
let k = (positions) => positions.map(pos => `${pos.x},${pos.y}`).join(';')

function steps(region) {
  let get = (x, y) => region[y]?.[x]
  let w = region[0].length
  let h = region.length

  const starts = []
  const ends = []
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (get(x,y) === '@') {
        starts.push({ x, y })
      } else if (get(x,y) === 'S') {
        ends.push({ x, y })
      }
    }
  }

  let fScore = {}
  let gScore = {}
  let cameFrom = {}
  let openSet = new PriorityQueue((a, b) => a.origFScore - b.origFScore)
  const pushOpenSet = (positions) => {
    openSet.push(positions)
  }
  const popOpenSet = () => {
    const positions = openSet.pop()
    return positions
  }

  function reconstructPath(positions) {
    let current = positions
    let total = 0
    while (cameFrom[k(current)]) {
      current = cameFrom[k(current)]
      total++
    }
    return total
  }

  function heuristicCost(positions) {
    return positions.map(pos => {
      let distsToEnd = ends.map(end => Math.abs(pos.x-end.x) + Math.abs(pos.y-end.y))
      return Math.min(...distsToEnd)
    }).reduce((acc, next) => Math.max(acc, next))
  }

  pushOpenSet({ positions: starts, origFScore: heuristicCost(starts) })
  gScore[k(starts)] = 0
  fScore[k(starts)] = heuristicCost(starts)
  while (!openSet.isEmpty()) {
    let { positions, origFScore } = popOpenSet()
    if (origFScore !== fScore[k(positions)]) {
      // Skip stale
      continue
    }
    if (positions.every(pos => get(pos.x, pos.y) === 'S')) {
      return reconstructPath(positions)
    }
    for (const [xoff, yoff] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let nextPositions = positions.map(({ x, y }) => {
        let nextX = x + xoff
        let nextY = y + yoff
        let cell = get(nextX, nextY)
        if (!cell || cell === '#') {
          return { x, y }
        } else {
          return { x: nextX, y: nextY }
        }
      })
      const tentativeGScore = gScore[k(positions)] + 1
      if (tentativeGScore < (gScore[k(nextPositions)] ?? Infinity)) {
        cameFrom[k(nextPositions)] = positions
        gScore[k(nextPositions)] = tentativeGScore
        fScore[k(nextPositions)] = tentativeGScore + heuristicCost(nextPositions)
        pushOpenSet({ positions: nextPositions, origFScore: fScore[k(nextPositions)] })
      }
    }
  }
  return Infinity
}

const regionSteps = regions.map(steps)
console.log(regionSteps.reduce((acc, next) => acc*next, 1))
