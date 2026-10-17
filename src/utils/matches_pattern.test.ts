import { expect, test } from 'vitest'
import matchesPattern, {
  hasWildcard,
  matchesAnyPattern,
} from './matches_pattern'

test('match an exact name when the pattern has no wildcard', () => {
  expect(matchesPattern('react', 'react')).toBe(true)
})

test('reject a different name when the pattern has no wildcard', () => {
  expect(matchesPattern('react', 'react-dom')).toBe(false)
})

test('match any suffix with a trailing wildcard', () => {
  expect(matchesPattern('react*', 'react-dom')).toBe(true)
})

test('match zero characters with a wildcard', () => {
  expect(matchesPattern('react*', 'react')).toBe(true)
})

test('match across a slash in a scoped package name', () => {
  expect(matchesPattern('@vitest/*', '@vitest/ui')).toBe(true)
})

test('reject a name that only matches the start of the pattern', () => {
  expect(matchesPattern('@vitest/*', '@vitest')).toBe(false)
})

test('match a wildcard in the middle of the pattern', () => {
  expect(matchesPattern('@types/*-dom', '@types/react-dom')).toBe(true)
})

test('treat regex characters in the pattern literally', () => {
  expect(matchesPattern('react.dom', 'react-dom')).toBe(false)
})

test('anchor the pattern to the whole name', () => {
  expect(matchesPattern('react', 'preact')).toBe(false)
})

test('report that a pattern with * has a wildcard', () => {
  expect(hasWildcard('@vitest/*')).toBe(true)
})

test('report that a plain name has no wildcard', () => {
  expect(hasWildcard('vitest')).toBe(false)
})

test('match a name when any pattern in the list matches', () => {
  expect(matchesAnyPattern(['vitest', '@types/*'], '@types/node')).toBe(true)
})

test('reject a name when no pattern in the list matches', () => {
  expect(matchesAnyPattern(['vitest', '@types/*'], 'react')).toBe(false)
})

test('reject every name when the pattern list is empty', () => {
  expect(matchesAnyPattern([], 'react')).toBe(false)
})
