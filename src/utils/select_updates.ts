import type { Key } from 'node:readline'
import { checkbox } from '@inquirer/prompts'
import chalk from 'chalk'
import type commandLineArgs from 'command-line-args'
import type Choice from '../types/choice'
import type Update from '../types/update'
import theme from './inquirer_theme'

type PromptStreams = {
  input?: NodeJS.ReadableStream
  output?: NodeJS.WritableStream
}

const selectUpdates = async (
  commandLineArguments: commandLineArgs.CommandLineOptions,
  choices: Choice[],
): Promise<Update[]> => {
  if (commandLineArguments.auto) {
    const updatesToApply = choices
      .filter(
        (choice): choice is { name: string; value: Update } =>
          'value' in choice,
      )
      .map((choice) => choice.value)

    return updatesToApply
  }

  try {
    const updatesToApply = await promptForUpdates(choices)

    return updatesToApply
  } catch (e) {
    if (
      e instanceof Error &&
      (e.name === 'ExitPromptError' || e.name === 'AbortPromptError')
    ) {
      process.exit(0)
    }
    throw e
  }
}

export const promptForUpdates = async (
  choices: Choice[],
  { input = process.stdin, output }: PromptStreams = {},
): Promise<Update[]> => {
  // The checkbox prompt has no quit key of its own, so abort it on q or escape
  const controller = new AbortController()
  const onKeypress = (_: string, key: Key | undefined) => {
    if (isQuitKey(key)) controller.abort()
  }

  const prompt = checkbox(
    {
      message: 'Select updates to apply',
      choices: choices,
      pageSize: 20,
      theme: {
        ...theme,
        style: { ...theme.style, keysHelpTip: keysHelpTipWithQuit },
      },
      loop: false,
    },
    { input, output, signal: controller.signal },
  )

  // Like the prompt itself, start listening a tick later, so keys pressed before the menu was shown are ignored
  const startListening = setImmediate(() => input.on('keypress', onKeypress))

  try {
    const updatesToApply = await prompt

    return updatesToApply
  } finally {
    clearImmediate(startListening)
    input.off('keypress', onKeypress)
  }
}

export const isQuitKey = (key: Key | undefined): boolean => {
  if (!key) return false

  if (key.name === 'escape') return true

  return key.name === 'q' && !key.ctrl && !key.meta
}

// Same format as the default help tip in @inquirer/checkbox, with the quit keys added last
const keysHelpTipWithQuit = (keys: [string, string][]) =>
  [...keys, ['q/esc', 'quit']]
    .map(([key, action]) => `${chalk.bold(key)} ${chalk.dim(action)}`)
    .join(chalk.dim(' • '))

export default selectUpdates
