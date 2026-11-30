import fs from 'node:fs/promises'
import path from 'node:path'
import { execa } from 'execa'
import type CommandError from '../types/command_error'
import type Update from '../types/update'
import describeUpdate from './describe_update'

const logfile = 'patchup.log'

// Keeps the log file from being removed by a rollback, committed with the updates or seen as a change
export const ignoreLogFile = async () => {
  const { stdout: excludeFile } = await execa('git', [
    'rev-parse',
    '--git-path',
    'info/exclude',
  ])
  const content = await fs.readFile(excludeFile, 'utf-8').catch(() => '')
  if (content.split('\n').includes(logfile)) return

  const separator = content && !content.endsWith('\n') ? '\n' : ''
  await fs.mkdir(path.dirname(excludeFile), { recursive: true })
  await fs.appendFile(excludeFile, `${separator}${logfile}\n`)
}

export const clear = async () => {
  await fs.unlink(logfile).catch(() => {})
}

export const log = async (updates: Update[], error: CommandError) => {
  const packages = updates.map(describeUpdate).join(', ')

  await logFailure(`Updating ${packages}`, error)
}

export const logFailure = async (action: string, error: CommandError) => {
  let logMessage = `❌ ${action} failed`
  logMessage += `\n\n${error.message}`
  if (error.stderr) {
    logMessage += `\n\n${error.stderr}`
  }
  if (error.stdout) {
    logMessage += `\n\n${error.stdout}`
  }
  logMessage += `\n\n`

  await fs.appendFile(logfile, logMessage)
}

export const logOutput = async (
  title: string,
  { stdout, stderr }: { stdout: string; stderr: string },
) => {
  const sections = [title, stderr, stdout].filter(Boolean)

  await fs.appendFile(logfile, `${sections.join('\n\n')}\n\n`)
}
