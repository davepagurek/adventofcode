import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()
/*input = `..........
.|.F..|...
..|....-..
...L.F-..J
L...#...-.
.....-...|
..7#L..|..
|.........
..||..-.-.
..........`*/

const grid = input.split('\n').map((line, y) => line.split('').map((type, x) => {
  return {
    x,
    y,
    type,
    possibleConnections: new Set(),
    connections: new Set(),
  }
}))
const gridStr = () => grid.map((line) => line.map(cell => cell.type).join('')).join('\n')
const printGrid = () => {
  console.log(gridStr())
}
const connectionsForType = {
  '#': [],
  '|': [[0, -1], [0, 1]],
  '-': [[-1, 0], [1, 0]],
  'F': [[1, 0], [0, 1]],
  '7': [[-1, 0], [0, 1]],
  'L': [[0, -1], [1, 0]],
  'J': [[0, -1], [-1, 0]],
}
const possibleConnectionsForType = {
  '.': [[-1, 0], [1, 0], [0, -1], [0, 1]],
}
const getType = (offsets) => Object.keys(connectionsForType).find((k) => offsets.every(offset => connectionsForType[k].some((other) => offset[0] === other[0] && offset[1] === other[1])))

const get = (x, y) => grid[y]?.[x]
const w = grid[0].length
const h = grid.length
for (let x = 0; x < w; x++) {
  for (let y = 0; y < h; y++) {
    const cell = get(x, y)
    for (const [offX, offY] of connectionsForType[cell.type] ?? []) {
      const neighbour = get(x+offX, y+offY)
      if (neighbour && (connectionsForType[neighbour.type] || possibleConnectionsForType[neighbour.type]).some(([offX2, offY2]) => offX2 === -offX && offY2 === -offY)) {
        cell.connections.add(neighbour)
      }
    }
    for (const [offX, offY] of possibleConnectionsForType[cell.type] ?? []) {
      const neighbour = get(x+offX, y+offY)
      if (neighbour && (connectionsForType[neighbour.type] || possibleConnectionsForType[neighbour.type]).some(([offX2, offY2]) => offX2 === -offX && offY2 === -offY)) {
        cell.possibleConnections.add(neighbour)
      }
    }
  }
}
for (let x = 0; x < w; x++) {
  for (let y = 0; y < h; y++) {
    const cell = get(x, y)
    for (const connection of cell.connections) {
      connection.connections.add(cell)
      connection.possibleConnections.delete(cell)
    }
  }
}

let basePrintTimes = {
  '|': 2,
  '-': 3,
  'F': 5,
  '7': 7,
  'L': 11,
  'J': 13,
}
function printTime(cell) {
  let base = basePrintTimes[cell.type]
  if (!base) return 0
  return base * (1 + cell.y + 1000 * cell.x)
}

let ready = new Set(grid.flatMap(line => line.filter(cell => cell.type === '.' && (cell.possibleConnections.size + cell.connections.size === 2 || cell.connections.size === 2))))

function deduce() {
  while (ready.size > 0) {
    const next = ready.values().next().value
    ready.delete(next)

    // console.log('Locking in:')
    // console.log(next)
    if (next.connections.size === 2) {
      for (const neighbour of next.possibleConnections) {
        neighbour.possibleConnections.delete(next)
        if (neighbour.possibleConnections.size + neighbour.connections.size === 2 || neighbour.connections.size === 2) {
          ready.add(neighbour)
        }
      }
      next.possibleConnections = new Set()
    }
    for (const neighbour of next.possibleConnections) {
      next.connections.add(neighbour)
      if (neighbour.type === '.') {
        neighbour.connections.add(next)
        neighbour.possibleConnections.delete(next)
        if (neighbour.possibleConnections.size + neighbour.connections.size === 2 || neighbour.connections.size === 2) {
          ready.add(neighbour)
        }
      }
    }
    next.possibleConnections = new Set()
    next.type = getType([...next.connections].map(({ x, y }) => [x-next.x, y-next.y]))
  }
}

deduce()

console.log(grid.flatMap(line => line.map(cell => printTime(cell))).reduce((acc, next) => acc + next, 0))
