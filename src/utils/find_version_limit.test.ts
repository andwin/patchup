import { expect, test } from 'vitest'
import type VersionLimit from '../types/version_limit'
import findVersionLimit from './find_version_limit'

const versionLimits: VersionLimit[] = [
  { pattern: 'react', below: [7, 0, 0] },
  { pattern: '@lexical/*', below: [0, 22, 0] },
  { pattern: '@lexical/react', below: [0, 20, 0] },
  { pattern: '@lexical/utils', below: [0, 30, 0] },
]

test('returns the limit for a matching package name', () => {
  expect(findVersionLimit(versionLimits, 'react')).toEqual([7, 0, 0])
})

test('does not match a package that only starts with the name', () => {
  expect(findVersionLimit(versionLimits, 'react-dom')).toBeUndefined()
})

test('matches wildcards', () => {
  expect(findVersionLimit(versionLimits, '@lexical/list')).toEqual([0, 22, 0])
})

test('returns the lowest limit when several patterns match', () => {
  expect(findVersionLimit(versionLimits, '@lexical/react')).toEqual([0, 20, 0])
  expect(findVersionLimit(versionLimits, '@lexical/utils')).toEqual([0, 22, 0])
})

test('returns undefined without limits', () => {
  expect(findVersionLimit([], 'react')).toBeUndefined()
})

test('pick the lowest limit when the same pattern is given twice', () => {
  const versionLimits = [
    { pattern: 'react', below: [8, 0, 0] },
    { pattern: 'react', below: [7, 0, 0] },
  ] satisfies VersionLimit[]

  expect(findVersionLimit(versionLimits, 'react')).toEqual([7, 0, 0])
})
