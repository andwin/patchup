import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { execa } from 'execa'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { ignoreLogFile, logFailure } from './file_logger'

const originalDirectory = process.cwd()
let repository: string

beforeEach(async () => {
  repository = await fs.mkdtemp(path.join(os.tmpdir(), 'patchup-'))
  process.chdir(repository)
  await execa('git', ['init', '--quiet'])
})

afterEach(async () => {
  process.chdir(originalDirectory)
  await fs.rm(repository, { recursive: true, force: true })
})

test('keep the log file when the changes are rolled back', async () => {
  await ignoreLogFile()
  await logFailure('Updating foo', new Error('tests failed'))

  await execa('git', ['clean', '-df'])

  expect(await fs.readFile('patchup.log', 'utf-8')).toContain('tests failed')
})

test('hide the log file from git status', async () => {
  await ignoreLogFile()
  await logFailure('Updating foo', new Error('tests failed'))

  const { stdout } = await execa('git', ['status', '--porcelain'])

  expect(stdout).toBe('')
})

test('add the log file only once and keep the existing entries', async () => {
  await fs.mkdir('.git/info', { recursive: true })
  await fs.writeFile('.git/info/exclude', 'secret.txt')

  await ignoreLogFile()
  await ignoreLogFile()

  expect(await fs.readFile('.git/info/exclude', 'utf-8')).toBe(
    'secret.txt\npatchup.log\n',
  )
})

test('create the exclude file when it is missing', async () => {
  await fs.rm('.git/info', { recursive: true, force: true })

  await ignoreLogFile()

  expect(await fs.readFile('.git/info/exclude', 'utf-8')).toBe('patchup.log\n')
})
