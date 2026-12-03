import { expect, test } from 'vitest'
import pickTargetVersion from './pick_target_version'

const versions = ['3.0.0', '3.0.1', '3.0.2', '3.1.0', '3.1.1', '4.0.0']

test('picks the latest patch version when target is patch', () => {
  const result = pickTargetVersion('3.0.1', '4.0.0', versions, 'patch')

  expect(result).toBe('3.0.2')
})

test('picks the latest minor or patch version when target is minor', () => {
  const result = pickTargetVersion('3.0.1', '4.0.0', versions, 'minor')

  expect(result).toBe('3.1.1')
})

test('returns undefined when there is no newer version within the target', () => {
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

const reactVersions = [
  '5.9.0',
  '6.0.0',
  '6.2.4',
  '6.3.0',
  '6.3.1',
  '6.3.2',
  '6.9.0',
  '6.10.0',
  '7.0.0',
  '7.1.0',
]

test('picks the latest version below a major limit', () => {
  const result = pickTargetVersion(
    '6.0.0',
    '7.1.0',
    reactVersions,
    undefined,
    [7, 0, 0],
  )

  expect(result).toBe('6.10.0')
})

test('allows a major update below the limit', () => {
  const result = pickTargetVersion(
    '5.9.0',
    '7.1.0',
    reactVersions,
    'latest',
    [7, 0, 0],
  )

  expect(result).toBe('6.10.0')
})

test('picks the latest version below a minor limit', () => {
  const result = pickTargetVersion(
    '6.0.0',
    '7.1.0',
    reactVersions,
    undefined,
    [6, 3, 0],
  )

  expect(result).toBe('6.2.4')
})

test('picks the latest version below a patch limit', () => {
  const result = pickTargetVersion(
    '6.0.0',
    '7.1.0',
    reactVersions,
    undefined,
    [6, 3, 2],
  )

  expect(result).toBe('6.3.1')
})

test('compares the limit numerically', () => {
  const result = pickTargetVersion(
    '6.0.0',
    '7.1.0',
    reactVersions,
    undefined,
    [6, 10, 0],
  )

  expect(result).toBe('6.9.0')
})

test('returns undefined when the current version is at or above the limit', () => {
  expect(
    pickTargetVersion('7.0.0', '7.1.0', reactVersions, undefined, [7, 0, 0]),
  ).toBeUndefined()
  expect(
    pickTargetVersion('7.0.0', '7.1.0', reactVersions, undefined, [6, 0, 0]),
  ).toBeUndefined()
})

test('applies both the target and the limit', () => {
  expect(
    pickTargetVersion('6.0.0', '7.1.0', reactVersions, 'minor', [6, 3, 0]),
  ).toBe('6.2.4')
  expect(
    pickTargetVersion('5.9.0', '7.1.0', reactVersions, 'minor', [7, 0, 0]),
  ).toBeUndefined()
})
