import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const questions = JSON.parse(fs.readFileSync(path.join(root, 'src/data/questions.json'), 'utf8'))
const typesData = JSON.parse(fs.readFileSync(path.join(root, 'src/data/types.json'), 'utf8'))
const standardTypes = typesData.standard
const specialTypes = typesData.special

function tieBreak(value) {
  if (value === 'M') return 0
  if (value === 'H') return 1
  return 2
}

function resolveDimensions(answers) {
  const votes = Array.from({ length: 15 }, () => ({ H: 0, M: 0, L: 0 }))

  for (const question of questions) {
    const answerId = answers[question.id]
    const option = question.options.find((item) => item.id === answerId)
    if (!option) continue
    votes[question.dimension][option.value] += 1
  }

  return votes.map((vote) => {
    const entries = Object.entries(vote)
    entries.sort((a, b) => b[1] - a[1] || tieBreak(a[0]) - tieBreak(b[0]))
    return entries[0][0]
  })
}

function calculate(answers) {
  const dimensions = resolveDimensions(answers)
  const topMatches = standardTypes
    .filter((item) => item.pattern)
    .map((item) => {
      const pattern = item.pattern.replace(/-/g, '').split('')
      const score = pattern.reduce((total, expected, index) => {
        const actual = dimensions[index]
        if (actual === expected) return total + 1
        if (actual === 'M' || expected === 'M') return total + 0.45
        return total
      }, 0)

      return {
        code: item.code,
        name: item.cn,
        score,
        matchPercent: Math.max(1, Math.round((score / pattern.length) * 100))
      }
    })
    .sort((a, b) => b.score - a.score || a.code.localeCompare(b.code))
    .slice(0, 5)

  const fallbackType = specialTypes.find((item) => item.code === 'HHHH')
  if (fallbackType && topMatches[0]?.matchPercent < 60) {
    topMatches.unshift({
      code: fallbackType.code,
      name: fallbackType.cn,
      score: 0,
      matchPercent: 100
    })
    topMatches.splice(5)
  }

  return { dimensions, topMatches }
}

function answersForPattern(patternText) {
  const pattern = patternText.replace(/-/g, '').split('')
  const answers = {}

  for (const question of questions) {
    const expected = pattern[question.dimension]
    const option = question.options.find((item) => item.value === expected)
    answers[question.id] = option?.id ?? question.options[1].id
  }

  return answers
}

function randomAnswers() {
  const answers = {}
  for (const question of questions) {
    const option = question.options[Math.floor(Math.random() * question.options.length)]
    answers[question.id] = option.id
  }
  return answers
}

function countDimensions() {
  const counts = new Map()
  for (const question of questions) {
    counts.set(question.dimension, (counts.get(question.dimension) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => a[0] - b[0])
}

function runRegression() {
  const misses = []
  const duplicates = new Map()

  for (const type of standardTypes.filter((item) => item.pattern)) {
    const normalized = type.pattern.replace(/-/g, '')
    duplicates.set(normalized, [...(duplicates.get(normalized) ?? []), type.code])

    const result = calculate(answersForPattern(type.pattern))
    const winner = result.topMatches[0]
    if (winner.code !== type.code) {
      misses.push({
        expected: type.code,
        actual: winner.code,
        percent: winner.matchPercent
      })
    }
  }

  return {
    missCount: misses.length,
    misses,
    duplicatePatterns: [...duplicates.values()].filter((codes) => codes.length > 1)
  }
}

function runRandomSimulation(total = 5000) {
  const primaryCounts = new Map()
  let fallbackCount = 0
  let totalTopPercent = 0
  let totalGap = 0
  let smallGapCount = 0

  for (let index = 0; index < total; index += 1) {
    const result = calculate(randomAnswers())
    const [first, second] = result.topMatches
    primaryCounts.set(first.code, (primaryCounts.get(first.code) ?? 0) + 1)
    if (first.code === 'HHHH') fallbackCount += 1
    totalTopPercent += first.matchPercent

    const gap = second ? first.matchPercent - second.matchPercent : first.matchPercent
    totalGap += gap
    if (gap <= 5) smallGapCount += 1
  }

  const topPrimaries = [...primaryCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([code, count]) => ({
      code,
      count,
      percent: Number(((count / total) * 100).toFixed(2))
    }))

  return {
    total,
    fallbackCount,
    fallbackRate: Number(((fallbackCount / total) * 100).toFixed(2)),
    averageTopPercent: Number((totalTopPercent / total).toFixed(2)),
    averageTopGap: Number((totalGap / total).toFixed(2)),
    smallGapRate: Number(((smallGapCount / total) * 100).toFixed(2)),
    topPrimaries
  }
}

console.log('SBTI scoring debug')
console.log('==================')
console.log('Question count:', questions.length)
console.log('Standard types:', standardTypes.length)
console.log('Special types:', specialTypes.length)
console.log('Dimension question counts:', Object.fromEntries(countDimensions()))
console.log('')

const regression = runRegression()
console.log('Regression: ideal pattern should match itself')
console.log(JSON.stringify(regression, null, 2))
console.log('')

const simulation = runRandomSimulation()
console.log('Random simulation')
console.log(JSON.stringify(simulation, null, 2))
