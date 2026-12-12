import { readFileSync } from 'fs'
import { PriorityQueue } from '@datastructures-js/priority-queue'

let input = (readFileSync('./input.txt') + '').trim()
/*input = `Room "T":

92tt9
2929t
TTt2T
ttt29
99t9t

##.##
##..#
..#..
#...#
##.##


Room "t":

t9tt9
9t2tt
t9t9t
tt22t
9tt29

##.##
##..#
..#..
#..##
##.##


Room "9":

92229
ttt9t
t2ttt
t9t29
9tt9t

##.##
###.#
..#..
#.###
##.##


Room "2":

92299
222t2
222t2
9t222
29229

##.##
#..##
..#..
##..#
##.##`*/

let depth = 9
let rooms = {}
let k = (position) => `${position.x},${position.y}`
let allRooms = input.split('\n\n\n').map(roomInput => {
  const [nameInput, recursiveInput, mundaneInput] = roomInput.split('\n\n')
  let match = /Room "(\w+)":/.exec(nameInput)
  let name = match[1]

  let recursive = recursiveInput.split('\n').map(line => line.split(''))
  let mundane = mundaneInput.split('\n').map(line => line.split(''))

  let mundanePath = (start, end) => steps({
    start,
    heuristicCost: ({ x, y }) => Math.abs(x-end.x) + Math.abs(y-end.y),
    dist: (a, b) => Math.abs(a.x-b.x) + Math.abs(a.y-b.y),
    done: ({ x, y }) => x === end.x && y === end.y,
    ok: ({ x, y }) => mundane[y][x] === '.',
    neighbours: ({ x, y }) => [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([xoff, yoff]) => {
      const nx = x + xoff
      const ny = y + yoff
      return nx >= 0 && ny >= 0 && nx < mundane[0].length && ny < mundane.length
    }),
  })
  const midX = (mundane[0].length - 1) / 2
  const midY = (mundane.length - 1) / 2
  const doors = [
    { x: midX, y: 0 },
    { x: midX, y: mundane.length-1 },
    { x: 0, y: midY },
    { x: mundane[0].length-1, y: midY },
  ]
  let neighbourCosts = {}
  for (let i = 0; i < doors.length; i++) {
    let ki = k(doors[i])
    neighbourCosts[ki] ??= {}
    for (let j = i+1; j < doors.length; j++) {
      let kj = k(doors[j])
      neighbourCosts[kj] ??= {}
      const d = mundanePath(doors[i], doors[j])
      neighbourCosts[ki][kj] = d
      neighbourCosts[kj][ki] = d
    }
  }

  let getNeighbours = (start) => {
    const others = doors.filter(d => d.x !== start.x || d.y !== start.y)
    return others.map(other => ({ ...other, d: neighbourCosts[k(start)][k(other)] }))
  }

  return { name, recursive, mundane, doors, getNeighbours }
})
let roomW = allRooms[0].mundane[0].length
let roomH = allRooms[0].mundane.length
let totalW = Math.pow(roomW, depth+1)
let totalH = Math.pow(roomH, depth+1)

for (const room of allRooms) {
  rooms[room.name] = room
}

// map each room at some expansion level to the other doors it connects to, and
// the distance to it
let summaries = [{}]
for (const room of allRooms) {
  const adj = new Map()
  for (const door of room.doors) {
    const to = room.getNeighbours(door).filter(n => n.d < Infinity).map(({ x, y, d }) => ({ x, y, d }))
    if (to.length > 0) adj.set(k(door), { ...door, to })
  }
  summaries[0][room.name] = adj
  console.log(room.name + '->' + JSON.stringify([ ...adj ]))
}

let summarise = (room, level) => {
  const childSummaries = summaries[level - 1]
  const childSize = Math.pow(roomW, level)
  const size = childSize * roomW

  const nodes = new Map()
  const edges = new Map()
  const connect = (a, b, d) => {
    nodes.set(k(a), a)
    nodes.set(k(b), b)
    if (!edges.has(k(a))) edges.set(k(a), new Map())
    edges.get(k(a)).set(k(b), Math.min(d, edges.get(k(a)).get(k(b)) ?? Infinity))
  }
  for (let cy = 0; cy < room.recursive.length; cy++) {
    for (let cx = 0; cx < room.recursive[cy].length; cx++) {
      const child = childSummaries[room.recursive[cy][cx]]
      const ox = cx * childSize
      const oy = cy * childSize
      for (const { x, y, to } of child.values()) {
        for (const t of to) {
          connect({ x: x + ox, y: y + oy }, { x: t.x + ox, y: t.y + oy }, t.d)
        }
      }
    }
  }
  const childOf = ({ x, y }) => `${Math.floor(x / childSize)},${Math.floor(y / childSize)}`
  for (const node of [...nodes.values()]) {
    for (const [xoff, yoff] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const next = { x: node.x + xoff, y: node.y + yoff }
      if (nodes.has(k(next)) && childOf(node) !== childOf(next)) connect(node, next, 1)
    }
  }

  const onWall = ({ x, y }) => x === 0 || y === 0 || x === size-1 || y === size-1
  const wall = [...nodes.values()].filter(onWall)
  const adj = new Map()
  for (const start of wall) {
    const costs = steps({
      start,
      heuristicCost: () => 0,
      dist: (a, b) => edges.get(k(a)).get(k(b)),
      done: null,
      ok: () => true,
      neighbours: (p) => [...edges.get(k(p)).keys()].map(key => [nodes.get(key).x - p.x, nodes.get(key).y - p.y]),
    })
    const to = wall
      .filter(other => (other.x !== start.x || other.y !== start.y) && costs[k(other)] < Infinity)
      .map(other => ({ x: other.x, y: other.y, d: costs[k(other)] }))
    if (to.length > 0) adj.set(k(start), { ...start, to })
  }
  return adj
}

for (let level = 1; level <= depth; level++) {
  summaries[level] = {}
  for (const room of allRooms) {
    summaries[level][room.name] = summarise(room, level)
  }
}

function steps({ start, heuristicCost, dist, done, ok, neighbours }) {
  let fScore = {}
  let gScore = {}
  let cameFrom = {}
  let openSet = new PriorityQueue((a, b) => a.origFScore - b.origFScore)
  const pushOpenSet = (position) => {
    openSet.push(position)
  }
  const popOpenSet = () => {
    const position = openSet.pop()
    return position
  }

  /*function reconstructPath(position) {
    let current = position
    let total = 0
    while (cameFrom[k(current)]) {
      current = cameFrom[k(current)]
      total++
    }
    return total
  }*/

  pushOpenSet({ position: start, origFScore: heuristicCost(start) })
  gScore[k(start)] = 0
  fScore[k(start)] = heuristicCost(start)
  while (!openSet.isEmpty()) {
    let node = popOpenSet()
    let { position, origFScore } = node
    if (origFScore !== fScore[k(position)]) {
      // Skip stale
      continue
    }
    if (done?.(position)) {
      return gScore[k(position)]
    }
    const add = (nextPosition) => {
      const tentativeGScore = gScore[k(position)] + dist(position, nextPosition)
      if (tentativeGScore < (gScore[k(nextPosition)] ?? Infinity)) {
        cameFrom[k(nextPosition)] = position
        gScore[k(nextPosition)] = tentativeGScore
        fScore[k(nextPosition)] = tentativeGScore + heuristicCost(nextPosition)
        pushOpenSet({ position: nextPosition, origFScore: fScore[k(nextPosition)] })
      }
    }
    for (const [xoff, yoff] of neighbours(position)) {
      let nextX = position.x + xoff
      let nextY = position.y + yoff
      let next = { x: nextX, y: nextY }
      if (!ok(next)) continue
      add(next)
    }
  }
  // if there was no goal we'll return the dists to every cell
  return done ? Infinity : gScore
}

let best = Infinity
for (const { x, to } of summaries[depth].T.values()) {
  if (x !== 0) continue
  for (const t of to) {
    if (t.x === totalW - 1) best = Math.min(best, t.d)
  }
}
console.log(best)