import { afterEach, expect, test, vi } from 'vitest'
import { verifyTarget } from './verify_target'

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

test('accept when no target is provided', () => {
  verifyTarget(undefined)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})

test.each(['patch', 'minor', 'latest'])('accept %s as target', (target) => {
  verifyTarget(target)

  expect(consoleError).not.toHaveBeenCalled()
  expect(processExit).not.toHaveBeenCalled()
})

test('reject an unknown target', () => {
  expect(() => verifyTarget('major')).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --target: "major". Valid values are "patch", "minor", "latest"',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject --target without a value', () => {
  expect(() => verifyTarget(null)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --target. Valid values are "patch", "minor", "latest"',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject an empty target', () => {
  expect(() => verifyTarget('')).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --target. Valid values are "patch", "minor", "latest"',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})
