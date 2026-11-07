import { expect, test } from 'vitest'
import pickTargetVersion from './pick_target_version'

const versions = ['3.0.0', '3.0.1', '3.0.2', '3.1.0', '3.1.1', '4.0.0']

test('picks the latest patch version when max version diff is patch', () => {
  const result = pickTargetVersion('3.0.1', '4.0.0', versions, 'patch')

  expect(result).toBe('3.0.2')
})

test('picks the latest minor or patch version when max version diff is minor', () => {
  const result = pickTargetVersion('3.0.1', '4.0.0', versions, 'minor')

  expect(result).toBe('3.1.1')
})

test('picks the latest version when max version diff is major', () => {
  const result = pickTargetVersion('3.0.1', '4.0.0', versions, 'major')

  expect(result).toBe('4.0.0')
})

test('returns undefined when there is no newer version within the max version diff', () => {
  const result = pickTargetVersion('3.0.2', '4.0.0', versions, 'patch')

  expect(result).toBeUndefined()
})

test('ignores pre-release versions', () => {
  const result = pickTargetVersion(
    '3.0.1',
    '3.1.0',
    ['3.0.1', '3.0.2', '3.0.3-beta.1', '3.1.0'],
    'patch',
  )

  expect(result).toBe('3.0.2')
})

test('compares versions numerically regardless of order', () => {
  const result = pickTargetVersion(
    '3.0.1',
    '3.1.0',
    ['3.0.10', '3.0.9', '3.0.2', '3.1.0'],
    'patch',
  )

  expect(result).toBe('3.0.10')
})

test('returns undefined when the current version is not a plain semver version', () => {
  const result = pickTargetVersion('3.0.1-beta.1', '4.0.0', versions, 'patch')

  expect(result).toBeUndefined()
})

test('never picks a version above the latest version', () => {
  const result = pickTargetVersion(
    '4.1.0',
    '4.0.5',
    ['4.0.5', '4.1.0', '4.1.3'],
    'patch',
  )

  expect(result).toBeUndefined()
})
