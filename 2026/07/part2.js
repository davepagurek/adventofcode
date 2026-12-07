import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

import Constrained from 'constrained'
const system = new Constrained.System()
const vars = {}
const results = {}

let nextId = 0
let obj = 0
function getVar(name) {
  if (!vars[name]) {
    results[name] = {
      x: 0,
      y: 0,
    }
    const id = nextId++
    system.addVariable('x' + id, results[name], 'x')
    system.addVariable('y' + id, results[name], 'y')
    const x = system.getVariable('x' + id)
    const y = system.getVariable('y' + id)
    vars[name] = { x, y }
    obj = Constrained.plus(obj, Constrained.plus(x, y))
  }
  return vars[name]
}

for (const line of input.split('\n')) {
  const [name, instruction] = line.split(' is ')
  const a = getVar(name)
  if (instruction.startsWith('between')) {
    const match = /^between (\w+) and (\w+)$/.exec(instruction)
    const b = getVar(match[1])
    const c = getVar(match[2])
    system.addConstraint(Constrained.equals(a.x, Constrained.dividedBy(Constrained.plus(b.x, c.x), 2)))
    system.addConstraint(Constrained.equals(a.y, Constrained.dividedBy(Constrained.plus(b.y, c.y), 2)))
  } else if (instruction.startsWith('at')) {
    const [rawX, rawY] = instruction.slice(3).split(',')
    const x = parseInt(rawX)
    const y = parseInt(rawY)
    system.addConstraint(Constrained.equals(a.x, x))
    system.addConstraint(Constrained.equals(a.y, y))
  } else {
    const match = /^([+-])(\d+),([+-])(\d+) from (\w+)$/.exec(instruction)
    const signX = match[1] === '+' ? 1 : -1
    const signY = match[3] === '+' ? 1 : -1
    const x = signX * parseInt(match[2])
    const y = signY * parseInt(match[4])
    const ref = getVar(match[5])
    system.addConstraint(Constrained.equals(a.x, Constrained.plus(ref.x, x)))
    system.addConstraint(Constrained.equals(a.y, Constrained.plus(ref.y, y)))
  }
}

system.minimize(obj).resolve()
console.log(results.X.x + ',' + results.X.y)
