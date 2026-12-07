import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

const coords = {}
const coordCache = {}

const checking = {}
let depth = 0
function getCoord(name) {
  if (coordCache[name] === undefined) {
    let indent = ''
    for (let i = 0; i < depth; i++) {
      indent += '  '
    }
    console.log(indent + 'Checking ' + name)
    if (checking[name]) throw 'loop'
    checking[name] ??= 0
    checking[name]++
    try {
      for (const coord of coords[name]) {
        depth++
        try {
          coordCache[name] = coord.run()
          break
        } catch (e) {
          if (e !== 'loop') throw e
        } finally {
          depth--
        }
      }
    } finally {
      checking[name]--
    }
  }
  return coordCache[name]
}

function mix(a, b, t) {
  return [a[0]*(1-t)+b[0]*t, a[1]*(1-t)+b[1]*t]
}
function add(a, b) {
  return [a[0]+b[0], a[1]+b[1]]
}
function sub(a, b) {
  return [a[0]-b[0], a[1]-b[1]]
}
function mult(a, k) {
  return [a[0]*k, a[1]*k]
}

for (const line of input.split('\n')) {
  const [name, instruction] = line.split(' is ')
  coords[name] ??= []
  if (instruction.startsWith('between')) {
    const match = /^between (\w+) and (\w+)$/.exec(instruction)
    coords[name].push({
      run: () => mix(getCoord(match[1]), getCoord(match[2]), 0.5),
      deps: [match[1], match[2]],
      type: 'BETWEEN',
    })
    coords[match[1]] ??= []
    coords[match[2]] ??= []
    coords[match[1]].push({
      run: () => add(
        getCoord(match[2]),
        mult(sub(getCoord(name), getCoord(match[2])), 2)
      ),
      deps: [name, match[2]],
      type: 'BETWEEN',
    })
    coords[match[2]].push({
      run: () => add(
        getCoord(match[1]),
        mult(sub(getCoord(name), getCoord(match[1])), 2)
      ),
      deps: [name, match[1]],
      type: 'BETWEEN',
    })
  } else if (instruction.startsWith('at')) {
    const [rawX, rawY] = instruction.slice(3).split(',')
    const x = parseInt(rawX)
    const y = parseInt(rawY)
    coordCache[name] = [x, y]
  } else {
    const match = /^([+-])(\d+),([+-])(\d+) from (\w+)$/.exec(instruction)
    const signX = match[1] === '+' ? 1 : -1
    const signY = match[3] === '+' ? 1 : -1
    const x = signX * parseInt(match[2])
    const y = signY * parseInt(match[4])
    const ref = match[5]
    coords[name].push({ run: () => add(getCoord(ref), [x, y]), deps: [ref], type: 'OFFSET' })
    coords[ref] ??= []
    coords[ref].push({ run: () => add(getCoord(name), [-x, -y]), deps: [name], type: 'OFFSET' })
  }
}

const needed = new Set(Object.keys(coords))
for (const k in coordCache) {
  needed.delete(k)
}

console.log('FQNF: ' + JSON.stringify(coords['FQNF']))
while (needed.has('X')) {
  const next = Object.keys(coords)
    .filter(k => needed.has(k))
    .flatMap(k => coords[k].map((v) => [k, v]))
    .filter(([k, v]) => v.deps.every(dep => !needed.has(dep)))
  if (next.length === 0) break

  for (const [k, v] of next) {
    console.log(`Evaluating ${k}, deps: ${v.deps.join(',')}`)
    coordCache[k] = v.run()
    needed.delete(k)
    for (const other of needed) {
      for (const otherV of coords[other]) {
        otherV.deps = otherV.deps.filter(dep => dep !== k)
      }
    }
  }
}
for (const k of needed) {
  console.log(k + ': ' + JSON.stringify(coords[k]))
}
console.log(getCoord('X'))
