import { readFileSync } from 'fs'

let DEBUG = false

let input =(readFileSync('./input.txt') + '').trim()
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
    checked: {},
  }
}))
const gridStr = () => grid.map((line) => line.map(cell => cell.type).join('')).join('\n')
const printGrid = () => {
  if (DEBUG) console.log('')
  if (DEBUG) console.log(gridStr())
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
const getPossibleTypes = (offsets, possibleOffsets) => Object.keys(connectionsForType)
  .filter((k) =>
    k !== '#' &&
    connectionsForType[k].every(offset => [...offsets, ...possibleOffsets].some((other) => offset[0] === other[0] && offset[1] === other[1]))  &&
    offsets.every(offset => connectionsForType[k].some((other) => offset[0] === other[0] && offset[1] === other[1])))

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

let ready = new Set()
function updateReady() {
  ready = new Set(grid.flatMap(line => line.filter(cell => cell.type === '.' && (cell.possibleConnections.size + cell.connections.size === 2 || cell.connections.size === 2))))
}
updateReady()

let decisions

function hasContradiction(touched) {
  return [...touched].some(c =>
    c.connections.size > 2 ||
    (c.type === '.' && c.connections.size + c.possibleConnections.size < 2))
}

function deduce(touched = new Set()) {
  while (ready.size > 0) {
    const next = ready.values().next().value
    ready.delete(next)
    touched.add(next)

    // console.log('Locking in:')
    // console.log(next)
    if (next.connections.size === 2) {
      for (const neighbour of next.possibleConnections) {
        neighbour.possibleConnections.delete(next)
        touched.add(neighbour)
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
        touched.add(neighbour)
        if (neighbour.possibleConnections.size + neighbour.connections.size === 2 || neighbour.connections.size === 2) {
          ready.add(neighbour)
        }
      }
    }
    next.possibleConnections = new Set()
    next.type = getType([...next.connections].map(({ x, y }) => [x-next.x, y-next.y]))
    if (DEBUG) console.log('\n')
    printGrid()
    if (decisions && hasSmallLoop(next)) {
      if (DEBUG) console.log('loop found! decisioins:' + decisions.length)
      backtrack()
      printGrid()
      return
    }
  }
}

function setType(node, t, touched) {
  node.type = t
  node.checked[t] = true
  touched.add(node)
  for (const [x, y] of connectionsForType[t]) {
    const n = get(node.x+x, node.y+y)
    node.connections.add(n)
    node.possibleConnections.delete(n)
    n.connections.add(node)
    n.possibleConnections.delete(node)
    touched.add(n)
  }
  for (const n of node.possibleConnections) {
    n.possibleConnections.delete(node)
    touched.add(n)
  }
  node.possibleConnections = new Set()
  updateReady()
}

deduce()

function backtrack() {
  const decision = decisions.pop()
  for (const cell of decision.state) {
    const curr = get(cell.x, cell.y)
    for (const key in cell) {
      curr[key] = cell[key]
    }
  }
  get(decision.x, decision.y).checked[decision.type] = true
  updateReady()
}

function hasSmallLoop(start) {
  let totalSize = grid.flat().filter(c => c.type !== '#').length
  let queue = [[undefined, start]]
  let seen = new Set()
  while (queue.length) {
    const [prev, next] = queue.pop()
    seen.add(next)
    for (const c of next.connections) {
      if (c === prev) continue
      if (seen.has(c)) {
        return seen.size < totalSize
      } else {
        queue.push([next, c])
      }
    }
  }
  return false
}

decisions = []
while (grid.flat().some(c => c.type === '.')) {
  let next = grid.flat().find(c => c.type === '.')
  const type = getPossibleTypes([...next.connections].map(c => [c.x-next.x, c.y-next.y]), [...next.possibleConnections].map(c => [c.x-next.x, c.y-next.y])).find(t => !next.checked[t])
  if (!type) {
    // printGrid()
    // console.log(next)
    if (DEBUG) console.log(next)
    if (DEBUG) console.log(`checking ${next.x},${next.y} (checked ${Object.keys(next.checked).join(',')}): no type! decisioins:` + decisions.length)
    backtrack()
    continue
  }
  if (DEBUG) console.log(`${decisions.length}: Trying to set ${next.x},${next.y} to ${type}`)
  decisions.push({
    x: next.x,
    y: next.y,
    type,
    state: grid.flat().map(c => ({
      x: c.x,
      y: c.y,
      type: c.type,
      connections: new Set(c.connections),
      possibleConnections: new Set(c.possibleConnections),
      checked: { ...c.checked }
    }))
  })
  const touched = new Set()
  setType(next, type, touched)
  if (hasSmallLoop(next)) {
    if (DEBUG) console.log('loop found! decisioins:' + decisions.length)
    backtrack()
    printGrid()
  } else {
    deduce(touched)
    if (hasContradiction(touched)) {
      backtrack()
    }
  }
  printGrid()
}

console.log(grid.flatMap(line => line.map(cell => printTime(cell))).reduce((acc, next) => acc + next, 0))
