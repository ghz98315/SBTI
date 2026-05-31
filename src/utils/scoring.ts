import { questions, specialTypes, standardTypes } from './data'
import type { TestResult, TypeMatch } from '@/types'

const RESULT_STORAGE_KEY = 'sbti_current_result'
const HISTORY_STORAGE_KEY = 'sbti_history'

export function calculateResult(answers: Record<number, string>): TestResult {
  const dimensions = resolveDimensions(answers)
  const topMatches = standardTypes
    .filter((item) => item.pattern)
    .map<TypeMatch>((item) => {
      const pattern = item.pattern?.replace(/-/g, '').split('') ?? []
      const score = pattern.reduce((total, expected, index) => {
        const actual = dimensions[index]
        if (actual === expected) return total + 1
        if (actual === 'M' || expected === 'M') return total + 0.45
        return total
      }, 0)

      return {
        code: item.code,
        name: item.cn,
        intro: item.intro,
        description: item.desc,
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
      intro: fallbackType.intro,
      description: fallbackType.desc,
      score: 0,
      matchPercent: 100
    })
    topMatches.splice(5)
  }

  return {
    id: `${Date.now()}`,
    createdAt: new Date().toISOString(),
    answers,
    primary: topMatches[0],
    topMatches
  }
}

function resolveDimensions(answers: Record<number, string>) {
  const votes = Array.from({ length: 15 }, () => ({ H: 0, M: 0, L: 0 }))

  questions.forEach((question) => {
    const answerId = answers[question.id]
    const option = question.options.find((item) => item.id === answerId)
    if (!option) return
    votes[question.dimension][option.value] += 1
  })

  return votes.map((vote) => {
    const entries = Object.entries(vote) as Array<['H' | 'M' | 'L', number]>
    entries.sort((a, b) => b[1] - a[1] || tieBreak(a[0]) - tieBreak(b[0]))
    return entries[0][0]
  })
}

function tieBreak(value: 'H' | 'M' | 'L') {
  return value === 'M' ? 0 : value === 'H' ? 1 : 2
}

export function getResultStorageKey() {
  return RESULT_STORAGE_KEY
}

export function getHistoryStorageKey() {
  return HISTORY_STORAGE_KEY
}
