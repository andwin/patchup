import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import loadConfig from './load_config'

const consoleError = vi
  .spyOn(console, 'error')
  .mockImplementation(() => undefined)
const processExit = vi.spyOn(process, 'exit').mockImplementation((code) => {
  throw new Error(`process.exit(${code})`)
})

let directory: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'patchup-'))
})

afterEach(() => {
  rmSync(directory, { recursive: true, force: true })
  consoleError.mockClear()
  processExit.mockClear()
})

test('return an empty config when there is no patchup.json', () => {
  expect(loadConfig(undefined, directory)).toEqual({})
  expect(processExit).not.toHaveBeenCalled()
})

test('read patchup.json from the directory', () => {
  writeFileSync(join(directory, 'patchup.json'), '{"test":"pnpm test:ci"}')

  expect(loadConfig(undefined, directory)).toEqual({ test: 'pnpm test:ci' })
})

test('read the file given with --config instead of patchup.json', () => {
  writeFileSync(join(directory, 'patchup.json'), '{"test":"default"}')
  mkdirSync(join(directory, 'config'))
  writeFileSync(join(directory, 'config/ci.json'), '{"test":"ci"}')

  expect(loadConfig('config/ci.json', directory)).toEqual({ test: 'ci' })
})

test('read an absolute path given with --config', () => {
  const path = join(directory, 'ci.json')
  writeFileSync(path, '{"test":"ci"}')

  expect(loadConfig(path, '/')).toEqual({ test: 'ci' })
})

test('reject a file given with --config that does not exist', () => {
  expect(() => loadConfig('missing.json', directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Config file not found: missing.json',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject --config without a value', () => {
  writeFileSync(join(directory, 'patchup.json'), '{}')

  expect(() => loadConfig(null, directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Missing value for --config. Expected the path to a JSON file',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('reject a path that is a directory', () => {
  mkdirSync(join(directory, 'config'))

  expect(() => loadConfig('config', directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    expect.stringMatching(/^Could not read config file config: /),
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('name the default file when its content is invalid', () => {
  writeFileSync(join(directory, 'patchup.json'), '{"target":"minor"}')

  expect(() => loadConfig(undefined, directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid config file patchup.json: unknown key "target". Valid keys are "below", "exclude", "group", "test", "pre-update"',
  )
  expect(processExit).toHaveBeenCalledWith(1)
})

test('name the given file when its content is invalid', () => {
  writeFileSync(join(directory, 'ci.json'), '{')

  expect(() => loadConfig('ci.json', directory)).toThrow()

  expect(consoleError).toHaveBeenCalledWith(
    'Invalid config file ci.json: not valid JSON',
  )
})
