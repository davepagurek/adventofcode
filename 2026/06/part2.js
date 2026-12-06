import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

let anchors = {
  1: [47, 30],
  2: [29, 59],
  3: [56, 35]
}

let graph = new Map()
for (const line of input.split('\n')) {
  const [first, rest] = line.split('-')
  let firstSet = graph.get(first) ?? new Set()
  graph.set(first, firstSet)
  const connections = rest.split(',')
  for (const connection of connections) {
    let connectionSet = graph.get(connection) ?? new Set()
    graph.set(connection, connectionSet)
    firstSet.add(connection)
    connectionSet.add(first)
  }
}

let fullGraph = new Map()
for (const [key, value] of graph.entries()) {
  fullGraph.set(key, new Set(value))
}
function remove(n) {
  graph.delete(n)
  for (const set of graph.values()) {
    set.delete(n)
  }
}

let rings = []
while (graph.size > 1) {
  const edges = [...graph.keys()].filter(k => graph.get(k).size < 4)
  rings.push(edges)
  for (const edge of edges) {
    remove(edge)
  }
}
rings.reverse()

const coords = {}
const occupied = {}
const middle = [...graph.keys()][0]
coords[middle] = [0, 0]

function setOccupied(x, y, key) {
  occupied[x] ??= {}
  occupied[x][y] = key
}

setOccupied(0, 0, middle)
let prevRing = [middle]
let r = 0
for (const ring of rings) {
  const positions = []
  for (let v = 0; v < r+1; v++) positions.push([v, -r-1])
  for (let v = -r-1; v < r+1; v++) positions.push([r+1, v])
  for (let v = r+1; v > -r-1; v--) positions.push([v, r+1])
  for (let v = r+1; v > -r-1; v--) positions.push([r-1, v])
  for (let v = -r-1; v < 0; v++) positions.push([v, -r-1])

  let initial = ring.find(k => fullGraph.get(k).has(prevRing[0]))
  let remaining = new Set(ring.filter(k => k !== initial))
  let sorted = [initial]
  while (remaining.size > 0) {
    let next = [...remaining].find(k => fullGraph.get(sorted.at(-1)).has(k))
    remaining.delete(next)
    sorted.push(next)
  }
  for (let i = 0; i < sorted.length; i++) {
    setOccupied(...positions[i], sorted[i])
    coords[sorted[i]] = positions[i]
  }
  r++
  prevRing = sorted
}

let finalTransform = null
let getCoord = (k, t) => t(coords[k])
const expectedDiff12 = [anchors['1'][0] - anchors['2'][0], anchors['1'][1] - anchors['2'][1]]
const expectedDiff13 = [anchors['1'][0] - anchors['3'][0], anchors['1'][1] - anchors['3'][1]]
for (const rotate of [false, true]) {
  for (let flipX of [false, true]) {
    for (let flipY of [false, true]) {
      let transform = (coord) => coord
      if (rotate) {
        let prev = transform
        transform = (coord) => prev([coord[1], -coord[0]])
      }
      if (flipX) {
        let prev = transform
        transform = (coord) => prev([-coord[0], coord[1]])
      }
      if (flipY) {
        let prev = transform
        transform = (coord) => prev([coord[0], -coord[1]])
      }
      const c1 = getCoord('1', transform)
      const c2 = getCoord('2', transform)
      const c3 = getCoord('3', transform)
      const realDiff12 = [c1[0] - c2[0], c1[1] - c2[1]]
      const realDiff13 = [c1[0] - c3[0], c1[1] - c3[1]]
      if (expectedDiff12[0] === realDiff12[0] && expectedDiff12[1] === realDiff12[1] && expectedDiff13[0] === realDiff13[0] && expectedDiff13[1] === realDiff13[1]) {
        finalTransform = transform
        break
      }
    }
    if (finalTransform) break
  }
  if (finalTransform) break
}
let new1 = getCoord('1', finalTransform)
let offset = anchors['1'].map((v, i) => v - new1[i])
let coord2026 = getCoord('2026', finalTransform)
console.log(`${coord2026[0]+offset[0]},${coord2026[1]+offset[1]}`)
