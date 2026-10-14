import { afterEach, expect, test, vi } from 'vitest'
import { verifyGroups } from './verify_groups'

const consoleError = vi
  .spyOn(console, 'error')
  .mockImplementation(() => undefined)
const processExit = vi.spyOn(process, 'exit').mockImplementation((code) => {
  throw new Error(`process.exit(${code})`)
})

afterEach(() => {
  consoleError.mockClear()
  processExit.mockClear()
})

test('accept when no groups are provided', () => {
  const groups: string[][] = []

  verifyGroups(groups)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})

test('accept groups that do not share any package', () => {
  const groups = [
    ['react', 'react-dom'],
    ['vitest', '@vitest/ui'],
  ]

  verifyGroups(groups)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})

test('reject a group with fewer than two package names', () => {
  const groups = [['react']]

  expect(() => verifyGroups(groups)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --group: "react". A group needs at least two package names or a pattern with *',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject a group that lists the same package more than once', () => {
  const groups = [['react', 'react']]

  expect(() => verifyGroups(groups)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --group: "react,react" lists the same package more than once',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject a package that is listed in more than one group', () => {
  const groups = [
    ['react', 'react-dom'],
    ['react', 'preact'],
  ]

  expect(() => verifyGroups(groups)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --group: "react" is listed in more than one group',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('accept a group with a single wildcard pattern', () => {
  const groups = [['@lexical/*']]

  verifyGroups(groups)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})

test('accept a group that mixes a package name with a wildcard pattern', () => {
  const groups = [['vitest', '@vitest/*']]

  verifyGroups(groups)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})

test('reject a package name that is matched by a pattern in another group', () => {
  const groups = [['react*'], ['react-dom', 'scheduler']]

  expect(() => verifyGroups(groups)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --group: "react-dom" is already matched by "react*" in another group',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject a package name that is matched by a pattern in the same group', () => {
  const groups = [['react', 'react*']]

  expect(() => verifyGroups(groups)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --group: "react,react*". "react" is already matched by "react*"',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('accept a package name that is not matched by patterns in other groups', () => {
  const groups = [['@vitest/*'], ['react', 'react-dom']]

  verifyGroups(groups)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})
