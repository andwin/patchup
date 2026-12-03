import { expect, test } from 'vitest'
import parseVersionLimits, { parseVersionLimit } from './parse_version_limits'

test.each([
  ['react@7', { pattern: 'react', below: [7, 0, 0] }],
  ['react@6.3', { pattern: 'react', below: [6, 3, 0] }],
  ['react@6.3.2', { pattern: 'react', below: [6, 3, 2] }],
  ['@scope/name@3', { pattern: '@scope/name', below: [3, 0, 0] }],
  ['@lexical/*@0.22', { pattern: '@lexical/*', below: [0, 22, 0] }],
  [' react@7 ', { pattern: 'react', below: [7, 0, 0] }],
])('parses %s', (value, expected) => {
  expect(parseVersionLimit(value)).toEqual(expected)
})

test.each([
  'react',
  'react@',
  '@7',
  '@scope/name',
  'react@^7',
  'react@7.x',
  'react@latest',
  'react@7.0.0.1',
  'react@7.',
  'react@7.0.0-beta.1',
  'react@7,react-dom@7',
  'react@@7',
  'react @7',
  'react dom@7',
  '',
])('returns undefined for %j', (value) => {
  expect(parseVersionLimit(value)).toBeUndefined()
})

test('parses a list and skips invalid values', () => {
  expect(parseVersionLimits(['react@7', 'nope', 'zod@4.2'])).toEqual([
    { pattern: 'react', below: [7, 0, 0] },
    { pattern: 'zod', below: [4, 2, 0] },
  ])
})

test('returns an empty list when the flag is left out', () => {
  expect(parseVersionLimits(undefined)).toEqual([])
})
