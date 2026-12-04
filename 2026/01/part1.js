import { readFileSync } from 'fs'

const f = (readFileSync('./input.txt') + '').trim()
const numbers = f.split('\n')
const buckets = {}
for (const num of numbers) {
  buckets[num] = (buckets[num] || 0) + 1
}

const keys = Object.keys(buckets).sort((a, b) => buckets[b] - buckets[a])
const topProduct = keys.slice(0, 3).map(k => parseInt(k)).reduce((acc, next) => acc * next, 1)
console.log(topProduct)
