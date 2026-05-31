import questionsData from '@/data/questions.json'
import typesData from '@/data/types.json'
import type { Question, SbtiTypeDefinition, SbtiTypesJson } from '@/types'

export const questions = questionsData as Question[]
export const sbtiTypesData = typesData as SbtiTypesJson
export const standardTypes = sbtiTypesData.standard
export const specialTypes = sbtiTypesData.special
export const sbtiTypes: SbtiTypeDefinition[] = [...standardTypes, ...specialTypes]

export const typeMap = sbtiTypes.reduce<Record<string, SbtiTypeDefinition>>((map, item) => {
  map[item.code] = item
  return map
}, {})
