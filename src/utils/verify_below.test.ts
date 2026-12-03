import { afterEach, expect, test, vi } from 'vitest'
import { verifyBelow } from './verify_below'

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

test('accept when the flag is left out', () => {
  verifyBelow(undefined)

  expect(processExit).not.toHaveBeenCalled()
})

test('accept valid values', () => {
  verifyBelow(['react@7', '@lexical/*@0.22', 'react-dom@7'])

  expect(processExit).not.toHaveBeenCalled()
})

test('reject --below without a value', () => {
  expect(() => verifyBelow([])).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --below. Expected <package>@<version>, e.g. react@7',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test.each([
  'react',
  '@scope/name',
  'react@^7',
  'react@7.x',
  'react@7,react-dom@7',
])('reject %s', (value) => {
  expect(() => verifyBelow(['zod@4', value])).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    `Invalid --below: "${value}". Expected <package>@<version>, e.g. react@7 or react@6.3`,
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject the same package given twice', () => {
  expect(() => verifyBelow(['react@7', 'react@6.3'])).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid --below: "react" is given more than once',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test.each([
  [['-b', 'react@7', '-b', '-a']],
  [['-b', 'react@7', '-b']],
  [['--below', 'react@7', '--below']],
  [['-b', '--below', 'react@7']],
  [['-ab', '-b', 'react@7']],
])('reject a --below without a value next to a valid one: %j', (argv) => {
  expect(() => verifyBelow(['react@7'], argv)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --below. Expected <package>@<version>, e.g. react@7',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test.each([
  [['-b', 'react@7']],
  [['-a', '-b', 'react@7', '-c']],
  [['-ab', 'react@7']],
  [['--below', 'react@7']],
  [['--below=react@7']],
  [['-p', '-b', 'react@7']],
])('accept a --below with a value: %j', (argv) => {
  verifyBelow(['react@7'], argv)

  expect(processExit).not.toHaveBeenCalled()
})

test.each(['react@0', 'react@0.0', 'react@0.0.0'])(
  'reject %s since no version is below it',
  (value) => {
    expect(() => verifyBelow([value])).toThrow()

    expect(consoleError).toHaveBeenCalledWith(
      `Invalid --below: "${value}". No version is below 0.0.0`,
    )
    expect(processExit).toHaveBeenCalledWith(1)
  },
)
