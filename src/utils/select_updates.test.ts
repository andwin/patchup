import { PassThrough } from 'node:stream'
import { expect, test } from 'vitest'
import type Choice from '../types/choice'
import type Update from '../types/update'
import { isQuitKey, promptForUpdates } from './select_updates'

const update: Update = {
  packageName: 'left-pad',
  workspace: { name: '', root: true },
  versionDiff: 'patch',
  currentVersion: '1.1.0',
  targetVersion: '1.1.3',
}

const choices: Choice[] = [
  { name: 'left-pad 1.1.0 => 1.1.3 (patch)', value: update },
]

// Gives the prompt time to render and start listening for keys
const waitForMenu = () => new Promise((resolve) => setTimeout(resolve, 20))

const createStreams = () => ({
  input: new PassThrough(),
  output: new PassThrough(),
})

test('q quits', () => {
  expect(isQuitKey({ name: 'q' })).toBe(true)
})

test('escape quits', () => {
  expect(isQuitKey({ name: 'escape' })).toBe(true)
})

test('q together with ctrl or meta does not quit', () => {
  expect(isQuitKey({ name: 'q', ctrl: true })).toBe(false)
  expect(isQuitKey({ name: 'q', meta: true })).toBe(false)
})

test('the keys used by the menu do not quit', () => {
  expect(isQuitKey({ name: 'a' })).toBe(false)
  expect(isQuitKey({ name: 'space' })).toBe(false)
  expect(isQuitKey({ name: 'return' })).toBe(false)
})

test('a key without a name does not quit', () => {
  expect(isQuitKey(undefined)).toBe(false)
})

test('pressing q in the menu aborts the prompt', async () => {
  const streams = createStreams()

  const result = promptForUpdates(choices, streams)
  await waitForMenu()
  streams.input.write('q')

  await expect(result).rejects.toMatchObject({ name: 'AbortPromptError' })
})

test('q pressed before the menu is shown is ignored', async () => {
  const streams = createStreams()
  streams.input.write('q')

  const result = promptForUpdates(choices, streams)
  await waitForMenu()
  streams.input.write(' ')
  streams.input.write('\r')

  await expect(result).resolves.toEqual([update])
})

test('the help line shows the quit keys', async () => {
  const streams = createStreams()
  let rendered = ''
  streams.output.on('data', (chunk) => {
    rendered += chunk.toString()
  })

  const result = promptForUpdates(choices, streams)
  await waitForMenu()
  streams.input.write('\r')
  await result

  expect(rendered).toContain('q/esc')
})
