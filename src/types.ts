export interface QuestionOption {
  id: string
  text: string
  value: 'H' | 'M' | 'L'
}

export interface Question {
  id: number
  dimension: number
  text: string
  options: QuestionOption[]
}

export interface SbtiTypeDefinition {
  code: string
  pattern?: string
  cn: string
  intro: string
  desc: string
  trigger?: string
  note?: string
}

export interface SbtiTypesJson {
  standard: SbtiTypeDefinition[]
  special: SbtiTypeDefinition[]
}

export interface TypeMatch {
  code: string
  name: string
  intro: string
  description: string
  score: number
  matchPercent: number
}

export interface TestResult {
  id: string
  createdAt: string
  answers: Record<number, string>
  primary: TypeMatch
  topMatches: TypeMatch[]
}
