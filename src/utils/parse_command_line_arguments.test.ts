import { afterEach, expect, test, vi } from 'vitest'
import parseCommandLineArguments from './parse_command_line_arguments'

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

test('parse valid arguments', () => {
  const commandLineArguments = parseCommandLineArguments([
    '-b',
    'react@7',
    '--config',
    'ci.json',
    '-a',
  ])

  expect(commandLineArguments).toMatchObject({
    below: ['react@7'],
    config: 'ci.json',
    auto: true,
  })
  expect(processExit).not.toHaveBeenCalled()
})

test.each([
  [
    ['--config', 'a.json', '--config', 'b.json'],
    'Singular option already set [config=a.json]',
  ],
  [['--test', 'a', '--test', 'b'], 'Singular option already set [test=a]'],
  [['--nope'], 'Unknown option: --nope'],
  [['react'], 'Unknown value: react'],
])('reject %j with a single line', (argv, message) => {
  expect(() => parseCommandLineArguments(argv)).toThrow('process.exit(1)')

  expect(consoleError).toHaveBeenCalledTimes(1)
  expect(consoleError).toHaveBeenCalledWith(
    `${message}. Use --help to list the options`,
  )
})
