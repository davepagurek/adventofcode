import { readFileSync } from 'fs'

let input = (readFileSync('./input.txt') + '').trim()

export class QPVariable {
  constructor(solver) {
    this.solver = solver
    solver.variables.push(this)
    this.index = solver.variables.length
  }

  value() {
    if (!this.solver.solution) {
      throw new Error(
        'The solver must find a solution before getting variable values!',
      )
    }
    return this.solver.solution[this.index]
  }

  add(other) {
    return this.solver.toTerms(this).add(other)
  }
  sub(other) {
    return this.solver.toTerms(this).sub(other)
  }
  mult(other) {
    return this.solver.toTerms(this).mult(other)
  }
  div(other) {
    return this.solver.toTerms(this).div(other)
  }
  gt(other) {
    return this.solver.toTerms(this).gt(other)
  }
  lt(other) {
    return this.solver.toTerms(this).lt(other)
  }
  eq(other) {
    return this.solver.toTerms(this).eq(other)
  }
}

/**
 * A data structure containing terms, where we want the
 * sum of the terms to be >= 0 (op 'gt') or = 0 (op 'eq').
 */
export class QPConstraint {
  constructor(solver, op, term) {
    this.solver = solver
    this.op = op
    this.term = term
  }
}

// An expression is a number, a QPVariable, or a QPTerms

export class QPTerms {
  constructor(solver) {
    this.solver = solver

    /**
     * A matrix of multipliers for each term which will get summed together.
     * The 0th row/column represents 1, and the
     * ith row/column represents the variable x_i (where i is 1-indexed -- there
     * is no x_0.)
     *
     * For example:
     * terms[0][0] = 2 represents 2
     * terms[1][0] = 3 represents 3 x_1
     * terms[2][1] = 4 represents 4 x_2 x_1
     * terms[2][2] = 4 represents 4 x_2^2
     *
     * Indices should always go in descending order. e.g. terms[2][1] is valid,
     * and although terms[1][2] would be mathematically equivalent, it should be
     * unused.
     */
    this.terms = []
  }

  clone() {
    const other = new QPTerms(this.solver)
    other.terms = this.terms.map((col) => col && [...col])
    return other
  }

  addTerms(other) {
    for (let i = 0; i < other.terms.length; i++) {
      this.terms[i] = this.terms[i] || []
      const col = other.terms[i] || []
      for (let j = 0; j < col.length; j++) {
        this.terms[i][j] = this.terms[i][j] || 0
        this.terms[i][j] += col[j] || 0
      }
    }
    return this
  }

  addVariable(other) {
    this.terms[other.index] = this.terms[other.index] || []
    this.terms[other.index][0] = this.terms[other.index][0] || 0
    this.terms[other.index][0]++
    return this
  }

  addConstant(other) {
    this.terms[0] = this.terms[0] || []
    this.terms[0][0] = this.terms[0][0] || 0
    this.terms[0][0] += other
    return this
  }

  multiplyConstant(other) {
    for (let i = 0; i < this.terms.length; i++) {
      if (!this.terms[i]) continue
      for (let j = 0; j < this.terms[i].length; j++) {
        this.terms[i][j] = (this.terms[i][j] || 0) * other
      }
    }
    return this
  }

  multiplyVariable(other) {
    const oldTerms = this.terms
    this.terms = []
    for (let i = 0; i < oldTerms.length; i++) {
      if (!oldTerms[i]) continue
      for (let j = 0; j < oldTerms[i].length; j++) {
        if (oldTerms[i][j] && i !== 0 && j !== 0) {
          throw new Error("Can't perform multiplication, would be cubic!")
        }
        const oldVarIdx = Math.max(i, j) // At least one of these is 0, grab the other
        const newVarIdx = other.index
        const a = Math.max(oldVarIdx, newVarIdx)
        const b = Math.min(oldVarIdx, newVarIdx)

        this.terms[a] = this.terms[a] || []
        this.terms[a][b] = this.terms[a][b] || 0
        this.terms[a][b] = oldTerms[i][j]
      }
    }
    return this
  }

  multiplyTerms(other) {
    const resultTerms = []

    for (let i = 0; i < this.terms.length; i++) {
      const rowA = this.terms[i]
      if (!rowA) continue
      for (let j = 0; j < rowA.length; j++) {
        const coeffA = rowA[j]
        if (!coeffA) continue

        for (let k = 0; k < other.terms.length; k++) {
          const rowB = other.terms[k]
          if (!rowB) continue
          for (let l = 0; l < rowB.length; l++) {
            const coeffB = rowB[l]
            if (!coeffB) continue

            // Combine indices
            const indices = [i, j, k, l].filter((idx) => idx !== 0)
            if (indices.length > 2) {
              throw new Error('Multiplying terms would result in cubic term')
            }

            let a = 0,
              b = 0
            if (indices.length === 2) {
              ;[a, b] = indices.sort((a, b) => b - a)
            } else if (indices.length === 1) {
              a = indices[0]
              b = 0
            }

            resultTerms[a] = resultTerms[a] || []
            resultTerms[a][b] = (resultTerms[a][b] || 0) + coeffA * coeffB
          }
        }
      }
    }

    this.terms = resultTerms
    return this
  }

  divideTerms(other) {
    // Identify single non-zero divisor term
    let divisorCoeff = 0
    let divisorI = -1,
      divisorJ = -1

    for (let i = 0; i < other.terms.length; i++) {
      const row = other.terms[i]
      if (!row) continue
      for (let j = 0; j < row.length; j++) {
        const coeff = row[j]
        if (!coeff) continue
        if (divisorCoeff !== 0) {
          throw new Error(
            'Division would produce a rational expression (multiple divisor terms)',
          )
        }
        divisorCoeff = coeff
        divisorI = i
        divisorJ = j
      }
    }

    if (divisorCoeff === 0) {
      throw new Error('Cannot divide by zero')
    }

    const divisorVars = []
    if (divisorI !== 0) divisorVars.push(divisorI)
    if (divisorJ !== 0) divisorVars.push(divisorJ)

    const resultTerms = []

    for (let i = 0; i < this.terms.length; i++) {
      const row = this.terms[i]
      if (!row) continue
      for (let j = 0; j < row.length; j++) {
        const coeff = row[j]
        if (!coeff) continue

        const termVars = []
        if (i !== 0) termVars.push(i)
        if (j !== 0) termVars.push(j)

        // Create a combined list of variables in this term
        const totalVars = termVars.concat(divisorVars.map((v) => -v))

        // Count occurrences: positive count means leftover variables in numerator
        const varCounts = new Map()
        for (const v of totalVars) {
          const absV = Math.abs(v)
          const sign = v > 0 ? 1 : -1
          varCounts.set(absV, (varCounts.get(absV) || 0) + sign)
        }

        // Ensure no variable count goes negative
        for (const [v, count] of varCounts.entries()) {
          if (count < 0) {
            throw new Error(
              `Cannot divide term (${i},${j}) by divisor (${divisorI},${divisorJ}), would create negative power of x_${v}`,
            )
          }
        }

        // Extract remaining variables after division
        const remainingVars = []
        for (const [v, count] of varCounts.entries()) {
          for (let c = 0; c < count; c++) remainingVars.push(v)
        }

        let a = 0,
          b = 0
        if (remainingVars.length === 2) {
          ;[a, b] = remainingVars.sort((a, b) => b - a)
        } else if (remainingVars.length === 1) {
          a = remainingVars[0]
          b = 0
        }

        resultTerms[a] = resultTerms[a] || []
        resultTerms[a][b] = (resultTerms[a][b] || 0) + coeff / divisorCoeff
      }
    }

    this.terms = resultTerms
    return this
  }

  divideConstant(value) {
    if (value === 0) throw new Error('Cannot divide by zero')

    for (let i = 0; i < this.terms.length; i++) {
      const row = this.terms[i]
      if (!row) continue
      for (let j = 0; j < row.length; j++) {
        if (row[j] !== undefined && row[j] !== 0) {
          row[j] /= value
        }
      }
    }
    return this
  }

  divideVariable(variable) {
    const divisor = new QPTerms(this.solver)
    divisor.terms[variable.index] = divisor.terms[variable.index] || []
    divisor.terms[variable.index][0] = 1
    return this.divideTerms(divisor)
  }

  add(other) {
    if (other instanceof QPTerms) {
      return this.addTerms(other)
    } else if (other instanceof QPVariable) {
      return this.addVariable(other)
    } else {
      return this.addConstant(other)
    }
  }

  mult(other) {
    if (other instanceof QPTerms) {
      return this.multiplyTerms(other)
    } else if (other instanceof QPVariable) {
      return this.multiplyVariable(other)
    } else {
      return this.multiplyConstant(other)
    }
  }

  sub(other) {
    return this.add(new QPTerms(this.solver).add(other).mult(-1))
  }

  div(other) {
    if (other instanceof QPTerms) {
      return this.divideTerms(other)
    } else if (other instanceof QPVariable) {
      return this.divideVariable(other)
    } else {
      return this.divideConstant(other)
    }
  }

  gt(other) {
    return new QPConstraint(this.solver, 'gt', this.clone().sub(other))
  }

  lt(other) {
    return new QPConstraint(this.solver, 'gt', this.clone().sub(other).mult(-1))
  }

  eq(other) {
    return new QPConstraint(this.solver, 'eq', this.clone().sub(other))
  }
}

export class QPSolver {
  constructor() {
    this.variables = []
    this.constraints = []
    this.solution = undefined
  }

  createVariable() {
    return new QPVariable(this)
  }

  toTerms(other) {
    if (other instanceof QPTerms) {
      return other
    } else if (other instanceof QPVariable) {
      return new QPTerms(this).addVariable(other)
    } else {
      return new QPTerms(this).addConstant(other)
    }
  }

  add(a, b) {
    return this.toTerms(a).clone().add(b)
  }

  sub(a, b) {
    return this.toTerms(a).clone().sub(b)
  }

  mult(a, b) {
    return this.toTerms(a).clone().mult(b)
  }

  div(a, b) {
    return this.toTerms(a).clone().div(b)
  }

  addConstraint(c) {
    this.constraints.push(c)
  }

  /**
   * The constraints as a dense augmented matrix for the linear system
   * A x = b, one row per equality constraint. Row r has n + 1 entries:
   * the coefficient of x_(i+1) at column i, then b at column n.
   */
  toMatrix() {
    const n = this.variables.length
    return this.constraints.map((c) => {
      const row = Array(n + 1).fill(0)
      const terms = c.term.terms
      for (let i = 1; i < terms.length; i++) {
        const coeff = terms[i]?.[0]
        if (coeff) row[i - 1] = coeff
        for (let j = 1; j < (terms[i]?.length ?? 0); j++) {
          if (terms[i][j]) {
            throw new Error('Constraint contains quadratic terms, which are unsupported.')
          }
        }
      }
      // The constraint reads (sum of terms) + constant = 0, so b = -constant
      row[n] = -(terms[0]?.[0] || 0)
      return row
    })
  }
}

const solver = new QPSolver()
const vars = {}

// Each point gets one variable per axis
function getVar(name) {
  if (!vars[name]) {
    vars[name] = {
      x: solver.createVariable(),
      y: solver.createVariable(),
    }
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
    solver.addConstraint(a.x.eq(b.x.add(c.x).div(2)))
    solver.addConstraint(a.y.eq(b.y.add(c.y).div(2)))
  } else if (instruction.startsWith('at')) {
    const [rawX, rawY] = instruction.slice(3).split(',')
    const x = parseInt(rawX)
    const y = parseInt(rawY)
    solver.addConstraint(a.x.eq(x))
    solver.addConstraint(a.y.eq(y))
  } else {
    const match = /^([+-])(\d+),([+-])(\d+) from (\w+)$/.exec(instruction)
    const signX = match[1] === '+' ? 1 : -1
    const signY = match[3] === '+' ? 1 : -1
    const x = signX * parseInt(match[2])
    const y = signY * parseInt(match[4])
    const ref = getVar(match[5])
    solver.addConstraint(a.x.eq(ref.x.add(x)))
    solver.addConstraint(a.y.eq(ref.y.add(y)))
  }
}

function findPivot(matrix, col, startRow) {
  for (let r = startRow; r < matrix.length; r++) {
    if (matrix[r][col] !== 0) return r
  }
  return -1
}

function normalizeRow(matrix, row, col) {
  const pivot = matrix[row][col]
  for (let k = col; k < matrix[row].length; k++) {
    matrix[row][k] /= pivot
  }
}

function clearColumn(matrix, pivotRow, col) {
  for (let r = 0; r < matrix.length; r++) {
    if (r === pivotRow) continue
    const factor = matrix[r][col]
    if (factor === 0) continue
    for (let k = col; k < matrix[r].length; k++) {
      matrix[r][k] -= factor * matrix[pivotRow][k]
    }
  }
}

function eliminate(matrix) {
  const numCols = matrix[0].length - 1
  const pivotRows = []
  let nextRow = 0
  for (let col = 0; col < numCols && nextRow < matrix.length; col++) {
    const pivot = findPivot(matrix, col, nextRow)
    if (pivot === -1) continue
    ;[matrix[nextRow], matrix[pivot]] = [matrix[pivot], matrix[nextRow]]
    normalizeRow(matrix, nextRow, col)
    clearColumn(matrix, nextRow, col)
    pivotRows[col] = nextRow
    nextRow++
  }
  return pivotRows
}

const matrix = solver.toMatrix()
console.log(`${matrix.length} equations, ${solver.variables.length} variables`)

const pivotRows = eliminate(matrix)

function valueOf(variable) {
  const col = variable.index - 1
  const row = pivotRows[col]
  return matrix[row][matrix[row].length - 1]
}

console.log(valueOf(vars.X.x) + ',' + valueOf(vars.X.y))
