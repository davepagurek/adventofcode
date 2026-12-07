import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

const coords = {}

function mix(a, b, t) {
  return [a[0]*(1-t)+b[0]*t, a[1]*(1-t)+b[1]*t]
}
function add(a, b) {
  return [a[0]+b[0], a[1]+b[1]]
}

for (const line of input.split('\n')) {
  const [name, instruction] = line.split(' is ')
  if (instruction.startsWith('between')) {
    const match = /^between (\w+) and (\w+)$/.exec(instruction)
    coords[name] = () => mix(coords[match[1]](), coords[match[2]](), 0.5)
  } else if (instruction.startsWith('at')) {
    const [rawX, rawY] = instruction.slice(3).split(',')
    const x = parseInt(rawX)
    const y = parseInt(rawY)
    coords[name] = () => [x, y]
  } else {
    const match = /^([+-])(\d+),([+-])(\d+) from (\w+)$/.exec(instruction)
    const signX = match[1] === '+' ? 1 : -1
    const signY = match[3] === '+' ? 1 : -1
    const x = signX * parseInt(match[2])
    const y = signY * parseInt(match[4])
    const ref = match[5]
    coords[name] = () => add(coords[ref](), [x, y])
  }
}

const out = coords.SHOVEL()
console.log(out.join(','))
