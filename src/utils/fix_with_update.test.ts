import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import fixWithUpdate from './fix_with_update'

const originalDirectory = process.cwd()
let directory: string

beforeEach(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'patchup-'))
  process.chdir(directory)
  vi.stubEnv('PATH', `${directory}${path.delimiter}${process.env.PATH}`)
})

afterEach(async () => {
  vi.unstubAllEnvs()
  process.chdir(originalDirectory)
  await fs.rm(directory, { recursive: true, force: true })
})

// Replaces pnpm with a script, to control the exit code and the output
const fakePnpm = async (script: string) => {
  await fs.writeFile('pnpm', `#!/bin/sh\n${script}\n`, { mode: 0o755 })
}

test('log the output and carry on when the command exits non-zero', async () => {
  await fakePnpm('echo "some output"\necho "some error" >&2\nexit 1')

  await expect(fixWithUpdate()).resolves.toBeUndefined()

  const log = await fs.readFile('patchup.log', 'utf-8')
  expect(log).toContain('pnpm audit --fix update exited with code 1')
  expect(log).toContain('some output')
  expect(log).toContain('some error')
})

test('do not write to the log when the command succeeds', async () => {
  await fakePnpm('echo "all fixed"')

  await fixWithUpdate()

  await expect(fs.access('patchup.log')).rejects.toThrow()
})
