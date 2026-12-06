import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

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

function remove(n) {
  graph.delete(n)
  for (const set of graph.values()) {
    set.delete(n)
  }
}

while (graph.size > 1) {
  const edges = [...graph.keys()].filter(k => graph.get(k).size < 4)
  for (const edge of edges) {
    remove(edge)
  }
}

console.log([...graph.keys()][0])
