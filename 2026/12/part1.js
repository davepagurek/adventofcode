import { readFileSync } from 'fs'
import { PriorityQueue } from '@datastructures-js/priority-queue'

let input = (readFileSync('./input.txt') + '').trim()
input = `Room "T":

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
##.##`

let depth = 8
let rooms = {}
let k = (position) => `${position.x},${position.y}`
let costsCache = {}
let doorsCache = {}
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

  return { name, recursive, mundane, getNeighbours }
})
let roomW = allRooms[0].mundane[0].length
let roomH = allRooms[0].mundane.length
let totalW = Math.pow(roomW, depth+1)
let totalH = Math.pow(roomH, depth+1)

for (const room of allRooms) {
  rooms[room.name] = room
}

// The cell of `room` expanded `d` levels (d = 0 is the room's own mundane grid)
let cellIn = (room, d, { x, y }) => {
  let relativeX = x
  let relativeY = y
  for (let i = 0; i < d; i++) {
    let scaleX = Math.pow(roomW, d - i)
    let scaleY = Math.pow(roomH, d - i)
    let localX = Math.floor(relativeX / scaleX)
    let localY = Math.floor(relativeY / scaleY)
    room = rooms[room.recursive[localY][localX]]
    relativeX -= localX * scaleX
    relativeY -= localY * scaleY
  }
  return room.mundane[relativeY][relativeX]
}

let globalCell = (position) => cellIn(rooms.T, depth, position)

// pass no end to explore everything
let reachedEnd = (end) => end && (({ x, y }) => x === end.x && (end.y === undefined || y === end.y))
let distanceToEnd = (end) => end ? ({ x, y }) => Math.abs(x-end.x) + (end.y === undefined ? 0 : Math.abs(y-end.y)) : () => 0

let leftColumnOffsets = (room, d, height) => {
  const offsets = []
  for (let y = 0; y < height; y++) {
    if (cellIn(room, d, { x: 0, y }) === '.') offsets.push([1, y + 1])
  }
  return offsets
}

let baseRecursivePath = (room, start, end) => {
  let expandedW = roomW * room.recursive[0].length
  let expandedH = roomH * room.recursive.length
  let roomAt = ({ x, y }) => rooms[room.recursive[Math.floor(y / roomH)][Math.floor(x / roomW)]]
  let local = ({ x, y }) => ({ x: x % roomW, y: y % roomH })
  let sameRoom = (a, b) => Math.floor(a.x / roomW) === Math.floor(b.x / roomW) && Math.floor(a.y / roomH) === Math.floor(b.y / roomH)
  return steps({
    start,
    heuristicCost: distanceToEnd(end),
    dist: (a, b) => {
      if (!sameRoom(a, b)) return 1
      const to = local(b)
      return roomAt(a).getNeighbours(local(a)).find(n => n.x === to.x && n.y === to.y).d
    },
    done: reachedEnd(end),
    ok: () => true,
    neighbours: (p) => {
      if (p.x < 0) return leftColumnOffsets(room, 1, expandedH)
      const l = local(p)
      const offsets = roomAt(p).getNeighbours(l).map(n => [n.x - l.x, n.y - l.y])
      for (const [xoff, yoff] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = p.x + xoff
        const ny = p.y + yoff
        if (nx < 0 || ny < 0 || nx >= expandedW || ny >= expandedH) continue
        if (!sameRoom(p, { x: nx, y: ny })) offsets.push([xoff, yoff])
      }
      return offsets
    },
  })
}

let recursivePath = (room, d, start, end) => {
  if (d === 1) return baseRecursivePath(room, start, end)

  let childW = Math.pow(roomW, d)
  let childH = Math.pow(roomH, d)
  let expandedW = childW * room.recursive[0].length
  let expandedH = childH * room.recursive.length
  let childAt = ({ x, y }) => rooms[room.recursive[Math.floor(y / childH)][Math.floor(x / childW)]]
  let local = ({ x, y }) => ({ x: x % childW, y: y % childH })
  let sameChild = (a, b) => Math.floor(a.x / childW) === Math.floor(b.x / childW) && Math.floor(a.y / childH) === Math.floor(b.y / childH)
  let doorsOf = (child) => {
    const key = `${child.name}@${d-1}`
    if (!(key in doorsCache)) {
      const doors = []
      for (let y = 0; y < childH; y++) {
        for (let x = 0; x < childW; x++) {
          if (x !== 0 && y !== 0 && x !== childW-1 && y !== childH-1) continue
          if (cellIn(child, d-1, { x, y }) === '.') doors.push({ x, y })
        }
      }
      doorsCache[key] = doors
    }
    return doorsCache[key]
  }
  // Costs from one door of a child to every cell reachable inside that child
  let costsFrom = (a) => {
    const key = `${childAt(a).name}@${d-1}:${k(local(a))}`
    if (!(key in costsCache)) costsCache[key] = recursivePath(childAt(a), d-1, local(a), null)
    return costsCache[key]
  }
  let dist = (a, b) => sameChild(a, b) ? (costsFrom(a)[k(local(b))] ?? Infinity) : 1
  return steps({
    start,
    heuristicCost: distanceToEnd(end),
    dist,
    done: reachedEnd(end),
    ok: (p) => cellIn(room, d, p) === '.',
    neighbours: (p) => {
      if (p.x < 0) return leftColumnOffsets(room, d, expandedH)
      const l = local(p)
      const offsets = doorsOf(childAt(p))
        .filter(door => door.x !== l.x || door.y !== l.y)
        .map(door => [door.x - l.x, door.y - l.y])
      for (const [xoff, yoff] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = p.x + xoff
        const ny = p.y + yoff
        if (nx < 0 || ny < 0 || nx >= expandedW || ny >= expandedH) continue
        if (!sameChild(p, { x: nx, y: ny })) offsets.push([xoff, yoff])
      }
      return offsets
    },
  })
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

console.log(recursivePath(rooms.T, depth, { x: -1, y: -1 }, { x: totalW - 1 }) - 1)
